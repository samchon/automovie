import type { IEvidenceConfig } from "@wrtnlabs/evidence";

export default {
  claims: [
    {
      name: "public host operations",
      type: "typescript",
      root: "src",
      files: ["**/*.ts", "!internal/**", "!**/*.test.ts"],
      symbol: "function",
      evidenceFiles: ["predicate/**/*.md"],
      reference: {
        type: "markdown",
        files: [".agents/skills/contracts/clauses.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
        requireSatisfied: true,
      },
    },
  ],
  report: { limit: 500 },
} satisfies IEvidenceConfig;
