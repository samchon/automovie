import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineMath, AutoMovieEnginePhysics, AutoMovieEngineVector3, AutoMovieEngineRigidTransform } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, AutoMovieHumanSide, AutoMovieHumanoidBone, IAutoMovieMotionHumanPosture, IAutoMovieRigidTransform, IAutoMovieQuaternion, IAutoMovieVector3, IAutoMoviePhysicalShape, IAutoMovieResolvedBones } from "@automovie/interface";
import { prepareHumanFootSockets } from "../../foot-support/prepareHumanFootSockets";
import type { IWardrobeFootprint } from "../IWardrobeFootprint";

import type { IPlacedSegment } from "./IPlacedSegment";
import type { IPreparedShape } from "./IPreparedShape";
import { UP } from "../../reference-frames/UP";
import { prepareBounds } from "./prepareBounds";
import { preparePlaced } from "./preparePlaced";
import { prepareReadFootBones } from "./prepareReadFootBones";

/**
 * The frame the footwear's heel seat lies on where it fits a foot: at the
 * heel, its forward axis along the foot's own long axis and its across axis
 * square to it, centred across the foot. The heel and ball sockets give the
 * foot's plane and its heel, but the line through them runs off the foot's
 * own axis, and footwear laid along it lies turned on the foot, its breadth
 * across that line the foot's turned extent (m1's 141 mm against its 107.5
 * mm own-axis breadth). The foot's own axis is the one square to its
 * narrowest horizontal strip, as the body's measure takes the foot's
 * breadth (`IAutoMovieBodyMeasure.footBreadth`): the narrowest strip of a
 * convex set lies flush with an edge of its plan hull, so each hull edge's
 * normal is a candidate, read from the colliders' exact turned bounds. All
 * of it rides the foot bone, so footwear worn on the foot bone keeps it
 * whatever the toes do.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter place: The shared prepared foot and toe collider placement.
 * Parameter requested: The foot, toes and bones carrying their sockets.
 * Returns: The frame.
 */
export function prepareFootwearHeelFrame(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
  place: ReturnType<typeof preparePlaced>,
  requested: readonly AutoMovieHumanoidBone[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const foot: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftFoot
      : AutoMovieEngineBoneIndex.rightFoot;
  const read: ReturnType<typeof prepareReadFootBones> =
    prepareReadFootBones(body, requested);
  const sockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, side);
  const spin: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  const cores: Map<IAutoMoviePhysicalShape, readonly IAutoMovieVector3[]> =
    new Map();
  // Each collider's core in its segment frame stays fixed as the foot moves.
  function core(shape: IAutoMoviePhysicalShape): readonly IAutoMovieVector3[] {
    const known: readonly IAutoMovieVector3[] | undefined = cores.get(shape);
    if (known !== undefined) return known;
    const points: readonly IAutoMovieVector3[] =
      AutoMovieEnginePhysics.physicalShapeCore(shape).map(
        (local: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            shape.transform.position,
            AutoMovieEngineQuaternion.rotateVector(
              shape.transform.rotation,
              local,
            ),
          ),
      );
    cores.set(shape, points);
    return points;
  }
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const bones: IAutoMovieResolvedBones = read(posture);
    const [rear, ball]: ReturnType<typeof sockets> = sockets(bones);
    const ankle: IAutoMovieVector3 = bones[foot]!.worldPosition;
    const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(ball!.point, rear!.point),
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.subtract(ankle, rear!.point),
        forward,
      ),
    );
    const up: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      forward,
      across,
    );
    const socketed: IAutoMovieRigidTransform = {
      position: rear!.point,
      rotation: AutoMovieEngineMath.quaternionFromBasis(across, up, forward),
    };
    const parts: readonly IPlacedSegment[] = place(bones, socketed);
    const bound: ReturnType<typeof prepareBounds> = prepareBounds(parts);
    const hull: IAutoMovieVector3[] = hullOf(
      parts.flatMap((part: IPlacedSegment): IAutoMovieVector3[] =>
        part.shapes.flatMap(
          ({ shape }: IPreparedShape): IAutoMovieVector3[] =>
            core(shape).map((local: IAutoMovieVector3): IAutoMovieVector3 =>
              AutoMovieEngineVector3.add(
                part.pose.position,
                AutoMovieEngineQuaternion.rotateVector(
                  part.pose.rotation,
                  local,
                ),
              ),
            ),
        ),
      ),
    );
    // The narrowest strip's turn about the foot's up axis, folded so the
    // forward axis keeps pointing toward the toes.
    let best: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    let least: IWardrobeFootprint = bound(best);
    for (const [index, point] of hull.entries()) {
      const next: IAutoMovieVector3 = hull[(index + 1) % hull.length]!;
      const along: number = next.x - point.x;
      const sideways: number = next.z - point.z;
      if (along === 0 && sideways === 0) continue;
      const degrees: number = (Math.atan2(-along, sideways) * 180) / Math.PI;
      const folded: number = degrees - 180 * Math.round(degrees / 180);
      const turn: IAutoMovieQuaternion = spin(folded);
      const box: IWardrobeFootprint = bound(turn);
      if (box.max.x - box.min.x < least.max.x - least.min.x) {
        least = box;
        best = turn;
      }
    }
    // Points read in the turned frame are `best` applied to the socketed
    // frame's; the fitted frame is that turn's inverse, moved across to the
    // strip's middle.
    const inverse: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.inverse(best);
    return AutoMovieEngineRigidTransform.prepareCompose(socketed)({
      position: AutoMovieEngineQuaternion.rotateVector(inverse, {
        x: (least.min.x + least.max.x) / 2,
        y: 0,
        z: 0,
      }),
      rotation: inverse,
    });
  };
}
