import { randomUUID } from "node:crypto";
import * as fs from "node:fs";

import type { IWorkspaceCompletion } from "./IWorkspaceCompletion";

/**
 * Write the text that a workspace file was planned to get, atomically.
 *
 * Writes the completed text beside the resolved target, then renames it over
 * the target unless another writer changed the file in between. Leaves no
 * pending file behind.
 *
 * @returns Whether the file now holds entries it lacked.
 * @throws When the file has changed since it was planned; run the command again.
 */
export function completeWorkspaceFile(
  { file, target, source, next }: IWorkspaceCompletion,
): boolean {
  if (next === source) return false;
  const pending: string = `${target}.${randomUUID()}.tmp`;
  const descriptor: number = fs.openSync(
    pending,
    "wx",
    fs.statSync(target).mode,
  );
  let renamed: boolean = false;
  try {
    try {
      fs.writeFileSync(descriptor, next);
    } finally {
      fs.closeSync(descriptor);
    }
    const current: string = fs.readFileSync(target, "utf8");
    if (current === next) return true;
    if (current !== source)
      throw new Error(`${file} changed during install. Run the command again.`);
    fs.renameSync(pending, target);
    renamed = true;
  } finally {
    if (!renamed) fs.unlinkSync(pending);
  }
  return true;
}
