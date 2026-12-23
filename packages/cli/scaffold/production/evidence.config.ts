import type { IEvidenceConfig } from "@wrtnlabs/evidence";

// Each claim names the files that cite and the files they must cite. This table
// is yours: add, narrow or delete claims as the production's folders change.

/** Where each part of the story lies, at any depth. */
const SETTINGS: string[] = ["docs/body/settings/**/*.md", "!**/index.md"];
const TREATMENTS: string[] = ["docs/body/treatments/**/*.md", "!**/index.md"];
const SCRIPTS: string[] = ["docs/body/scripts/**/*.md", "!**/index.md"];
const SCREENPLAY: string[] = ["docs/body/screenplay/**/*.md", "!**/index.md"];

/** Subject records of a production without settings. */
const RECORDS: string[] = [
  "docs/body/brief/**/*.md",
  "docs/instructions/subject-*.md",
];

export default {
  claims: [
    {
      name: "treatments cite the settings",
      type: "markdown",
      files: TREATMENTS,
      reference: { type: "markdown", files: SETTINGS, symbol: "h2" },
    },
    {
      name: "scripts cite the treatments",
      type: "markdown",
      files: SCRIPTS,
      reference: { type: "markdown", files: TREATMENTS, symbol: "h2" },
    },
    {
      name: "the screenplay cites the scripts or the subject records",
      type: "markdown",
      files: SCREENPLAY,
      reference: {
        type: "markdown",
        files: [...RECORDS, ...SCRIPTS],
        symbol: "h2",
      },
    },
    {
      name: "scenes in code cite their screenplay files",
      type: "typescript",
      files: [
        "src/composition/scenes/**/*.ts",
        "!src/composition/scenes/catalog/**",
      ],
      reference: { type: "markdown", files: SCREENPLAY, symbol: "file" },
    },
    {
      name: "entities in code cite their subjects",
      type: "typescript",
      files: ["src/entities/**/*.ts"],
      reference: {
        type: "markdown",
        // World rules and sound palettes become no entity.
        files: [...RECORDS, ...SETTINGS, "!**/world/**", "!**/sound/**"],
        symbol: "file",
      },
    },
  ],
} satisfies IEvidenceConfig;
