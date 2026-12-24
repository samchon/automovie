import type { IEvidenceConfig } from "@wrtnlabs/evidence";

const config = {
  claims: [
    {
      name: "engine services",
      type: "typescript",
      root: "src",
      files: [
        "services/AutoMovieCompilerMotionLayout.ts",
        "services/AutoMovieCompilerMotionLoading.ts",
        "services/AutoMovieCompilerMotionStoring.ts",
        "services/AutoMovieCompilerRecording.ts",
        "services/AutoMovieCompilerRigReading.ts",
        "services/AutoMovieCompilerStagingCompilation.ts",
      ],
      symbol: "function",
      evidenceFiles: ["predicate/**/*.md"],
      reference: {
        type: "markdown",
        root: "../..",
        files: [".agents/skills/engine-contracts/clauses.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
      },
    },
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;

export default config;
