import type { AutoMovieEvidenceNarrativeScope } from "../../narrative/AutoMovieEvidenceNarrativeScope";
import type { AutoMovieEvidenceProductionStage } from "../../narrative/AutoMovieEvidenceProductionStage";
import type { IAutoMovieEvidenceNarrativeProps } from "../../narrative/IAutoMovieEvidenceNarrativeProps";
import type { IAutoMovieEvidenceProductionConstruction } from "../../narrative/IAutoMovieEvidenceProductionConstruction";
import type { IContractLocation } from "../IContractLocation";
import { BODY_ROOT } from "./BODY_ROOT";
import type { IStory } from "./IStory";
import type { IStoryLayer } from "./IStoryLayer";
import type { IStoryRouteLayer } from "./IStoryRouteLayer";
import { STORY_ROUTES } from "./STORY_ROUTES";
import { assertStage } from "./assertStage";

/**
 * Resolve a named route with its stages and scope.
 *
 * @throws When the route or a stage is unknown, a stage names a layer the
 *   route does not author, or the pilot part is no folder.
 */
export function createRouteStory(
  contracts: IContractLocation,
  narrative: IAutoMovieEvidenceNarrativeProps,
): IStory {
  if (!Object.hasOwn(STORY_ROUTES, narrative.mode))
    throw new Error("Unknown production route.");
  const route: readonly IStoryRouteLayer[] = STORY_ROUTES[narrative.mode];
  const construction: Partial<IAutoMovieEvidenceProductionConstruction> =
    narrative.construction ?? {};
  assertConstruction(route, construction);

  const part: string | undefined = readPart(
    narrative.scope ?? { mode: "complete-work" },
  );
  if (
    part !== undefined &&
    !route.some((entry: IStoryRouteLayer): boolean => entry.partitioned === true)
  )
    throw new Error(
      `Only partitioned production routes support a first-part pilot, not ${narrative.mode}.`,
    );
  const stages: Partial<Record<string, AutoMovieEvidenceProductionStage>> = {
    ...construction,
  };
  return {
    ...contracts,
    detached: true,
    layers: route.map((entry: IStoryRouteLayer): IStoryLayer => {
      const { partitioned, ...layer }: IStoryRouteLayer = structuredClone(entry);
      return {
        ...layer,
        root: `${BODY_ROOT}/${layer.name}`,
        stage: stages[layer.name] ?? "disabled",
        ...(layer.outline === undefined
          ? {}
          : { outlineStage: construction.index }),
        ...(partitioned && part !== undefined
          ? {
              files: layer.files.map((file: string): string =>
                file.startsWith("!") ? file : `**/${part}/${file}`,
              ),
              hosts: layer.hosts.map(
                (file: string): string => `**/${part}/${file}`,
              ),
            }
          : {}),
      };
    }),
  };
}

/** Refuse a stage the route has no use for. */
function assertConstruction(
  route: readonly IStoryRouteLayer[],
  construction: Partial<IAutoMovieEvidenceProductionConstruction>,
): void {
  for (const [name, stage] of Object.entries(construction)) {
    if (stage === undefined) continue;
    assertStage(name, stage);
    if (stage === "disabled") continue;
    if (name === "index") {
      if (!route.some((layer): boolean => layer.outline !== undefined))
        throw new Error("Only long productions author a settings outline.");
    } else if (!route.some((layer): boolean => layer.name === name))
      throw new Error(
        `Layers outside the production route must stay disabled: ${name}.`,
      );
  }
}

/** Read the folder a pilot selects, or nothing for the complete work. */
function readPart(scope: AutoMovieEvidenceNarrativeScope): string | undefined {
  if (scope.mode === "complete-work") return undefined;
  if (
    scope.mode !== "first-part-pilot" ||
    typeof scope.part !== "string" ||
    scope.part
      .split("/")
      .some(
        (name: string): boolean =>
          name === "" || name === "." || name === ".." || /[*?!\\]/u.test(name),
      )
  )
    throw new Error(
      "A first-part pilot requires one exact part folder, such as 001-opening.",
    );
  return scope.part;
}
