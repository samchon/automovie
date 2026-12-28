import type { IEvidenceConfig } from "@wrtnlabs/evidence";

const config = {
  claims: [
    {
      name: "motion primitives",
      type: "typescript",
      root: "src",
      files: ["primitives/**/*.ts", "composition/**/*.ts", "!**/*.test.ts"],
      symbol: "function",
      evidenceFiles: ["predicate/primitives/**/*.md", "predicate/composition/**/*.md"],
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
      name: "motion templates",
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

export default config;
