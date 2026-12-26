import type { IUnitRow } from "./IUnitRow";

/** Require each source, each collected ID and the file verdict to agree after recovery. */
export function checkIntegrations(
  required: ReadonlyMap<string, readonly string[]>,
  rows: readonly IUnitRow[],
  log: (line: string) => void,
): void {
  const files: Map<string, IUnitRow[]> = new Map();
  for (const file of required.keys()) files.set(file, []);
  for (const row of rows) files.get(row.file)?.push(row);
  let total: number = 0;
  let passed: number = 0;
  const errors: string[] = [];
  for (const [file, ids] of required) {
    const pending: Set<string> = new Set(ids);
    total += ids.length;
    if (!ids.length || pending.size !== ids.length)
      errors.push(`${file} has no tests or duplicate collected IDs.`);
    let selected: number = 0;
    let ended: number = 0;
    for (const { id, state } of files.get(file)!) {
      if (id === undefined && state === "not run") {
        ++selected;
        continue;
      }
      if (id === undefined) ++ended;
      else if (!pending.delete(id)) errors.push(`${file} has an unexpected or repeated result for ${id}.`);
      else if (state === "passed") ++passed;
      if (state !== "passed") errors.push(`${file} ${id ?? "module"}: ${state}.`);
    }
    if (selected !== 1 || ended !== 1)
      errors.push(`${file} selected ${selected} times and finished ${ended} times.`);
    if (pending.size) errors.push(`${file} lacks results for ${[...pending].join(", ")}.`);
  }
  log(`Integration: ${required.size} files, ${passed} of ${total} collected tests passed.`);
  if (errors.length) throw new Error(errors.join("\n"));
}
