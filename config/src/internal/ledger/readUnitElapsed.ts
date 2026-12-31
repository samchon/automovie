import * as fs from "node:fs";
import * as path from "node:path";

import { readJsonLines } from "./readJsonLines.ts";

/** A killed process leaves only a lower bound, up to its last recorded activity. */
export function readUnitElapsed(folder: string): string {
  const [start, end] = readJsonLines<{ startedAt?: number; elapsedMs?: number }>(
    path.join(folder, "timing.jsonl"),
  );
  if (end?.elapsedMs !== undefined) return `elapsed ${(end.elapsedMs / 1000).toFixed(3)} s`;
  if (start?.startedAt !== undefined) {
    let last = start.startedAt;
    for (const name of ["units.jsonl", "cases.jsonl", "steps.jsonl", "stopped.jsonl"]) {
      const stat = fs.statSync(path.join(folder, name), { throwIfNoEntry: false });
      if (stat && stat.mtimeMs > last) last = stat.mtimeMs;
    }
    if (last > start.startedAt)
      return `elapsed at least ${Math.floor(last - start.startedAt)} ms (partial)`;
  }
  return "elapsed unavailable";
}
