import type { IEvidenceConfig } from "@wrtnlabs/evidence";

const files: string[] = ["src/**/*.ts", "!src/internal/**", "!src/executable/**", "!src/**/*.test.ts"];

const config = {
  claims: [
    {
      name: "archetypes public functions",
      type: "typescript",
      files,
      symbol: "function",
      evidenceFiles: ["predicate/**/*.md"],
      reference: {
        type: "typescript",
        files,
        symbol: "function",
        noEvidenceExclude: true,
        uniqueEvidence: true,
        singleEvidencePerSymbol: true,
      },
    },
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;

export default config;
