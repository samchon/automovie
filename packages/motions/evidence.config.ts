import type { IEvidenceConfig } from "@wrtnlabs/evidence";

const files: string[] = ["src/index.ts", "src/primitives/**/*.ts", "!src/primitives/compiler/**", "src/templates/**/*.ts", "!src/**/*.test.ts"];

const config = {
  claims: [
    {
      name: "motions public functions",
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
