import type { IEvidenceConfig } from "@wrtnlabs/evidence";
import * as fs from "node:fs";
import * as path from "node:path";

import { slug } from "../independentOperations/slug.ts";

export function referenceClauses(home: string, config: IEvidenceConfig): Map<string, string[]> {
  const result = new Map<string, string[]>();
  for (const claim of config.claims) {
    const references = Array.isArray(claim.reference) ? claim.reference : [claim.reference];
    const targets: string[] = [];
    for (const reference of references)
      for (const file of (reference as { files?: readonly string[] }).files ?? []) {
        const full = path.resolve(home, file);
        if (!fs.existsSync(full) || !file.endsWith(".md")) continue;
        for (const line of fs.readFileSync(full, "utf8").split(/\r?\n/u)) {
          const match = /^## (.+?)\s*$/u.exec(line);
          if (match) targets.push(`${file}#${slug(match[1]!)}`);
        }
      }
    result.set(claim.name ?? "", targets);
  }
  return result;
}
