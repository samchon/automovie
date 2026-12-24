import {
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieVector3,
  IAutoMovieMotionMovementLeggedPose as Pose,
} from "@automovie/interface";

// Geometry's floorContact (model-runtime/floorContact.ts) stores the first
// contact point on the pelvis. Solve its vertical circular motion about the
// planted shoulders, retaining the descending crossing in the first quadrant.
export function prepareLeggedPivot(
  entity: IAutoMovieEntity,
  rest: IAutoMovieEntity.IPosed,
  source: Pick<Pose, "keys" | "table">,
  trunk: IAutoMovieVector3,
) {
  const { keys, table } = source;
  const seat: boolean = keys.some((key) => key.posture === "sit");
  const rear: boolean = keys.some((key) => key.posture === "rear");
  const buck: boolean = keys.some((key) => key.posture === "buck");
  const raised = keys.some(
    (key) => key.posture === "stand" && (key.pitch ?? 0) > 0,
  );
  if (Number(seat) + Number(rear) + Number(buck) > 1) return null;
  const pair = rear ? "hind" : "fore";
  const flying = new Set<string>();
  let pivot: IAutoMovieVector3 = trunk;
  let angle: number = 0;
  if (seat || rear || buck || raised) {
    const hinges: IAutoMovieVector3[] = [];
    for (const limb of table.limbs) {
      if (limb.pair !== pair) {
        if (rear || buck) flying.add(limb.effector);
        continue;
      }
      const leg = entity.effectors.find((foot) => foot.id === limb.effector);
      if (!leg?.chain.length) return null;
      // The scapula stays with the trunk. The humerus is the first free bar.
      const id: string = leg.chain[leg.chain.length === 5 ? 1 : 0]!;
      hinges.push(rest.links[id]!.position);
    }
    if (!hinges.length || ((rear || buck) && !flying.size)) return null;
    pivot = V.scale(hinges.reduce((a, b) => V.add(a, b)), 1 / hinges.length);
    if (seat) {
      const pelvis = entity.effectors.find((foot) => foot.kind === "pelvis");
      if (!pelvis) return null;
      const arm = V.subtract(rest.effectors[pelvis.id]!.position, pivot);
      const radius: number = Math.hypot(arm.y, arm.z);
      if (!(arm.z < 0 && radius >= pivot.y && pivot.y > 0)) return null;
      angle =
        (Math.atan2(arm.y, -arm.z) +
        Math.asin(pivot.y / radius)) * R.RAD2DEG;
      if (!(angle > 0 && angle <= 90)) return null;
    }
  }
  return { pivot, flying, angle };
}
