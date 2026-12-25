import type { IEvidenceConfig } from "@wrtnlabs/evidence";

const config = {
  claims: [
    {
      name: "compiler orchestration",
      type: "typescript",
      root: "src",
      files: [
        "services/AutoMovieCompilerRigReading.ts",
        "services/AutoMovieCompilerStagingCompilation.ts",
      ],
      symbol: "function",
      evidenceFiles: [
        "predicate/services/AutoMovieCompilerRigReading.md",
        "predicate/services/AutoMovieCompilerStagingCompilation.md",
      ],
      reference: [
        {
          type: "markdown",
          files: [".agents/skills/contracts/clauses.md"],
          symbol: "h2",
          checklist: true,
          noEvidenceExclude: true,
        },
        {
          type: "markdown",
          files: [".agents/skills/contracts/orchestration.md"],
          symbol: "h2",
          checklist: true,
          noEvidenceExclude: true,
        },
      ],
    },
    {
      name: "compiler infrastructure",
      type: "typescript",
      root: "src",
      files: [
        "services/AutoMovieCompilerMotionLayout.ts",
        "services/AutoMovieCompilerMotionLoading.ts",
        "services/AutoMovieCompilerMotionStoring.ts",
        "services/AutoMovieCompilerRecording.ts",
      ],
      symbol: "function",
      evidenceFiles: [
        "predicate/services/AutoMovieCompilerMotionLayout.md",
        "predicate/services/AutoMovieCompilerMotionLoading.md",
        "predicate/services/AutoMovieCompilerMotionStoring.md",
        "predicate/services/AutoMovieCompilerRecording.md",
      ],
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
