import {
  AutoMovieCompiler,
  type IAutoMovieCompilerStorage,
} from "@automovie/compiler";

import { hashBytes } from "../file/hashBytes";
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
export async function loadMotionArchive({ load, program, storage, entry, bundle, held, staged, watch, write = console.error }: {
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
  readonly watch?: (file: string) => void;
  readonly write?: (line: string) => void;
}): Promise<IMotionArchive> {
  const digest: string = hashText(JSON.stringify([entry, bundle]));
  const address: string = "prepared-value:" +
    hashText(JSON.stringify(["external-v2", digest, program]));
  const uncertain = /\b(?:getBuiltinModule|createRequire)\b|\b(?:eval|Function|import)\s*\(/u.test(bundle);
  function current(states: readonly [string, string | null][]): boolean {
    if (uncertain) return false;
    for (const [file, state] of states) {
      try {
        if (readFileState(file) !== state) return false;
      } catch {
        return false;
      }
    }
    return true;
  }
  let stored: IAutoMovieCompilerStorage.IStored | null = null;
  const previous: IStaged | undefined = staged?.get(entry);
  let isRead: boolean = !uncertain && previous?.address !== address;
  if (previous?.address === address && current(previous.states)) {
    const archive: IMotionArchive | undefined = held?.get(previous.key);
    if (archive?.identity === program && archive.key === previous.key &&
        hashBytes(archive.bytes) === previous.digest) {
      for (const [file] of previous.states) watch?.(file);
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
  const dependencies = kept && readDependencies(kept.lines[0]);
  if (stored && kept && dependencies && current(dependencies)) {
    for (const [file] of dependencies) watch?.(file);
    for (const line of kept.lines.slice(1)) write(line);
    return archiveOf(stored.bytes, kept, "hit");
  }
  if (stored && (!kept || !dependencies))
    write(`The stored result of ${entry} is damaged and is computed again.`);

  const lines: string[] = [];
  function report(line: string): void {
    lines.push(line);
    write(line);
  }
  const reads = new Map<string, string | null>();
  let unknownRead = uncertain;
  const source: IMotionModule = readMotionModule(
    await runMotionBundle(entry, bundle, report, (file: string | null): void => {
      if (file === null) {
        unknownRead = true;
        return;
      }
      watch?.(file);
      try {
        const state = readFileState(file);
        if (state === undefined || (reads.has(file) && reads.get(file) !== state))
          unknownRead = true;
        else reads.set(file, state);
      } catch {
        unknownRead = true;
      }
    }, (file, bytes) => {
      if (!reads.get(file)?.endsWith(`:${hashBytes(bytes)}`)) unknownRead = true;
    }),
  );
  const states = [...reads];
  const externalOk = !unknownRead && current(states);
  if (!externalOk)
    report(`The external inputs of ${entry} cannot be verified; the module is prepared again.`);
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
      staged?.set(entry, { address, key: archive.key, lines, states, digest: hashBytes(archive.bytes) });
    else staged?.delete(entry);
    return archive;
  }
  staged?.delete(entry);
  const payload: Uint8Array = AutoMovieCompiler.encode(source.value);
  const form: Uint8Array = writePreparedValue({ address, lines: [JSON.stringify(states), ...lines], payload });
  // Without the generation that was read nobody knows what a write would replace.
  if (isRead && externalOk)
    try {
      // A losing writer keeps its private answer and never adopts the winner.
      await storage.store({
        address,
        expected: stored?.generation ?? null,
        bytes: form,
        current: () => current(states),
      });
    } catch (error) {
      write(`The result of ${entry} could not be stored: ${String(error)}`);
    }
  return archiveOf(form, { payload }, "miss");
}

interface IStaged {
  readonly states: readonly [string, string | null][];
  readonly digest: string;
  readonly address: string;
  readonly key: string;
  readonly lines: readonly string[];
}

/** The dependency list is covered by the same digest as the answer and report. */
function readDependencies(line: string | undefined): [string, string | null][] | null {
  if (line === undefined) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.some((row: unknown) =>
    !Array.isArray(row) || row.length !== 2 ||
    typeof row[0] !== "string" || (row[1] !== null && typeof row[1] !== "string"),
  )) return null;
  return parsed as [string, string | null][];
}
