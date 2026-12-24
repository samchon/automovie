import type {
  EvidenceProgrammingSymbol,
  IEvidenceClaim,
} from "@wrtnlabs/evidence";

import { createChecklistReference } from "./createChecklistReference";

/**
 * Creates the source and test claims against the project's own checklists.
 *
 * Each claim selects exactly the declarations that owe its checklists, because
 * a claim reports an answer on a declaration outside its population as
 * unhosted. Source types and functions owe different checklists and share the
 * common one through a separate claim. Scenes, films and catalog cases realize
 * a screenplay rather than serve callers, so they document that under their own
 * contracts instead of the common one.
 *
 * @param root Reference root of the checklists, relative to the directory of
 *   `evidence.config.ts` with `/` separators.
 */
export function createEngineeringClaims(root: string): IEvidenceClaim[] {
  return ENGINEERING_SOURCES.map(
    ({ name, files, symbol, checklists }): IEvidenceClaim => ({
      name,
      type: "typescript",
      files: [...files],
      symbol: typeof symbol === "string" ? symbol : [...symbol],
      reference: createChecklistReference(
        root,
        checklists.map(
          (file: string): string => `contracts/development/${file}`,
        ),
      ),
    }),
  );
}

/** Which declarations answer which engineering checklists. */
const ENGINEERING_SOURCES: readonly IEngineeringSource[] = [
  {
    name: "production types",
    files: ["src/**/*.ts"],
    symbol: "type",
    checklists: ["design.md"],
  },
  {
    name: "production functions",
    files: ["src/**/*.ts"],
    symbol: "function",
    checklists: ["implementation.md"],
  },
  {
    name: "production tests",
    files: ["test/**/test_*.ts"],
    symbol: "function",
    checklists: ["common.md", "testing.md"],
  },
  {
    name: "production documentation",
    files: ["src/**/*.ts", "!src/composition/**"],
    symbol: ["type", "function"],
    checklists: ["common.md"],
  },
];

interface IEngineeringSource {
  name: string;
  files: readonly string[];
  symbol: EvidenceProgrammingSymbol | readonly EvidenceProgrammingSymbol[];
  checklists: readonly string[];
}
