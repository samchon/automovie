import type {
  IAutoMovieArchetypeError,
  IAutoMovieBuiltEnvironment,
  IAutoMovieCompiledEnvironment,
  IAutoMovieConstraintError,
  IAutoMovieConstraintValidation,
  IAutoMovieEnvironmentSupportReport,
  IAutoMovieError,
  IAutoMovieModel,
  IAutoMoviePropSpec,
  IAutoMovieResult,
  IAutoMovieSetPieceSupport,
  IAutoMovieSpace,
  IAutoMovieStageSetPiece,
  IAutoMovieSubjectContribution,
  IAutoMovieWallMount,
} from "@automovie/interface";

import { AutoMovieCoreProp } from "../../film/composition/AutoMovieCoreProp";
import { AutoMovieCoreProductionValidation } from "../../validation/AutoMovieCoreProductionValidation";
import { environmentOpeningClearance } from "../built-opening-clearance/environmentOpeningClearance";
import { environmentSupportReport } from "../built-support/environmentSupportReport";
import { mergeSpaces } from "../built-topology/mergeSpaces";
import { createModelError } from "../model-compiler/createModelError";
import { mergeContributions } from "../subject-contributions/mergeContributions";
import type { IEnvironmentPlacement } from "./IEnvironmentPlacement";
import type { IEnvironmentPublication } from "./IEnvironmentPublication";
import { stageEnvironmentPlacements } from "./stageEnvironmentPlacements";

/**
 * Join the entries' records, check what only the whole place can show, and
 * report how every piece is borne and what meets a door's leaf.
 *
 * The checks and reports are those of `createEnvironment` at `aae68a6b2c`.
 */
export function publishEnvironment(
  publication: IEnvironmentPublication,
): IAutoMovieResult<IAutoMovieCompiledEnvironment, IAutoMovieError, null> {
  const { id, anchors, forms } = publication;
  const ground: Set<string> = new Set();
  const shared: Map<IAutoMovieModel, string> = new Map();
  const contributions: IAutoMovieSubjectContribution[] = [];
  const mounts: IAutoMovieWallMount[] = [];
  const buildings: IAutoMovieEnvironmentSupportReport.IBuilding[] = [];
  const tracks: Record<string, IAutoMovieCompiledEnvironment.ITrack> = {};
  for (const [entry, form] of forms) {
    const placements: readonly IEnvironmentPlacement[] = form.placements ?? [];
    for (const { node, ground: bears } of placements)
      if (bears === true) ground.add(node);
    const staged: ReturnType<typeof stageEnvironmentPlacements> =
      stageEnvironmentPlacements(placements, shared);
    contributions.push({
      ...form,
      models: [...(form.models ?? []), ...staged.models],
      set: [...(form.set ?? []), ...staged.set],
      props: [...(form.props ?? []), ...staged.props],
    });
    mounts.push(...(form.mounts ?? []));
    if (form.track !== undefined) tracks[entry] = form.track;
    for (const environment of form.builtEnvironments ?? [])
      buildings.push({
        environment,
        groundY: anchors.get(entry)!.translation.y,
      });
  }
  const merged: IAutoMovieSubjectContribution =
    mergeContributions(contributions);
  const models: IAutoMovieModel[] = [...(merged.models ?? [])];
  const set: IAutoMovieStageSetPiece[] = [...(merged.set ?? [])];
  const props: IAutoMoviePropSpec[] = [...(merged.props ?? [])];
  const builtEnvironments: readonly IAutoMovieBuiltEnvironment[] =
    merged.builtEnvironments ?? [];
  const spaces: readonly IAutoMovieSpace[] = merged.spaces ?? [];
  const errors: IAutoMovieError[] = refuseRepeatedIds(id, [
    ["runtime.models", models.map((model): string => model.id)],
    ["stage.set", set.map((piece): string => piece.node)],
    ["builtEnvironments", builtEnvironments.map((built): string => built.id)],
    ["stage.space", spaces.map((space): string => space.id)],
    ...WORLD.map((key): [string, string[]] => [
      `runtime.world.${key}`,
      (merged[key] ?? []).map((record): string => record.id),
    ]),
  ]);
  if (errors.length !== 0) return { success: false, value: null, errors };

  const warnings: IAutoMovieError[] = [];
  const admit = (
    report: IAutoMovieConstraintValidation,
  ): void => {
    warnings.push(...(report.warnings ?? []));
    if (!report.success) errors.push(...report.errors);
  };
  if (props.length !== 0)
    admit(
      AutoMovieCoreProp.validatePropPlacements({
        set,
        props,
        builtEnvironments,
      }),
    );
  const space: IAutoMovieSpace | undefined =
    spaces.length === 0 ? undefined : mergeSpaces(id, spaces);
  if (space !== undefined)
    admit(AutoMovieCoreProductionValidation.validateSpace({ space }));
  if (errors.length !== 0)
    return { success: false, value: null, errors, warnings };

  const support: IAutoMovieResult<
    IAutoMovieSetPieceSupport[] | null,
    IAutoMovieConstraintError,
    IAutoMovieSetPieceSupport[] | null
  > = environmentSupportReport({
    set: set.filter(({ node }): boolean => !ground.has(node)),
    models,
    props,
    ...(space === undefined ? {} : { space }),
    mounts,
    buildings,
  });
  warnings.push(...(support.warnings ?? []));
  if (!support.success)
    return { success: false, value: null, errors: support.errors, warnings };
  const judged: ReadonlyMap<string, IAutoMovieSetPieceSupport> = new Map(
    support.value!.map((verdict) => [verdict.node, verdict]),
  );
  return {
    success: true,
    value: {
      stage: { set, ...(space === undefined ? {} : { space }) },
      runtime: {
        models,
        props,
        world: {
          id,
          units: "meter",
          surfaces: [...(merged.surfaces ?? [])],
          landmarks: [...(merged.landmarks ?? [])],
          routes: [...(merged.routes ?? [])],
          effectRecipes: [...(merged.effectRecipes ?? [])],
          effectZones: [...(merged.effectZones ?? [])],
          instanceSets: [...(merged.instanceSets ?? [])],
        },
      },
      anchors: Object.fromEntries(anchors),
      builtEnvironments,
      support: set.map(
        ({ node }): IAutoMovieSetPieceSupport =>
          judged.get(node) ?? { node, status: "resting", gap: 0, support: node },
      ),
      clearance: environmentOpeningClearance({
        set,
        models,
        buildings: builtEnvironments,
      }),
      tracks,
    },
    warnings,
  };
}

/** One finding for each published name that two records have. */
function refuseRepeatedIds(
  environment: string,
  lists: readonly (readonly [string, readonly string[]])[],
): IAutoMovieArchetypeError[] {
  const errors: IAutoMovieArchetypeError[] = [];
  for (const [path, ids] of lists) {
    const seen: Set<string> = new Set();
    for (const id of ids) {
      if (seen.has(id))
        errors.push(
          createModelError({
            kind: "parameter",
            archetype: environment,
            axis: path,
            value: id,
            reason: `two records of ${path} are named "${id}"`,
            fix: "rename one of the entries or members that make this name",
          }),
        );
      seen.add(id);
    }
  }
  return errors;
}

/** The records of the world, which shots read by id. */
const WORLD = [
  "surfaces",
  "landmarks",
  "routes",
  "effectRecipes",
  "effectZones",
  "instanceSets",
] as const;
