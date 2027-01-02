import type { IEvidenceConfig } from "@wrtnlabs/evidence";

export default {
  claims: [
    {
      name: "public geometry functions",
      type: "typescript",
      root: "src",
      files: [
        "**/*.ts",
        "!internal/**",
        "internal/mesh-follow/operations/boxMeshFace.ts",
        "!**/*.test.ts",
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
