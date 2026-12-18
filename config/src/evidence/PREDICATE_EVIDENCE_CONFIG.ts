import type { IEvidenceConfig } from "@wrtnlabs/evidence";

/**
 * Public functions of the cleanup targets: Motion areas 1 to 8 and Archetypes
 * areas 1 to 8.
 *
 * The package entries add the public alias of every function without adding a
 * unit, so `evidence list` shows each one under the name an author imports.
 * The motion compiler and the files no author can import stay outside.
 */
const PUBLIC_FUNCTIONS: string[] = [
  "packages/motions/src/index.ts",
  "packages/motions/src/primitives/**/*.ts",
  "!packages/motions/src/primitives/compiler/**",
  "packages/motions/src/templates/**/*.ts",
  "packages/archetypes/src/**/*.ts",
  "!packages/archetypes/src/internal/**",
  "!packages/archetypes/src/executable/**",
  "!**/*.test.ts",
];

/**
 * One obligation per public function of the cleanup targets: a statement in
 * `predicate/` that the function only declares or composes and leaves every
 * calculation to its compiler.
 *
 * Each function hosts its statement in its own Markdown document and cites
 * itself there. The review pins the function's fingerprint, so a statement
 * expires when the function changes. `predicate/README.md` states what to
 * write, and `inspectPredicateStatements` enforces what the checker cannot.
 */
export const PREDICATE_EVIDENCE_CONFIG = {
  claims: [
    {
      name: "public functions of the cleanup targets",
      type: "typescript",
      files: PUBLIC_FUNCTIONS,
      symbol: "function",
      evidenceFiles: ["predicate/**/*.md", "!predicate/README.md"],
      reference: {
        type: "typescript",
        files: PUBLIC_FUNCTIONS,
        symbol: "function",
        noEvidenceExclude: true,
        uniqueEvidence: true,
        singleEvidencePerSymbol: true,
        requireReview: true,
      },
    },
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;
