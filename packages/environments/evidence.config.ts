import type { IEvidenceConfig } from "@wrtnlabs/evidence";

export default {
  claims: [
    {
      name: "environment templates",
      type: "typescript",
      root: "src",
      files: ["templates/**/*.ts", "!**/*.test.ts"],
      symbol: "function",
      evidenceFiles: ["predicate/templates/**/*.md"],
      reference: {
        type: "markdown",
        files: [".agents/skills/contracts/templates.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
        requireSatisfied: true,
      },
    },
    {
      name: "environment primitives",
      type: "typescript",
      root: "src",
      files: ["primitives/**/*.ts", "!**/*.test.ts"],
      symbol: "function",
      evidenceFiles: ["predicate/primitives/**/*.md"],
      reference: {
        type: "markdown",
        files: [".agents/skills/contracts/primitives.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
        requireSatisfied: true,
      },
    },
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;
