import type { IEvidenceConfig } from "@wrtnlabs/evidence";

const evidenceConfig = {
  claims: [
    {
      name: "public kinematics functions",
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
    {
      name: "kinematics work",
      type: "markdown",
      files: ["AGENTS.md"],
      symbol: "file",
      evidenceFiles: ["predicate/**/*.md"],
      reference: {
        type: "markdown",
        root: "../compiler",
        files: [".agents/skills/contracts/work.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
        requireSatisfied: true,
      },
    },
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;

export { evidenceConfig as "evidence.config", evidenceConfig as default };
