import type { IEvidenceConfig } from "@wrtnlabs/evidence";

const config = {
  claims: [
    {
      name: "compiler sdk",
      type: "typescript",
      root: "src",
      files: ["*.ts", "!**/*.test.ts", "!index.ts"],
      symbol: "function",
      evidenceFiles: ["predicate/sdk/**/*.md"],
      reference: {
        type: "markdown",
        files: [".agents/skills/contracts/clauses.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
      },
    },
    {
      name: "compiler services",
      type: "typescript",
      root: "src",
      files: ["services/**/*.ts", "!**/*.test.ts", "!**/index.ts"],
      symbol: "function",
      evidenceFiles: ["predicate/services/**/*.md"],
      reference: {
        type: "markdown",
        files: [".agents/skills/contracts/clauses.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
      },
    },
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;

export default config;
