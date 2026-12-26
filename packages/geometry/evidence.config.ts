import type { IEvidenceConfig } from "@wrtnlabs/evidence";

const config = {
  claims: [
    {
      name: "public geometry modules",
      type: "typescript",
      root: "src",
      files: [
        "**/*.ts",
        "!internal/**",
        "!operations/**",
        "!**/*.test.ts",
        "!**/index.ts",
      ],
      symbol: "function",
      evidenceFiles: ["predicate/**/*.md"],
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
