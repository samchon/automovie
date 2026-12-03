import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkRegion } from "../../compose/internal/prepareHumanTrunkRegion";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import {
  prepareHumanHandAlignment,
} from "../../posture/internal/prepareHumanHandAlignment";

/*
 * Where a wearable sits once worn: its `wear` socket on the body region it goes
 * onto, the socket's `+Y` toward the body (into the region, against the
 * region's outward normal), and the thing turned so its front faces the way the
 * body faces (`AutoMovieArchetypeWearable.create`'s contacts: a hat's crown
 * inside on the head's crown, a pair of spectacles' bridge on the nose's bridge).
 */
export namespace HumanWorn {
  /*
   * A wearable's site on a posture, read once and tried at many turns.
   * Parameter body: The body.
   * Parameter prop: The wearable.
   * Parameter region: The region it goes onto.
   * Returns: For the posture whose region receives the wearable, `frame`, the
   * wearable's world frame at a turn about the region's normal, degrees; `point`,
   * a copy of the region's world point, metres.
   * When the wearable declares no `wear` socket.
   */
  export function prepareSite(
    body: IAutoMovieMotionHumanBody,
    prop: IAutoMovieMotionHumanProp,
    region: AutoMovieHumanoidRegion,
  ): (posture: IAutoMovieMotionHumanPosture) => IPrepareSiteResult {
    const wear: IAutoMovieAffordance = socketOf(prop);
    const align: ReturnType<typeof alignment> = alignment(wear);
    const place: ReturnType<typeof preparePlaced> = preparePlaced(wear);
    const trunk: ReturnType<typeof prepareHumanTrunkRegion> =
      prepareHumanTrunkRegion({ body, region });
    return (posture: IAutoMovieMotionHumanPosture): IPrepareSiteResult => {
      const at: IAutoMovieMotionHumanTrunk.IRegionResult = trunk(posture);
      const aligned: IAutoMovieQuaternion = align(at, posture.yaw);
      function frame(turn: number): IAutoMovieRigidTransform {
        return place(at, aligned, turn);
      }
      return { frame, point: (): IAutoMovieVector3 => ({ ...at.point }) };
    };
  }

  /*
   * A wearable's frame on a posture that changes from call to call, such as the
   * stroke that carries it onto the head.
   * Parameter body: The body.
   * Parameter prop: The wearable.
   * Parameter region: The region it goes onto.
   * Returns: For a posture, a turn in degrees and an optional pose workspace,
   * the wearable's world frame.
   * When the wearable declares no `wear` socket.
   */
  export function prepareMoving(
    body: IAutoMovieMotionHumanBody,
    prop: IAutoMovieMotionHumanProp,
    region: AutoMovieHumanoidRegion,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    turn: number,
  ) => IAutoMovieRigidTransform {
    const wear: IAutoMovieAffordance = socketOf(prop);
    const align: ReturnType<typeof alignment> = alignment(wear);
    const place: ReturnType<typeof preparePlaced> = preparePlaced(wear);
    const trunk: ReturnType<typeof prepareHumanTrunkRegion> =
      prepareHumanTrunkRegion({ body, region });
    return (
      posture: IAutoMovieMotionHumanPosture,
      turn: number,
    ): IAutoMovieRigidTransform => {
      const at: IAutoMovieMotionHumanTrunk.IRegionResult = trunk(posture);
      return place(at, align(at, posture.yaw), turn);
    };
  }
}

/*
 * The record of `IPrepareSiteResult`'s site.
 */
type IPrepareSiteResult = {
  frame: (turn: number) => IAutoMovieRigidTransform;
  point: () => IAutoMovieVector3;
};

/*
 * The wearable's `wear` socket, or the refusal naming the contacts it does
 * declare.
 */
function socketOf(prop: IAutoMovieMotionHumanProp): IAutoMovieAffordance {
  const affordances: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
  const wear: IAutoMovieAffordance | undefined = affordances.find(
    (a: IAutoMovieAffordance): boolean => a.id === "wear",
  );
  if (wear === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: prop.subject,
      feasible: {
        kind: "alternatives",
        values: affordances.map((a: IAutoMovieAffordance): string => a.id),
      },
      reason: `${prop.subject} declares no wear socket to put on by`,
      fix: "dress in a wearable that declares where it is worn, as AutoMovieArchetypeWearable.create does",
    });
  return wear;
}

/*
 * The rotation that lays the wear socket on a region: the socket's `+Y` onto
 * the region's inward normal, and the wearable's front onto the body's forward.
 * A socket whose `+Y` runs within about 26 degrees of the wearable's `Z` (|z| >
 * 0.9, cos 26 degrees) takes `+Y` as its front and the world's up as the
 * target, since its `Z` is then too near the normal to name a front.
 */
function alignment(
  wear: IAutoMovieAffordance,
): (
  at: IAutoMovieMotionHumanTrunk.IRegionResult,
  yaw: number,
) => IAutoMovieQuaternion {
  const into: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    wear.frame.rotation,
    {
      x: 0,
      y: 1,
      z: 0,
    },
  );
  const along: boolean = Math.abs(into.z) > 0.9;
  const align: ReturnType<typeof prepareHumanHandAlignment> =
    prepareHumanHandAlignment({
      normal: into,
      forward: along ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 },
    });
  return (
    at: IAutoMovieMotionHumanTrunk.IRegionResult,
    yaw: number,
  ): IAutoMovieQuaternion =>
    align({
      normal: AutoMovieEngineVector3.scale(at.normal, -1),
      forward: along
        ? { x: 0, y: 1, z: 0 }
        : prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw })({
            x: 0,
            y: 0,
            z: 1,
          }),
    });
}

/*
 * The wearable's frame at a turn about the region's normal, its socket on the
 * region's point.
 */
function preparePlaced(
  wear: IAutoMovieAffordance,
): (
  at: IAutoMovieMotionHumanTrunk.IRegionResult,
  aligned: IAutoMovieQuaternion,
  turn: number,
) => IAutoMovieRigidTransform {
  const socket: IAutoMovieVector3 = wear.frame.translation;
  return (
    at: IAutoMovieMotionHumanTrunk.IRegionResult,
    aligned: IAutoMovieQuaternion,
    turn: number,
  ): IAutoMovieRigidTransform => {
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle(at.normal)(turn),
        aligned,
      ),
    );
    return {
      position: AutoMovieEngineVector3.subtract(
        at.point,
        AutoMovieEngineQuaternion.rotateVector(rotation, socket),
      ),
      rotation,
    };
  };
}
