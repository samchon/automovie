import {
  AutoMovieCompiler,
  type IAutoMovieCompilerStorage,
} from "@automovie/compiler";

import { hashText } from "../file/hashText";
import type { IMotionArchive } from "./IMotionArchive";
import type { IMotionCompiler } from "./IMotionCompiler";
import type { IMotionModule } from "./IMotionModule";
import type { IPreparedValue } from "./IPreparedValue";
import { loadStagingArchive } from "./loadStagingArchive";
import { readFileState } from "./readFileState";
import { readMotionModule } from "./readMotionModule";
import { readPreparedKey } from "./readPreparedKey";
import { readPreparedValue } from "./readPreparedValue";
import { runMotionBundle } from "./runMotionBundle";
import { writePreparedValue } from "./writePreparedValue";

/**
 * Prepare what a module exports for its page.
 *
 * A staging is stored by the compiler, which tests its inputs one by one. Any
 * other value is stored here under the text of the bundle, the program and the
 * verified states of the external files that the module read, so a later
 * process does not even run the module. It prints the lines of the first
 * preparation again. A module whose external reads cannot be verified is
 * prepared again instead of being reused.
 *
 * A storage that fails or holds damaged bytes gives a line and costs the work once
 * more. It never costs the result.
 */
export async function loadMotionArchive({ load, program, storage, entry, bundle, held, staged, write = console.error }: {
  /** Loads the compiler, which only a staging needs, for the digest of the entry and its bundle. */
  readonly load: (digest: string) => ReturnType<IMotionCompiler["load"]>;

  /** Identity of the compiler, the runtime and the machine. */
  readonly program: string;
  readonly storage: IAutoMovieCompilerStorage;
  readonly entry: string;

  /** Text of the module with all its imports. */
  readonly bundle: string;

  /** The page files that are still served, by their keys. A staging that is one of them is not written again. */
  readonly staged?: Map<string, IStaged>;
  readonly held?: ReadonlyMap<string, IMotionArchive>;
  readonly write?: (line: string) => void;
}): Promise<IMotionArchive> {
  const digest: string = hashText(JSON.stringify([entry, bundle]));
  const address: string = "prepared-value:" +
    hashText(JSON.stringify([digest, program]));
  const externalAddress: string = "prepared-external:" +
    hashText(JSON.stringify([digest, program]));
  const tracksReads: boolean = referencesFileSystem(bundle);
  let external: IExternalReading = { stored: null, valid: !tracksReads };
  if (tracksReads) external = await readExternalState(externalAddress, storage, write);
  let stored: IAutoMovieCompilerStorage.IStored | null = null;
  const previous: IStaged | undefined = staged?.get(entry);
  let isRead: boolean = previous?.address !== address || !external.valid;
  if (previous?.address === address && external.valid) {
    const archive: IMotionArchive | undefined = held?.get(previous.key);
    if (archive?.identity === program) {
      for (const line of previous.lines) write(line);
      return { ...archive, cache: "hit" };
    }
  }
  try {
    if (isRead) stored = await storage.read(address);
  } catch (error) {
    isRead = false;
    write(
      `The stored result of ${entry} could not be read and is computed again: ${String(error)}`,
    );
  }
  const kept: IPreparedValue | null = stored &&
    readPreparedValue(stored.bytes, address);
  /** Its page file is named by the digest that its stored form begins with, so nothing is digested twice. */
  const archiveOf = (
    form: Uint8Array,
    { payload }: Pick<IPreparedValue, "payload">,
    cache: IMotionArchive["cache"],
  ): IMotionArchive => ({
    key: readPreparedKey(form),
    cache,
    bytes: Buffer.from(payload.buffer, payload.byteOffset, payload.byteLength),
    identity: null,
  });
  if (stored && kept && external.valid) {
    for (const line of kept.lines) write(line);
    return archiveOf(stored.bytes, kept, "hit");
  }
  if (stored && !kept)
    write(`The stored result of ${entry} is damaged and is computed again.`);

  const lines: string[] = [];
  function report(line: string): void {
    lines.push(line);
    write(line);
  }
  const reads: Set<string> = new Set();
  let unknownRead: boolean = false;
  let externalOk: boolean = !tracksReads;
  async function keepExternal(): Promise<void> {
    if (!tracksReads) return;
    if (unknownRead) {
      report(
        `The external inputs of ${entry} cannot be verified; the module is prepared again.`,
      );
      return;
    }
    const states: [string, string | null][] = [];
    for (const file of [...reads].sort()) {
      const state: string | null | undefined = readFileState(file);
      if (state === undefined) {
        unknownRead = true;
        report(
          `The external inputs of ${entry} cannot be verified; the module is prepared again.`,
        );
        return;
      }
      states.push([file, state]);
    }
    try {
      await storage.store({
        address: externalAddress,
        expected: external.stored?.generation ?? null,
        bytes: writePreparedValue({
          address: externalAddress,
          lines: [JSON.stringify(states)],
          payload: new Uint8Array(),
        }),
      });
      externalOk = true;
    } catch (error) {
      report(
        `The external inputs of ${entry} could not be stored: ${String(error)}`,
      );
    }
  }
  const source: IMotionModule = readMotionModule(
    await runMotionBundle(entry, bundle, report, (file: string | null): void => {
      if (file === null) unknownRead = true;
      else reads.add(file);
    }),
  );
  await keepExternal();
  if (source.type === "staging") {
    const compiler: Awaited<ReturnType<typeof load>> = await load(digest);
    const archive = await loadStagingArchive({
      session: compiler.open(entry),
      program: compiler.program,
      storage,
      source,
      held,
      write: report,
    });
    if (compiler.program === program && externalOk)
      staged?.set(entry, { address, key: archive.key, lines });
    else staged?.delete(entry);
    return archive;
  }
  staged?.delete(entry);
  const payload: Uint8Array = AutoMovieCompiler.encode(source.value);
  const form: Uint8Array = writePreparedValue({ address, lines, payload });
  // Without the generation that was read nobody knows what a write would replace.
  if (isRead && externalOk)
    try {
      // False means that another process stored the same result first.
      await storage.store({
        address,
        expected: stored?.generation ?? null,
        bytes: form,
      });
    } catch (error) {
      write(`The result of ${entry} could not be stored: ${String(error)}`);
    }
  return archiveOf(form, { payload }, "miss");
}

interface IStaged {
  readonly address: string;
  readonly key: string;
  readonly lines: readonly string[];
}

interface IExternalReading {
  readonly stored: IAutoMovieCompilerStorage.IStored | null;
  readonly valid: boolean;
}

/** Whether the module text can read the file system at runtime. */
function referencesFileSystem(bundle: string): boolean {
  return /require\(\s*["'](?:node:)?fs(?:\/promises)?["']\s*\)/u.test(bundle);
}

/** Read the verified external input states beside a stored result. */
async function readExternalState(
  address: string,
  storage: IAutoMovieCompilerStorage,
  write: (line: string) => void,
): Promise<IExternalReading> {
  let stored: IAutoMovieCompilerStorage.IStored | null;
  try {
    stored = await storage.read(address);
  } catch (error) {
    write(`The external inputs could not be read: ${String(error)}`);
    return { stored: null, valid: false };
  }
  if (stored === null) return { stored: null, valid: false };
  const kept: IPreparedValue | null = readPreparedValue(stored.bytes, address);
  if (kept === null || kept.lines.length !== 1 || kept.payload.length !== 0) {
    write(`The stored external inputs at ${address} are damaged and are computed again.`);
    return { stored, valid: false };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(kept.lines[0]!);
  } catch {
    write(`The stored external inputs at ${address} are damaged and are computed again.`);
    return { stored, valid: false };
  }
  if (
    !Array.isArray(parsed) ||
    parsed.some(
      (row: unknown): boolean =>
        !Array.isArray(row) ||
        row.length !== 2 ||
        typeof row[0] !== "string" ||
        (row[1] !== null && typeof row[1] !== "string"),
    )
  ) {
    write(`The stored external inputs at ${address} are damaged and are computed again.`);
    return { stored, valid: false };
  }
  const valid: boolean = (parsed as [string, string | null][]).every(
    ([file, state]: [string, string | null]): boolean =>
      readFileState(file) === state,
  );
  return { stored, valid };
}
