import type { IEvidenceConfig } from "@wrtnlabs/evidence";

/** What every public film unit answers. */
const reference = {
  type: "markdown",
  files: [".agents/skills/contracts/clauses.md"],
  symbol: "h2",
  checklist: true,
  noEvidenceExclude: true,
  requireSatisfied: true,
} satisfies IEvidenceConfig["claims"][number]["reference"];

const evidenceConfig = {
  claims: [
    {
      name: "public film functions",
      type: "typescript",
      root: "src",
      files: ["**/*.ts", "!internal/**", "!**/*.test.ts"],
      symbol: "function",
      evidenceFiles: ["predicate/**/*.md"],
      reference,
    },
    {
      name: "public film members and constants",
      type: "typescript",
      root: "src",
      files: ["**/*.ts", "!internal/**", "!**/*.test.ts"],
      symbol: "property",
      evidenceFiles: ["predicate/**/*.md"],
      reference,
    },
    {
      name: "film work",
      type: "markdown",
      files: ["AGENTS.md"],
      symbol: "file",
      evidenceFiles: ["predicate/**/*.md"],
      reference: {
        type: "markdown",
        root: "../compiler",
        files: [".agents/skills/contracts/work.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
        requireSatisfied: true,
      },
    },
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;

export { evidenceConfig as "evidence.config", evidenceConfig as default };
