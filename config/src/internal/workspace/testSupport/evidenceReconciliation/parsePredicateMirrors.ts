import * as fs from "node:fs";
import * as path from "node:path";

import type { IMirrorAnswer } from "./IMirrorAnswer.ts";
import type { IMirrorOwner } from "./IMirrorOwner.ts";
import type { IMirrors } from "./IMirrors.ts";

export function parsePredicateMirrors(home: string): IMirrors {
  const owners: IMirrorOwner[] = [];
  const answers: IMirrorAnswer[] = [];
  const problems: string[] = [];
  const walk = (directory: string): void => {
    if (!fs.existsSync(directory)) return;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!entry.name.endsWith(".md")) continue;
      const mirror = path.relative(home, full).replaceAll("\\", "/");
      let owner: string | null = null;
      let current: { target: string; kind: "evidence" | "evidenceExclude" | "unknown"; statuses: string[] } | null = null;
      const flush = (): void => {
        if (owner === null || current === null) return;
        const malformed: string[] = [];
        if (current.statuses.length === 0) malformed.push("missing-status");
        else if (current.statuses.length > 1) malformed.push("multiple-status");
        const raw: string | undefined = current.statuses.at(-1);
        if (raw !== undefined && raw !== "true" && raw !== "false") malformed.push("invalid-status");
        const status: string | null = malformed.length === 0 ? raw! : null;
        answers.push({
          owner, mirror, target: current.target, kind: current.kind, status, malformed,
        });
        current = null;
      };
      for (const line of fs.readFileSync(full, "utf8").split(/\r?\n/u)) {
        const heading = /^# (src\/\S+\.ts#\S+)\s*$/u.exec(line);
        if (heading !== null) {
          flush();
          owner = heading[1]!;
          owners.push({ owner, mirror });
          continue;
        }
        const clause = /^## (@evidence(?:Exclude)?) (\S+)\s*$/u.exec(line);
        if (clause !== null) {
          flush();
          if (owner === null) {
            problems.push(`${mirror}: answer without owner: ${line}`);
            continue;
          }
          const kind: "evidence" | "evidenceExclude" =
            clause[1] === "@evidenceExclude" ? "evidenceExclude" : "evidence";
          current = { target: clause[2]!, kind, statuses: [] };
          continue;
        }
        if (line.startsWith("## ")) {
          flush();
          continue;
        }
        const status = /^- satisfied:\s*(.*?)\s*$/u.exec(line);
        if (status !== null) {
          if (current === null) problems.push(`${mirror}: status without answer: ${line}`);
          else current!.statuses.push(status[1]!);
        }
      }
      flush();
    }
  };
  walk(path.join(home, "predicate"));
  return { owners, answers, problems };
}

