import type { IEvidenceConfig } from "@wrtnlabs/evidence";

const config = {
  claims: [
    {
      name: "engine services",
      type: "typescript",
      root: "src",
      files: [
        "services/AutoMovieKinematicsBaseChecking.ts",
        "services/AutoMovieKinematicsBaseLaying.ts",
        "services/AutoMovieKinematicsContactPlacing.ts",
        "services/AutoMovieKinematicsFramePlaying.ts",
        "services/AutoMovieKinematicsMassMovement.ts",
        "services/AutoMovieKinematicsMassSupport.ts",
        "services/AutoMovieKinematicsMomentTimes.ts",
        "services/AutoMovieKinematicsMotionAddition.ts",
        "services/AutoMovieKinematicsMotionBounding.ts",
        "services/AutoMovieKinematicsMotionNaming.ts",
        "services/AutoMovieKinematicsMotionPlaying.ts",
        "services/AutoMovieKinematicsMotionWriting.ts",
        "services/AutoMovieKinematicsPathLaying.ts",
        "services/AutoMovieKinematicsPathTiming.ts",
        "services/AutoMovieKinematicsPhaseCut.ts",
        "services/AutoMovieKinematicsPoseJoining.ts",
        "services/AutoMovieKinematicsPoseSolve.ts",
        "services/AutoMovieKinematicsRankedProgram.ts",
        "services/AutoMovieKinematicsRigAdmission.ts",
        "services/AutoMovieKinematicsSolveOrder.ts",
        "services/AutoMovieKinematicsStagingReading.ts",
        "services/AutoMovieKinematicsStatementReads.ts",
        "services/AutoMovieKinematicsTreeSweep.ts",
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
