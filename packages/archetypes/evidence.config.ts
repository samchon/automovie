import type { IEvidenceConfig } from "@wrtnlabs/evidence";

export default {
  claims: [
    {
      name: "model declarations and compositions",
      type: "typescript",
      root: "src",
      files: ["models/**/*.ts", "!models/core/**/*.ts", "!**/*.test.ts"],
      symbol: "function",
      evidenceFiles: ["predicate/models/**/*.md", "!predicate/models/core/**/*.md"],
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
      name: "archetype primitives",
      type: "typescript",
      root: "src",
      files: ["primitives/**/*.ts", "models/core/**/*.ts", "!**/*.test.ts"],
      symbol: "function",
      evidenceFiles: ["predicate/primitives/**/*.md", "predicate/models/core/**/*.md"],
      reference: {
        type: "markdown",
        files: [".agents/skills/contracts/primitives.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
        requireSatisfied: true,
      },
    },
    {
      name: "archetype templates",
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
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;
