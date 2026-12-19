import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { ANGULAR } from "../../model-compiler/shapes/ANGULAR";
import { inverse } from "../../rigid-transforms/rigidTransform/inverse";
import { compose } from "../../rigid-transforms/transform/compose";
import { of } from "../../rigid-transforms/transform/of";
import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { ILiftPlan } from "./ILiftPlan";

/**
 * Measure the height of a stop from the anchor that it names.
 *
 * Ports the check of `liftStopHeights` of automovie `aae68a6b2c`
 * (`lift-construction/liftStopHeights.ts`), which took a sill on the shaft's axis
 * with the lift's own facing.
 *
 * @param axis Where the lift names the anchor.
 * @param plan The lift.
 * @param origin The lift's frame in the world.
 * @param anchor The anchor's frame in the world.
 * @param report Takes the finding on one that lies elsewhere.
 * @returns The height in the lift, or `undefined` after a finding.
 */
export function measureLiftStop(
  axis: string,
  { content, middle }: ILiftPlan,
  origin: IAutoMovieTransform,
  anchor: IAutoMovieTransform,
  report: (finding: IEnvironmentFinding) => void,
): number | undefined {
  const back: IAutoMovieRigidTransform = inverse({
    position: origin.translation,
    rotation: origin.rotation,
  });
  const { translation, rotation } = compose(
    of(back.position, back.rotation),
    anchor,
  );
  const { x, y, z } = translation;
  const doorway: boolean = Math.abs(z - middle) <= ENVIRONMENT_TOUCH;
  const along: number = [0, content.gap, middle]
    .map((place): number => z - place)
    .reduce((best, off): number => (Math.abs(off) < Math.abs(best) ? off : best));
  const off: number = Math.hypot(x, along);
  // The turn from the lift's own facing, or from its opposite at a doorway.
  const lean: number = Math.hypot(rotation.x, rotation.z);
  const turn: number = Math.hypot(lean, rotation.y);
  // A unit quaternion's vector part is the sine of half its turn.
  const error: number =
    2 *
    Math.asin(
      Math.min(1, doorway ? Math.min(turn, Math.hypot(lean, rotation.w)) : turn),
    );
  if (off > ENVIRONMENT_TOUCH)
    report({
      kind: "site",
      axis,
      value: { x, z: along },
      reason: `the anchor lies ${off} m from the lift's sill, landing edge and front wall, ${x} m along +X and ${along} m along +Z`,
      fix: "move the lift or the anchor by that distance",
    });
  if (error > ANGULAR)
    report({
      kind: "site",
      axis,
      value: rotation,
      reason: `the anchor is turned by ${error * RAD2DEG} degrees from the lift`,
      fix: "stand both upright with +Z out of the car",
    });
  return off > ENVIRONMENT_TOUCH || error > ANGULAR ? undefined : y;
}
