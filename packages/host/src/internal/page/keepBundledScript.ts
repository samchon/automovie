import { keepBundledRecord } from "./keepBundledRecord";

/**
 * Take the script that an earlier process bundled from the same files, or bundle it and keep it.
 *
 * The record binds the script, its identity, the content state of every file and the names in
 * their folders with a seal. It is taken only while all of that is intact and current. The files
 * take less time to look at than to bundle.
 *
 * @param file Holds the script and what it was made from. It takes its name only when it is whole.
 * @param fresh Whether what is kept may not answer.
 * @param build Bundles the script and tells the full paths of its files.
 * @param report Receives a line when a damaged record is refused.
 */
export async function keepBundledScript(
  file: string,
  fresh: boolean,
  build: (tell: (files: readonly string[]) => void) => Promise<string>,
  report?: (line: string) => void,
): Promise<string> {
  return (await keepBundledRecord(file, fresh, build, report)).script;
}
