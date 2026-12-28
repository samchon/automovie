import type { IEvidenceConfig } from "@wrtnlabs/evidence";

export default {
  claims: [
    {
      name: "public evidence declarations",
      type: "typescript",
      root: "src",
      files: ["**/*.ts", "!internal/**", "!**/*.test.ts"],
      symbol: ["type", "function"],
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
  report: { limit: 50 },
} satisfies IEvidenceConfig;
