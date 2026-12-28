import type { IEvidenceConfig } from "@wrtnlabs/evidence";

const evidenceConfig = {
  claims: [
    {
      name: "model declarations and compositions",
      type: "typescript",
      root: "src",
      files: ["models/**/*.ts", "!**/*.test.ts"],
      symbol: "function",
      evidenceFiles: ["predicate/models/**/*.md"],
      reference: {
        type: "markdown",
        files: [".agents/skills/contracts/models.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
        requireSatisfied: true,
      },
    },
    {
      name: "environment declarations and spaces",
      type: "typescript",
      root: "src",
      files: ["environments/**/*.ts", "!**/*.test.ts"],
      symbol: "function",
      evidenceFiles: ["predicate/environments/**/*.md"],
      reference: {
        type: "markdown",
        files: [".agents/skills/contracts/environments.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
        requireSatisfied: true,
      },
    },
    {
      name: "catalog coverage",
      type: "markdown",
      files: ["AGENTS.md"],
      symbol: "file",
      evidenceFiles: ["predicate/**/*.md"],
      reference: {
        type: "markdown",
        files: [".agents/skills/contracts/catalog.md"],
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
