import type { IEvidenceConfig } from "@wrtnlabs/evidence";

/** What every public CLI unit answers. */
const reference = {
  type: "markdown",
  files: [".agents/skills/contracts/clauses.md"],
  symbol: "h2",
  checklist: true,
  noEvidenceExclude: true,
} satisfies IEvidenceConfig["claims"][number]["reference"];

const config = {
  claims: [
    {
      name: "public CLI declarations",
      type: "typescript",
      root: "src",
      files: ["**/*.ts", "!internal/**", "!**/*.test.ts", "!**/index.ts"],
      symbol: ["type", "function"],
      evidenceFiles: ["predicate/**/*.md"],
      reference,
    },
    {
      // A preset a production imports is a constant, not a function.
      name: "public CLI constants",
      type: "typescript",
      root: "src",
      files: ["lint/**/*.ts", "!**/*.test.ts", "!**/index.ts"],
      symbol: "property",
      evidenceFiles: ["predicate/**/*.md"],
      reference,
    },
  ],
  report: { limit: 500 },
} satisfies IEvidenceConfig;

export default config;
