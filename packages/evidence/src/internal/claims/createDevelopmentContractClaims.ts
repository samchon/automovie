import type {
  IEvidenceClaim,
  IEvidenceMarkdownReference,
} from "@wrtnlabs/evidence";

import type { IAutoMovieEvidenceDevelopmentProps } from "../../development/IAutoMovieEvidenceDevelopmentProps";
import { DEVELOPMENT_SOURCES } from "./DEVELOPMENT_SOURCES";
import { ENTITY_FILES } from "./ENTITY_FILES";
import { FILM_FILES } from "./FILM_FILES";
import type { IDevelopmentSource } from "./IDevelopmentSource";
import { SCENE_FILES } from "./SCENE_FILES";
import { SCREENPLAY_TEXT } from "./SCREENPLAY_TEXT";
import { createChecklistReference } from "./createChecklistReference";

/**
 * Creates the claims of the enabled production-specific development contracts.
 *
 * Each enabled stage selects the exported declarations of its source folders
 * and requires each to answer every item of its checklist in its doc comment,
 * together with the story text it cites. The stages are rows of
 * `DEVELOPMENT_SOURCES`. A production adds further kinds of source through
 * `development.sources`.
 *
 * For fixed text, scenes cite whole scene files instead of sections, and a
 * shared source claim lets scenes cite and films cite or exclude them. The film
 * claim still requires every scene file independently. With `instructions`,
 * the composition and entities must also realize every instruction section,
 * which no narrative layer then cites, with no exclusion.
 */
export function createDevelopmentContractClaims(
  props: ICreateDevelopmentContractClaimsProps,
): IEvidenceClaim[] {
  const screenplay: Omit<IEvidenceMarkdownReference, "symbol"> | null =
    props.screenplay === undefined ? SCREENPLAY_TEXT : props.screenplay;
  const rows: IDevelopmentSource[] = Object.entries(DEVELOPMENT_SOURCES)
    .filter(
      ([stage]): boolean =>
        props.stages[stage as keyof typeof DEVELOPMENT_SOURCES] === "evidence",
    )
    .flatMap(([, sources]): readonly IDevelopmentSource[] => sources)
    .map((source: IDevelopmentSource): IDevelopmentSource => {
      if (props.fixedScreenplay && source.name === SECTION_READER)
        return { ...source, cites: [] };
      if (source.cites.length === 0) return source;
      if (screenplay === null) return { ...source, cites: [] };
      return {
        ...source,
        cites: source.cites.map(
          (cite: IEvidenceMarkdownReference): IEvidenceMarkdownReference => ({
            ...screenplay,
            symbol: cite.symbol,
          }),
        ),
      };
    });
  const composed: boolean = props.stages.composition === "evidence";
  return [
    ...[...rows, ...props.sources].map(
      (source: IDevelopmentSource): IEvidenceClaim => ({
        name: source.name,
        type: "typescript",
        files: [...source.files],
        symbol: [...source.symbol],
        ...(source.disabled ? { disabled: true } : {}),
        reference: [
          ...source.checklists.map(
            (file: string): IEvidenceMarkdownReference =>
              createChecklistReference(props.root, [file]),
          ),
          ...structuredClone(source.cites),
        ],
      }),
    ),
    ...(props.fixedScreenplay && composed && screenplay !== null
      ? [
          {
            name: "fixed screenplay sources",
            type: "typescript",
            files: [...SCENE_FILES, ...FILM_FILES],
            symbol: "function",
            reference: structuredClone({ ...screenplay, symbol: "file" }),
          } satisfies IEvidenceClaim,
        ]
      : []),
    ...(props.instructions && composed
      ? [
          {
            name: "the code realizes every instruction section",
            type: "typescript",
            files: [
              "src/composition/**/*.ts",
              ...[...SCENE_FILES, ...FILM_FILES].filter(
                (file: string): boolean => file.startsWith("!"),
              ),
              ...ENTITY_FILES,
            ],
            symbol: ["type", "function"],
            reference: {
              type: "markdown",
              files: ["docs/instructions/*.md"],
              symbol: "h2",
              noEvidenceExclude: true,
            },
          } satisfies IEvidenceClaim,
        ]
      : []),
  ];
}

/** The kind of source that reads sections, which fixed text does not have. */
const SECTION_READER: string = "scenes";

interface ICreateDevelopmentContractClaimsProps {
  /** Named stages the production selected. */
  stages: Pick<
    IAutoMovieEvidenceDevelopmentProps,
    keyof typeof DEVELOPMENT_SOURCES
  >;

  /** Kinds of source the production describes itself. */
  sources: readonly IDevelopmentSource[];

  /**
   * Reference root of the checklists, relative to the directory of
   * `evidence.config.ts` with `/` separators; `..` segments reach a
   * workspace's shared tree.
   */
  root: string;

  /**
   * Screenplay files that composition claims cite. Omission defaults to
   * `SCREENPLAY_TEXT`; `null` omits the screenplay citation when described
   * layers author no screenplay layer.
   */
  screenplay?: Omit<IEvidenceMarkdownReference, "symbol"> | null;

  /** Whether the supplied text must keep its original section structure. */
  fixedScreenplay: boolean;

  /**
   * Whether, with an enabled composition stage, the composition and entities
   * must also realize every instruction section, as under narrative mode none,
   * where no narrative layer cites them. The caller passes it only when
   * `docs/instructions/` exists, because an empty reference fails the graph.
   */
  instructions: boolean;
}
