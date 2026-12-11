import type { IAutoMovieEnvironmentItem } from "@automovie/interface";
import {
  AutoMovieEngineGeometry,
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentModule,
  IAutoMovieModel,
  IAutoMovieQuaternion,
  IAutoMovieStageSetPiece,
  IAutoMovieSurface,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { placeContactPointRigidContactFrames } from "../articulated-placement/placeContactPointRigidContactFrames";
import { STAIRS_STEPS } from "../building-access/STAIRS_STEPS";
import type { IPassageLeg } from "./IPassageLeg";
import type { PassageEndpoint } from "./PassageEndpoint";
import { admitPassageEndpoint } from "./admitPassageEndpoint";
import { buildingModel } from "./buildingModel";
import { passageLanding } from "./passageLanding";
import { passageLandingName } from "./passageLandingName";
import { passageSlabFaces } from "./passageSlabFaces";

/**
 * Span named landing frames with a bridge, ramp or flight of stairs.
 *
 * The landing locations give the route direction and run. Adjacent flights can
 * join a shared intermediate landing, and a bridge can connect distinct
 * buildings. A constant or planar support patch per slab or step uses the same
 * upper face as its visible geometry.
 *
 * A fitted opening requires a normal approach to its clear section.
 *
 * @param props Named endpoints and the connector's physical dimensions.
 * @returns A placed environment module supplying geometry, support and route.
 * @throws {Error} For missing anchors, incompatible landing heights, an oblique
 *   fitted opening or invalid flight dimensions.
 */
export function createPassage(
  props: AutoMovieArchetypeEnvironment.IPassageProps,
): IAutoMovieEnvironmentItem["use"] {
  const recipe: AutoMovieArchetypeEnvironment.IPassageProps =
    structuredClone(props);
  const fromEndpoint: PassageEndpoint = admitPassageEndpoint(recipe.from);
  const toEndpoint: PassageEndpoint = admitPassageEndpoint(recipe.to);
  const depth: number = recipe.thickness ?? 0.18;
  const color: string = recipe.color ?? "#aaa398";
  if (recipe.width <= 0 || depth <= 0)
    throw new Error("passage width and thickness must be positive metres");
  if (
    recipe.kind === "stairs" &&
    (recipe.steps < 2 || recipe.steps > STAIRS_STEPS)
  )
    throw new Error(
      `stair flight needs 2 to ${STAIRS_STEPS} steps; join taller flights at a named intermediate landing`,
    );
  if (
    recipe.kind === "ramp" &&
    recipe.maximumSlope !== undefined &&
    recipe.maximumSlope <= 0
  )
    throw new Error("ramp maximumSlope must be a positive rise/run ratio");
  if (recipe.clearHeight !== undefined && recipe.clearHeight <= 0)
    throw new Error("passage clearHeight must be positive metres");

  return (
    context: IAutoMovieEnvironmentModule.IContext,
  ): IAutoMovieEnvironmentModule.IResult => {
    const origin = passageLanding(
      context,
      fromEndpoint,
      recipe.width,
      recipe.clearHeight,
    );
    const destination = passageLanding(
      context,
      toEndpoint,
      recipe.width,
      recipe.clearHeight,
    );
    const warnings = [...new Set([...(origin.warnings ?? []), ...(destination.warnings ?? [])])];
    if (!origin.success || !destination.success)
      return {
        success: false,
        value: null,
        errors: [...new Set([...(origin.success ? [] : origin.errors), ...(destination.success ? [] : destination.errors)])],
        warnings,
      };
    const from: IAutoMovieTransform = origin.value;
    const to: IAutoMovieTransform = destination.value;
    const reversed: boolean =
      recipe.kind === "stairs" && from.translation.y > to.translation.y;
    const begin: IAutoMovieVector3 = (reversed ? to : from).translation;
    const end: IAutoMovieVector3 = (reversed ? from : to).translation;
    const difference: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      end,
      begin,
    );
    const run: number = Math.hypot(difference.x, difference.z);
    const rise: number = difference.y;
    const endpoints: string = `passage "${context.id}" between "${passageLandingName(fromEndpoint)}" and "${passageLandingName(toEndpoint)}"`;
    if (run <= 1e-9)
      throw new Error(`${endpoints} requires horizontally separated landings`);
    for (const [endpoint, landingFrame] of [
      [fromEndpoint, from],
      [toEndpoint, to],
    ] as const) {
      if (typeof endpoint === "string") continue;
      const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        landingFrame.rotation,
        AutoMovieEngineVector3.create(0, 0, 1),
      );
      const alignment: number = Math.abs(
        (difference.x * normal.x + difference.z * normal.z) /
          (run * Math.hypot(normal.x, normal.z)),
      );
      if (alignment < 1 - 1e-9)
        throw new Error(
          `passage "${context.id}" must approach opening "${endpoint.opening}" perpendicular to its clear section`,
        );
    }
    if (recipe.kind === "bridge" && Math.abs(rise) > 1e-9)
      throw new Error(
        `${endpoints} requires level landings; choose a ramp for unequal heights`,
      );
    if (
      recipe.kind === "ramp" &&
      recipe.maximumSlope !== undefined &&
      Math.abs(rise) / run > recipe.maximumSlope
    )
      throw new Error(
        `${endpoints} is steeper than its maximumSlope; lengthen the run or change a landing`,
      );
    if (recipe.kind === "stairs" && rise <= 1e-9)
      throw new Error(
        `${endpoints} requires different landing heights; choose a level passage for equal heights`,
      );

    const rotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(
        AutoMovieEngineVector3.create(0, 1, 0),
      )(
        Math.atan2(difference.x, difference.z) /
          AutoMovieEngineQuaternion.DEG2RAD,
      );
    const pose: IAutoMovieTransform = {
      ...AutoMovieEngineTransform.identity(),
      translation: begin,
      rotation,
    };
    const models: IAutoMovieModel[] = [];
    const set: IAutoMovieStageSetPiece[] = [];
    const surfaces: IAutoMovieSurface[] = [];
    const count: number = recipe.kind === "stairs" ? recipe.steps : 1;
    for (let index: number = 0; index < count; ++index) {
      const flat: boolean = recipe.kind === "stairs";
      const y: number = flat ? (rise * (index + 1)) / count : 0;
      const leg: IPassageLeg = {
        from: (run * index) / count,
        to: (run * (index + 1)) / count,
        fromHeight: y,
        toHeight: flat ? y : rise,
      };
      const id: string = `${context.id}/${flat ? `step${index + 1}` : "deck"}`;
      const top: IAutoMovieVector3[] = [
        AutoMovieEngineVector3.create(
          -recipe.width / 2,
          leg.fromHeight,
          leg.from,
        ),
        AutoMovieEngineVector3.create(-recipe.width / 2, leg.toHeight, leg.to),
        AutoMovieEngineVector3.create(recipe.width / 2, leg.toHeight, leg.to),
        AutoMovieEngineVector3.create(
          recipe.width / 2,
          leg.fromHeight,
          leg.from,
        ),
      ];
      models.push(
        buildingModel(
          id,
          flat ? "stair tread" : recipe.kind,
          {
            type: "mesh",
            mesh: AutoMovieEngineGeometry.buildPolyhedron(
              passageSlabFaces(top, depth, flat ? 0 : undefined),
            ),
          },
          color,
        ),
      );
      set.push({ node: id, model: id, position: pose.translation, rotation });
      const polygon: IAutoMovieVector3[] = top.map(
        (corner: IAutoMovieVector3): IAutoMovieVector3 =>
          placeContactPointRigidContactFrames(pose, corner),
      );
      surfaces.push({
        id,
        kind: leg.fromHeight === leg.toHeight ? "platform" : "ramp",
        polygon,
        anchor: polygon[0]!,
        ...(leg.fromHeight === leg.toHeight ? {} : { rampTo: polygon[1]! }),
      });
    }
    const value: IAutoMovieEnvironmentContribution = {
      anchors: { from, to },
      models,
      set,
      spaces: [
        {
          id: context.id,
          surfaces,
          walkable: surfaces.map(
            (surface: IAutoMovieSurface): string => surface.id,
          ),
        },
      ],
      routes: [
        {
          id: context.id,
          waypoints: [from.translation, to.translation].map(
            ({ x, z }): { x: number; z: number } => ({ x, z }),
          ),
          allowedFormationWidth: recipe.width,
        },
      ],
    };
    return { success: true, value, warnings };
  };
}
