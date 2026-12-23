import type {
  EvidenceProgrammingSymbol,
  IEvidenceClaim,
  IEvidenceMarkdownReference,
} from "@wrtnlabs/evidence";

import type { IAutoMovieEvidenceDevelopmentProps } from "../../development/IAutoMovieEvidenceDevelopmentProps";
import { PACKAGE_DOCS_ROOT } from "../manuscript/PACKAGE_DOCS_ROOT";

/**
 * Creates the claims of the enabled production-specific development contracts.
 *
 * Each enabled stage selects the exported declarations of its source folders
 * and requires each to answer every item of its checklist under
 * `contracts/development/` in its doc comment, read from the directory at
 * `props.skills`, by default the production's own `docs`. Entities
 * answer `entities.md` with their types, classes, functions and methods,
 * because an entity is a class whose methods are its capabilities. Behaviors
 * (laws, interactions and consequences) answer `behaviors.md`. For skilled
 * practice, the studied laws answer cites the observations used to coordinate
 * even installed actions. A study can also serve the screenplay alone. Scenes
 * answer `composition.md` and cite the screenplay scene file, or the sections
 * and beats of it they realize. Require coverage of every H2 section and H3
 * beat for authored text. For fixed text, a shared source claim lets scenes
 * cite scene files and films cite or exclude them. The film claim still requires
 * every scene file independently. A selected catalog's cases
 * and review film answer `catalog.md`. With `instructions`, the composition and
 * entities must also realize every instruction section, which no narrative
 * layer then cites, with no exclusion. The public configuration adds coverage
 * of the route's subject records when entities or composition are submitted.
 */
export function createDevelopmentContractClaims(
  props: IAutoMovieEvidenceDevelopmentProps & {
    /**
     * Reference root of the directory holding the stage checklists, relative
     * to the directory of `evidence.config.ts` with `/` separators; `..`
     * segments reach a workspace's shared tree.
     */
    skills?: string;

    /** Whether the supplied text must keep its original section structure. */
    fixedScreenplay?: boolean;

    /**
     * Whether, with an enabled composition stage, the composition and entities
     * must also realize every instruction section, as under narrative mode
     * none, where no narrative layer cites them. The caller passes it only when
     * `docs/instructions/` exists, because an empty reference fails the graph.
     */
    instructions?: boolean;
  } = {},
): IEvidenceClaim[] {
  const screenplay: string[] = ["docs/body/screenplay/**/*.md"];
  const scenes: string[] = [
    "src/composition/scenes/**/*.ts",
    "!src/composition/scenes/catalog/**",
  ];
  const films: string[] = [
    "src/composition/films/**/*.ts",
    "!src/composition/films/catalog.ts",
  ];
  const populations: ICreateDevelopmentContractClaimsPopulation[] = [
    {
      stage: "entities",
      name: "entities",
      checklist: "entities",
      files: ["src/entities/**/*.ts"],
      symbol: ["type", "function"],
    },
    {
      stage: "behaviors",
      name: "behaviors",
      checklist: "behaviors",
      files: [
        "src/laws/**/*.ts",
        "src/interactions/**/*.ts",
        "src/consequences/**/*.ts",
      ],
      symbol: ["function"],
    },
    {
      stage: "composition",
      name: "scenes",
      checklist: "composition",
      files: scenes,
      symbol: ["function"],
      ...(props.fixedScreenplay
        ? {}
        : {
            cited: { type: "markdown", files: screenplay, symbol: ["h2", "h3"] },
          }),
    },
    {
      stage: "composition",
      name: "films",
      checklist: "films",
      files: films,
      symbol: ["function"],
      cited: { type: "markdown", files: screenplay, symbol: "file" },
    },
    {
      stage: "catalog",
      name: "review catalog",
      checklist: "catalog",
      files: [
        "src/composition/scenes/catalog/**/*.ts",
        "src/composition/films/catalog.ts",
      ],
      symbol: ["function"],
    },
  ];
  const claims: IEvidenceClaim[] = populations
    .filter((entry): boolean => props[entry.stage] === "evidence")
    .map(
      (entry): IEvidenceClaim => ({
        name: entry.name,
        type: "typescript",
        files: [...entry.files],
        symbol: [...entry.symbol],
        reference: [
          {
            type: "markdown",
            root: props.skills ?? PACKAGE_DOCS_ROOT,
            files: [`contracts/development/${entry.checklist}.md`],
            symbol: "h2",
            checklist: true,
          },
          ...(entry.cited === undefined ? [] : [structuredClone(entry.cited)]),
        ],
      }),
    );
  if (props.fixedScreenplay && props.composition === "evidence")
    claims.push({
      name: "fixed screenplay sources",
      type: "typescript",
      files: [...scenes, ...films],
      symbol: "function",
      reference: { type: "markdown", files: screenplay, symbol: "file" },
    });
  if (props.instructions === true && props.composition === "evidence")
    claims.push({
      name: "the code realizes every instruction section",
      type: "typescript",
      files: [
        "src/composition/**/*.ts",
        "!src/composition/scenes/catalog/**",
        "!src/composition/films/catalog.ts",
        "src/entities/**/*.ts",
      ],
      symbol: ["type", "function"],
      reference: {
        type: "markdown",
        files: ["docs/instructions/*.md"],
        symbol: "h2",
        noEvidenceExclude: true,
      },
    });
  return claims;
}

interface ICreateDevelopmentContractClaimsPopulation {
  stage: keyof IAutoMovieEvidenceDevelopmentProps;
  name: string;
  checklist: string;
  files: string[];
  symbol: EvidenceProgrammingSymbol[];
  cited?: IEvidenceMarkdownReference;
}
