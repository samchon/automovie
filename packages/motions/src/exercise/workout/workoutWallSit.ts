import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanWorkout,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { mapHumanActionPlan } from "../../internal/action-preparation/mapHumanActionPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../posture/internal/HUMAN_MATERIAL_CONTACT_NORMAL";
import type { IHumanMaterialContactFace } from "../../posture/internal/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../../posture/internal/IHumanMaterialContactSite";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import {
  prepareHumanMaterialContact,
} from "../../posture/internal/prepareHumanMaterialContact";
import { prepareHumanMaterialContactPosture } from "../../posture/internal/prepareHumanMaterialContactPosture";
import { prepareHumanMaterialContactWorld } from "../../posture/internal/prepareHumanMaterialContactWorld";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareReadHumanFoot } from "../../posture/internal/prepareReadHumanFoot";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { WorkoutWallSitData } from "./internal/WorkoutWallSitData";

/*
 * Fit the held wall sit to its named fixed face and verify the floor friction
 * needed to balance the resulting frictionless-wall reaction. Preserve the
 * lower-body goals through entry, hold and release.
 */
export function workoutWallSit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWorkout.IParams>,
  plan: IAutoMovieMotionHumanActionPlan,
  ready: number,
  release: number,
): IAutoMovieMotionHumanActionPlan {
  const on: IAutoMovieMotionHumanWorkout.IParams["on"] = context.params.on;
  if (context.params.kind !== "wallSit" || on === undefined) return plan;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(on.prop);
  const site: IHumanMaterialContactSite | undefined =
    prepareHumanMaterialContact(reader, on.affordance)(context.offset);
  const source: IAutoMovieMotionHumanPosture = plan.posture(ready);
  const face: IHumanMaterialContactFace | undefined = site?.at(context.offset);
  if (
    site === undefined ||
    face === undefined ||
    reader.prop.motion !== undefined ||
    reader.prop.hasArticulations === true ||
    reader.prop.mounted !== undefined
  )
    throw refusal(on.affordance, "a wall sit needs a fixed wall face");
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    face.frame.rotation,
    HUMAN_MATERIAL_CONTACT_NORMAL,
  );
  if (
    Math.abs(normal.y) > 1e-6 ||
    AutoMovieEngineVector3.dot(normal, humanFrameForward(source.yaw)) < 0.99
  )
    throw refusal(
      on.affordance,
      "the wall must be upright and face the sitter's back",
    );
  const measure: ReturnType<typeof prepareHumanMaterialContactPosture> =
    prepareHumanMaterialContactPosture(
      context.body,
      site,
      WorkoutWallSitData.TORSO,
    );
  const approach: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
    measure(source, face.frame);
  if (approach === undefined)
    throw refusal(on.affordance, "the sitter's back misses the wall");
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    normal,
    -approach.clearance,
  );
  const fit: ReturnType<typeof prepareFit> = prepareFit(delta);
  const held: IAutoMovieMotionHumanPosture = fit(source, 1);
  const readBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const original: IAutoMovieResolvedBones = readBones(resolve(source).pose);
  const shown: IAutoMovieResolvedBones = readBones(resolve(held).pose);
  for (const index of [
    AutoMovieEngineBoneIndex.leftFoot,
    AutoMovieEngineBoneIndex.rightFoot,
  ]) {
    const a: IAutoMovieResolvedBone = original[index]!;
    const b: IAutoMovieResolvedBone = shown[index]!;
    if (
      AutoMovieEngineVector3.distance(a.worldPosition, b.worldPosition) >
      HUMAN_FOOT_BEARING
    )
      throw refusal(
        on.affordance,
        "the sitter cannot reach the wall with both feet planted",
      );
  }
  const bearing: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
    measure(held, face.frame);
  if (bearing === undefined || Math.abs(bearing.clearance) > 1e-5)
    throw refusal(on.affordance, "the held back misses the wall");
  const center: IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      context.body.massModel,
    )(shown);
  const floor: IAutoMovieVector3[] = prepareReadHumanFoot(context.body)(
    shown,
  ).base(["left", "right"]);
  const foot: readonly [number, number] | undefined = pressureRange(
    floor,
    center,
    normal,
  );
  const lever: number = foot === undefined ? Infinity : Math.max(0, foot[0]);
  const touch: IAutoMovieVector3 = prepareHumanMaterialContactWorld(face)(
    bearing.point,
  );
  const floorHeight: number = Math.min(
    ...floor.map((point: IAutoMovieVector3): number => point.y),
  );
  const friction: number = context.params.floorFriction ?? 0.6;
  const ratio: number = workoutWallSit.reaction(
    lever,
    0,
    touch.y - floorHeight,
  );
  if (friction < 0 || foot === undefined || lever > foot[1] || ratio > friction)
    throw refusal(
      on.affordance,
      "the wall sit exceeds available floor friction or support",
    );

  const duration: number = plan.end;

  // The share of the offset carried at a second: in over the ready, out over
  // the release to the end.
  const tail: number = duration - release;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const envelope: (t: number) => number = (t: number): number =>
    share(ready > 0 ? t / ready : 1) *
    (release >= duration ? 1 : 1 - share((t - release) / tail));
  const contact: IAutoMovieMotionHumanContactWindow = {
    part: "back",
    kind: "bear",
    region: bearing.bone === "hips" ? "lowerBack" : "upperBack",
    start: ready / duration,
    end: release / duration,
    support: site.support,
    material: bearing,
    load: 0,
  };
  function wrap(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation) =>
      fit(read(t, projection, evaluation), envelope(t));
  }
  return mapHumanActionPlan(plan, (source) => ({
    ...source,
    contacts: [...source.contacts, contact],
    posture: wrap(source.posture.bind(source)),
    preparePosture: (channels) => {
      const read: IAutoMovieMotionHumanActionPlan.Read =
        source.preparePosture?.(channels) ?? source.posture.bind(source);
      return channels.includes("root") ? wrap(read) : read;
    },
  }));
}

/*
 * Moment balance for a frictionless wall (Biscarini et al. 2020, Fig. 1 and
 * Eqs. 12–16, doi:10.3390/app10093019).
 */
export namespace workoutWallSit {
  /*
   * Wall normal divided by body weight. The floor normal equals body weight and
   * the floor's tangential share has the opposite sign. Distances use the
   * horizontal wall-normal axis and metres.
   */
  export function reaction(
    pressure: number,
    center: number,
    height: number,
  ): number {
    return height > 0 ? (pressure - center) / height : Infinity;
  }
}

/*
 * Slice the convex floor support through the centre of mass, parallel to the
 * wall normal. Use the actual sole outlines to bound the pressure's sagittal
 * lever when a lateral offset places it near a footprint edge.
 */
function pressureRange(
  floor: readonly IAutoMovieVector3[],
  center: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): readonly [number, number] | undefined {
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    HUMAN_MATERIAL_CONTACT_NORMAL,
    normal,
  );
  const ring: IAutoMovieVector3[] = AutoMovieEngineMath.prepareConvexHull2D()([
    ...floor,
  ]);
  const projected: IAutoMovieVector3[] = ring.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => {
      const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        point,
        center,
      );
      return {
        x: AutoMovieEngineVector3.dot(delta, normal),
        y: 0,
        z: AutoMovieEngineVector3.dot(delta, along),
      };
    },
  );
  const bounds: number[] = [];
  for (let i: number = 0; i < projected.length; ++i) {
    const a: IAutoMovieVector3 = projected[i]!;
    const b: IAutoMovieVector3 = projected[(i + 1) % projected.length]!;
    if (a.z === 0) bounds.push(a.x);
    if ((a.z < 0 && b.z > 0) || (a.z > 0 && b.z < 0))
      bounds.push(a.x + (b.x - a.x) * (-a.z / (b.z - a.z)));
  }
  return bounds.length === 0
    ? undefined
    : [Math.min(...bounds), Math.max(...bounds)];
}

/*
 * Prepare the posture carried toward the wall.
 * Parameter delta: The root's offset that puts the back on the wall, metres.
 * Returns: The reader of the posture with its root carried by a share of the
 * offset.
 */
function prepareFit(
  delta: IAutoMovieVector3,
): (
  posture: IAutoMovieMotionHumanPosture,
  blend: number,
) => IAutoMovieMotionHumanPosture {
  return (
    posture: IAutoMovieMotionHumanPosture,
    blend: number,
  ): IAutoMovieMotionHumanPosture => ({
    ...posture,
    root: AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineVector3.scale(delta, blend),
    ),
  });
}

/*
 * Report a fixed-face fit or support failure at the named wall.
 */
function refusal(face: string, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "on",
    value: face,
    reason,
    fix: "stage a reachable upright wall and a floor that can bear the stance",
  });
}
