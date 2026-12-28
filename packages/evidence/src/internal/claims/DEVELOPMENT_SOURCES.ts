import type { IAutoMovieEvidenceDevelopmentProps } from "../../development/IAutoMovieEvidenceDevelopmentProps";
import { CATALOG_FILES } from "./CATALOG_FILES";
import { ENTITY_FILES } from "./ENTITY_FILES";
import { FILM_FILES } from "./FILM_FILES";
import type { IDevelopmentSource } from "./IDevelopmentSource";
import { SCENE_FILES } from "./SCENE_FILES";
import { SCREENPLAY_TEXT } from "./SCREENPLAY_TEXT";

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
      sectionCites: true,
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
