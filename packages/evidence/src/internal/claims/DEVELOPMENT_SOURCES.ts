import type { IEvidenceMarkdownReference } from "@wrtnlabs/evidence";

import type { IAutoMovieEvidenceDevelopmentProps } from "../../development/IAutoMovieEvidenceDevelopmentProps";
import { BODY_ROOT } from "../manuscript/BODY_ROOT";
import { CATALOG_FILES } from "./CATALOG_FILES";
import type { IDevelopmentSource } from "./IDevelopmentSource";

/** Screenplay files, which scenes and films cite. */
export const SCREENPLAY_TEXT: Omit<IEvidenceMarkdownReference, "symbol"> = {
  type: "markdown",
  files: [`${BODY_ROOT}/screenplay/**/*.md`],
};

/** Scene sources without the review catalog's cases. */
export const SCENE_FILES: readonly string[] = [
  "src/composition/scenes/**/*.ts",
  `!${CATALOG_FILES.cases}`,
];

/** Film sources without the review catalog's film. */
export const FILM_FILES: readonly string[] = [
  "src/composition/films/**/*.ts",
  `!${CATALOG_FILES.film}`,
];

/** Entity sources. */
export const ENTITY_FILES: readonly string[] = ["src/entities/**/*.ts"];

/** A named stage's kinds of source. */
type DevelopmentStage = Exclude<
  keyof IAutoMovieEvidenceDevelopmentProps,
  "sources"
>;

/**
 * The kinds of source each named development stage checks.
 *
 * An entity is a class whose methods are its capabilities, so types and
 * functions answer. Laws, interactions and consequences share one checklist.
 * Scenes cite the sections and beats they realize, films the scene files they
 * order.
 */
export const DEVELOPMENT_SOURCES: Readonly<
  Record<DevelopmentStage, readonly IDevelopmentSource[]>
> = {
  entities: [
    {
      name: "entities",
      files: [...ENTITY_FILES],
      symbol: ["type", "function"],
      checklists: ["contracts/development/entities.md"],
      cites: [],
    },
  ],
  behaviors: [
    {
      name: "behaviors",
      files: [
        "src/laws/**/*.ts",
        "src/interactions/**/*.ts",
        "src/consequences/**/*.ts",
      ],
      symbol: ["function"],
      checklists: ["contracts/development/behaviors.md"],
      cites: [],
    },
  ],
  composition: [
    {
      name: "scenes",
      files: [...SCENE_FILES],
      symbol: ["function"],
      checklists: ["contracts/development/composition.md"],
      cites: [{ ...SCREENPLAY_TEXT, symbol: ["h2", "h3"] }],
    },
    {
      name: "films",
      files: [...FILM_FILES],
      symbol: ["function"],
      checklists: ["contracts/development/films.md"],
      cites: [{ ...SCREENPLAY_TEXT, symbol: "file" }],
    },
  ],
  catalog: [
    {
      name: "review catalog",
      files: [CATALOG_FILES.cases, CATALOG_FILES.film],
      symbol: ["function"],
      checklists: ["contracts/development/catalog.md"],
      cites: [],
    },
  ],
};
