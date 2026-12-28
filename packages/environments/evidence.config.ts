import type { IEvidenceConfig } from "@wrtnlabs/evidence";

export default {
  claims: [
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
