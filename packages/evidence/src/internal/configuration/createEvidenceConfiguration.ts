import type {
  IEvidenceClaim,
  IEvidenceConfig,
  IEvidenceMarkdownReference,
} from "@wrtnlabs/evidence";
import fs from "node:fs";
import path from "node:path";

import type { IAutoMovieEvidenceConfigProps } from "../../config/IAutoMovieEvidenceConfigProps";
import type { IAutoMovieEvidenceSource } from "../../development/IAutoMovieEvidenceSource";
import type { IAutoMovieEvidenceCitation } from "../../narrative/IAutoMovieEvidenceCitation";
import { assertFilmCatalogLayout } from "../assertFilmCatalogLayout";
import { assertProductionContractLayout } from "../assertProductionContractLayout";
import { DEVELOPMENT_SOURCES } from "../claims/DEVELOPMENT_SOURCES";
import { ENTITY_FILES } from "../claims/ENTITY_FILES";
import type { IDevelopmentSource } from "../claims/IDevelopmentSource";
import { RESEARCH_FILES } from "../claims/RESEARCH_FILES";
import { createDevelopmentContractClaims } from "../claims/createDevelopmentContractClaims";
import { createEngineeringClaims } from "../claims/createEngineeringClaims";
import { createResearchClaims } from "../claims/createResearchClaims";
import { createLayerReference } from "../contracts/references/createLayerReference";
import { createReferenceRoot } from "../createReferenceRoot";
import { BODY_ROOT } from "../manuscript/BODY_ROOT";
import type { IStory } from "../manuscript/IStory";
import type { IStoryLayer } from "../manuscript/IStoryLayer";
import { PACKAGE_DOCS_ROOT } from "../manuscript/PACKAGE_DOCS_ROOT";
import { assertStage } from "../manuscript/assertStage";
import { createLayerStory } from "../manuscript/createLayerStory";
import { createRouteStory } from "../manuscript/createRouteStory";
import { isCitable } from "../manuscript/isCitable";
import { locateLayer } from "../manuscript/locateLayer";
import { resolveSkillsDirectory } from "../resolveSkillsDirectory";
import { hasSelectedFile } from "../selection/hasSelectedFile";
import { applyRequireSatisfied } from "./applyRequireSatisfied";
import { collectStoryClaims } from "./collectStoryClaims";

/** Assemble the selected native Evidence graph at a production location. */
export function createEvidenceConfiguration(
  props: IAutoMovieEvidenceConfigProps,
): IEvidenceConfig {
  if (!path.isAbsolute(props.location))
    throw new Error(
      "Evidence location must be an absolute project directory, such as import.meta.dirname.",
    );
  assertProductionContractLayout(props.location, props.skills);
  assertRootStages(props);
  const narrative: IAutoMovieEvidenceConfigProps["narrative"] = props.narrative;
  const story: IStory | undefined = createStory(props);
  const root: string = createReferenceRoot(
    props.location,
    resolveSkillsDirectory(props),
  );
  const { sources, catalog, ...stages } = props.development ?? {};
  const cataloged: boolean =
    (catalog === "evidence" ||
      (catalog === undefined && stages.composition === "evidence")) &&
    assertFilmCatalogLayout(props.location, catalog === "evidence");

  const requireSatisfied: boolean = props.requireSatisfied === true;
  const wrap = (list: readonly IEvidenceClaim[]): IEvidenceClaim[] =>
    requireSatisfied ? applyRequireSatisfied(list) : [...list];
  const claims: IEvidenceClaim[] = [
    ...wrap(
      (props.engineering ?? "evidence") === "evidence"
        ? createEngineeringClaims(root)
        : [],
    ),
    ...structuredClone(props.claims ?? []),
    ...wrap(
      createDevelopmentContractClaims({
        stages: { ...stages, catalog: cataloged ? "evidence" : "disabled" },
        sources: resolveSources(story, sources ?? []),
        root,
        screenplay: resolveRealizedReference(props.location, narrative, story),
        fixedScreenplay:
          narrative?.mode === "none" && narrative.screenplay === "fixed",
        instructions:
          narrative?.mode === "none" &&
          fs.existsSync(
            path.join(props.location, PACKAGE_DOCS_ROOT, "instructions"),
          ),
      }),
    ),
    ...wrap(
      stages.entities === "evidence" || stages.composition === "evidence"
        ? createSubjectClaims(story)
        : [],
    ),
    ...wrap(
      props.research === "evidence" ||
        (props.research === undefined &&
          narrative?.mode === "short" &&
          hasSelectedFile(props.location, RESEARCH_FILES, story?.readDirectory))
        ? createResearchClaims(story ?? {
            location: props.location,
            skills: props.skills,
          })
        : [],
    ),
  ];
  const own: IEvidenceClaim[] = structuredClone(narrative?.claims ?? []);
  return story === undefined
    ? { severity: "error", claims: [...claims, ...own] }
    : { claims: [...collectStoryClaims(story, own, requireSatisfied), ...claims] };
}

/** Refuse unknown stage values on engineering, research and development. */
function assertRootStages(props: IAutoMovieEvidenceConfigProps): void {
  if (props.engineering !== undefined)
    assertStage("engineering", props.engineering);
  if (props.research !== undefined) assertStage("research", props.research);
  if (props.development === undefined) return;
  for (const name of Object.keys(DEVELOPMENT_SOURCES) as (keyof typeof DEVELOPMENT_SOURCES)[]) {
    const stage: unknown = props.development[name];
    if (stage !== undefined) assertStage(`development.${name}`, stage);
  }
}

/**
 * Resolve the realized story layer reference for composition claims.
 *
 * Described layers select the layer marked `realized` (with `"screenplay"`
 * resolved as the backward-compatible default in `createLayerStory`), or fall
 * back to `docs/body/screenplay` only when no layer explicitly opted out and
 * files exist there, avoiding a hardcoded missing path on custom layer layouts.
 */
function resolveRealizedReference(
  location: string,
  narrative: IAutoMovieEvidenceConfigProps["narrative"],
  story: IStory | undefined,
): Omit<IEvidenceMarkdownReference, "symbol"> | null | undefined {
  if (narrative?.mode !== "layers" || story === undefined) return undefined;
  const realized: IStoryLayer | undefined = story.layers.find(
    (layer: IStoryLayer): boolean => layer.realized === true,
  );
  if (realized !== undefined)
    return {
      type: "markdown",
      ...locateLayer(story, realized, realized.files),
    };
  if (
    story.layers.some(
      (layer: IStoryLayer): boolean => layer.realized === false,
    )
  )
    return null;
  return hasSelectedFile(path.join(location, BODY_ROOT, "screenplay"), ["**/*.md"], story.readDirectory)
    ? undefined
    : null;
}

/** Resolve the authored layers, or nothing when the production has none. */
function createStory(props: IAutoMovieEvidenceConfigProps): IStory | undefined {
  const { narrative, location, skills } = props;
  if (narrative === undefined || narrative.mode === "none") return undefined;
  return narrative.mode === "layers"
    ? createLayerStory({ location, skills }, narrative.layers)
    : createRouteStory({ location, skills }, narrative);
}

/**
 * Resolve the kinds of source a production describes itself.
 *
 * A cited layer that is still empty is left out. A source with nothing else to
 * answer stays in the graph, disabled.
 *
 * @throws When a source answers nothing, or cites a layer without a story.
 */
function resolveSources(
  story: IStory | undefined,
  sources: readonly IAutoMovieEvidenceSource[],
): IDevelopmentSource[] {
  return sources.map((source: IAutoMovieEvidenceSource): IDevelopmentSource => {
    const cites: IAutoMovieEvidenceCitation[] = source.cites ?? [];
    const checklists: string[] = [...(source.checklists ?? [])];
    if (cites.length + checklists.length === 0)
      throw new Error(
        `The source ${source.name} needs a checklist or a story layer to answer.`,
      );
    if (story === undefined && cites.length > 0)
      throw new Error(
        `The source ${source.name} cites a story layer, but the production selects no narrative layers.`,
      );
    const current: IAutoMovieEvidenceCitation[] =
      story === undefined
        ? []
        : cites.filter((citation): boolean => isCitable(story, citation));
    const disabled: boolean = current.length + checklists.length === 0;
    return {
      name: source.name,
      files: [...source.files],
      symbol: [source.symbol ?? ["type", "function"]].flat(),
      checklists,
      disabled,
      cites:
        story === undefined
          ? []
          : (disabled ? cites : current).map((citation) =>
              createLayerReference(story, citation, false),
            ),
    };
  });
}

/** Bind entity types to the subject records of a named route. */
function createSubjectClaims(story: IStory | undefined): IEvidenceClaim[] {
  if (story === undefined) return [];
  return story.layers
    .filter((layer: IStoryLayer): boolean => layer.abstract !== undefined)
    .flatMap((layer: IStoryLayer): IEvidenceClaim[] => {
      const citation: IAutoMovieEvidenceCitation = {
        layer: layer.name,
        except: layer.abstract,
        units: "file",
      };
      return isCitable(story, citation)
        ? [
            {
              name: `production entities cite ${layer.name} subjects`,
              type: "typescript",
              files: [...ENTITY_FILES],
              symbol: "type",
              reference: createLayerReference(story, citation, false),
            },
          ]
        : [];
    });
}
