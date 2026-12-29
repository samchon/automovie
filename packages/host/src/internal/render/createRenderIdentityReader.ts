import * as os from "node:os";
import * as path from "node:path";

import type { InstalledFileHash } from "../file/InstalledFileHash";
import { createInstalledFileHash } from "../file/createInstalledFileHash";
import { hashText } from "../file/hashText";
import type { IProductionLayout } from "../production/layout/IProductionLayout";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IRenderInputs } from "./IRenderInputs";
import { listRenderInputs } from "./listRenderInputs";

/**
 * Read what a render's pictures depend on, apart from the installed packages
 * and the request: the production's files, the browser the environment names
 * and the machine, since another graphics device can draw other pixels.
 *
 * Keep the full identity for replay and for detecting edits during a render.
 * A complete frame dependency can select its assets from the same reading.
 *
 * @param outputs Folders of this render that hold no input, such as `--out`.
 * @returns A reader that includes the environment shared by every frame.
 */
export function createRenderIdentityReader(props: {
  root: string;
  env: Readonly<Record<string, string | undefined>>;
  outputs: readonly string[];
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
  const hash: InstalledFileHash = createInstalledFileHash();
  const browser: string | undefined = props.env.CHROME_PATH;
  return async (): Promise<IRenderInputs> => {
    const rows = await listRenderInputs(root, outputs, hash);
    const executable = browser === undefined ? null : await hash(browser);
    const machine = [os.hostname(), process.platform, process.arch];
    const settings = rows.filter(([file]) =>
      /(?:^|\/)(?:package\.json|(?:vite\.config|[jt]sconfig|\.env)(?:\..*)?)$/iu.test(file),
    );
    return {
      identity: hashText(JSON.stringify([rows, executable, machine])),
      environment: hashText(JSON.stringify([settings, executable, machine])),
      files: new Map(rows),
    };
  };
}
