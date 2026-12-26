import type { IEvidenceConfig } from "@wrtnlabs/evidence";

/** What every public film unit answers. */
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
      name: "public film functions",
      type: "typescript",
      root: "src",
      files: [
        "operations/**/*.ts",
        "render/**/*.ts",
        "sound/**/*.ts",
        "!**/*.test.ts",
        "!**/index.ts",
      ],
      symbol: "function",
      evidenceFiles: ["predicate/**/*.md"],
      reference,
    },
    {
      // `sound/` is left out here: a constant that merges with a namespace of its
      // own name has one address for two units, which evidence cannot bind.
      name: "public film members and constants",
      type: "typescript",
      root: "src",
      files: [
        "operations/**/*.ts",
        "render/**/*.ts",
        "!**/*.test.ts",
        "!**/index.ts",
      ],
      symbol: "property",
      evidenceFiles: ["predicate/**/*.md"],
      reference,
    },
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;

export default config;
