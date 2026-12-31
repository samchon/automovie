import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";

import type { InstalledFileHash } from "../file/InstalledFileHash";
import { hashFile } from "../file/hashFile";
import { readErrorCode } from "../file/readErrorCode";
import { hashText } from "../file/hashText";
import { readProductionSdkIdentity } from "../production/imports/readProductionSdkIdentity";
import type { IProductionLayout } from "../production/layout/IProductionLayout";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IRenderInputs } from "./IRenderInputs";
import { listRenderInputs } from "./listRenderInputs";

/**
 * Read what a render's pictures depend on, apart from the installed packages
 * and the request: the production's files, the browser the environment names
 * and the machine, since another graphics device can draw other pixels.
 *
 * The file identity detects edits during a render. It cannot establish what
 * an arbitrary production module loaded or captured in a closure.
 *
 * @param outputs Folders of this render that hold no input, such as `--out`.
 * @returns A reader of the production files and host configuration.
 */
export function createRenderIdentityReader(props: {
  root: string;
  env: Readonly<Record<string, string | undefined>>;
  outputs: readonly string[];
  includeSdk?: boolean;
  /** Native modules reached by the installed renderer, including linked files. */
  runtime?: readonly string[];
}): () => Promise<IRenderInputs> {
  const { root } = props;
  const layout: IProductionLayout = readProductionLayout(root);
  const outputs: string[] = [
    ...props.outputs.map((folder: string): string =>
      path.resolve(root, folder),
    ),
    // The folders of the films, the stills, the records and the caches.
    path.dirname(layout.reviews),
    path.dirname(layout.stills("subject")),
    path.dirname(layout.candidate("output")),
    path.dirname(layout.cache("kind")),
    layout.frames,
    path.dirname(layout.receipts),
  ];
  const browser: string | undefined = props.env.CHROME_PATH;
  return async (): Promise<IRenderInputs> => {
    // A new admission must read the bytes even after a same-size rewrite
    // whose timestamps were restored between two scans.
    const measured = new Map<string, Promise<string>>();
    const modules: Map<string, string> = new Map();
    const requested: Set<string> = new Set(props.runtime);
    const hash: InstalledFileHash = async (file) => {
      const before = await fileVersion(file);
      if (before === null) return null;
      let reading = measured.get(before);
      if (!reading) {
        reading = hashFile(file);
        measured.set(before, reading);
      }
      const digest = await reading;
      if (await fileVersion(file) !== before)
        throw new Error(`Render input changed while hashing ${file}`);
      if (requested.has(file)) modules.set(file, digest);
      return digest;
    };
    const rows = await listRenderInputs(root, outputs, hash);
    const executable = browser === undefined ? null : await hash(browser);
    let sdk = props.includeSdk ? await readProductionSdkIdentity(root, "process", hash) : undefined;
    if (props.runtime) {
      // The SDK and production scans already visited many runtime files.
      // Bound concurrent streams for the remaining linked modules.
      const missing = props.runtime.filter((file) => !modules.has(file));
      const paths = missing.values();
      async function collect(): Promise<void> {
        for (const file of paths)
          if (await hash(file) === null)
            throw new Error(`A loaded renderer module is missing: ${file}`);
      }
      const scans = await Promise.allSettled(Array.from(
        { length: Math.min(missing.length, os.availableParallelism()) },
        collect,
      ));
      for (const scan of scans) if (scan.status === "rejected") throw scan.reason;
      sdk = hashText(JSON.stringify([sdk, props.runtime.map((file) => [file, modules.get(file)])]));
    }
    const machine = [os.hostname(), process.platform, process.arch];
    return {
      identity: hashText(JSON.stringify([rows, executable, machine])),
      ...(sdk === undefined ? {} : { sdk }),
      generation: hashText(JSON.stringify([...measured.keys()].sort())),
      environment: null,
      files: new Map(rows),
    };
  };
}

/** Track replacements and link retargets independently of the content digest. */
async function fileVersion(file: string): Promise<string | null> {
  try {
    const state = await fs.stat(file, { bigint: true });
    if (!state.isFile()) return null;
    return JSON.stringify([
      file, await fs.realpath(file), String(state.dev), String(state.ino),
      String(state.size), String(state.mtimeNs), String(state.ctimeNs),
    ]);
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return null;
    throw error;
  }
}
