import path from "node:path";

import type { AutoMovieEvidenceNarrativeScope } from "../../narrative/AutoMovieEvidenceNarrativeScope";
import type { AutoMovieEvidenceProductionStage } from "../../narrative/AutoMovieEvidenceProductionStage";
import type { IAutoMovieEvidenceNarrativeProps } from "../../narrative/IAutoMovieEvidenceNarrativeProps";
import type { IAutoMovieEvidenceProductionConstruction } from "../../narrative/IAutoMovieEvidenceProductionConstruction";
import type { IContractLocation } from "../IContractLocation";
import { createDirectoryReader } from "../selection/createDirectoryReader";
import { createFileSelection } from "../selection/createFileSelection";
import { visitSelectedFiles } from "../selection/visitSelectedFiles";
import { BODY_ROOT } from "./BODY_ROOT";
import type { IStory } from "./IStory";
import type { IStoryLayer } from "./IStoryLayer";
import type { IStoryRouteLayer } from "./IStoryRouteLayer";
import { STORY_ROUTES } from "./STORY_ROUTES";
import { assertStage } from "./assertStage";
import { indexStory } from "./indexStory";

/**
 * Resolve a named route with its stages and scope.
 *
 * @throws When the route or a stage is unknown, a stage names a layer the
 *   route does not author, or the pilot part is no folder or matches no files
 *   in a populated partitioned layer.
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
  const readDirectory = createDirectoryReader();
  return indexStory({
    ...contracts,
    readDirectory,
    detached: true,
    layers: route.map((entry: IStoryRouteLayer): IStoryLayer => {
      const { partitioned, ...layer }: IStoryRouteLayer =
        structuredClone(entry);
      const root: string = `${BODY_ROOT}/${layer.name}`;
      if (partitioned && part !== undefined) {
        const files: string[] = layer.files.map((file: string): string =>
          file.startsWith("!") ? file : `**/${part}/${file}`,
        );
        const layerRoot: string = path.join(contracts.location, root);
        const pilot = createFileSelection(files);
        let populated = false;
        let included = false;
        visitSelectedFiles(layerRoot, layer.files, (file) => {
          populated = true;
          included ||= pilot.matches(file);
        }, readDirectory);
        if (populated && !included)
          throw new Error(
            `First-part pilot folder "${part}" matches no files in ${root}.`,
          );
        return {
          ...layer,
          root,
          stage: stages[layer.name] ?? "disabled",
          ...(layer.outline === undefined
            ? {}
            : { outlineStage: construction.index }),
          files,
          hosts: layer.hosts.map(
            (file: string): string => `**/${part}/${file}`,
          ),
        };
      }
      return {
        ...layer,
        root,
        stage: stages[layer.name] ?? "disabled",
        ...(layer.outline === undefined
          ? {}
          : { outlineStage: construction.index }),
      };
    }),
  });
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
