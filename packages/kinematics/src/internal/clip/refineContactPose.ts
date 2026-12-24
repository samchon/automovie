import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Close the miss a stopped ankle or wrist leaves at the touching point.
 *
 * The limb is fitted to the frame that puts the point on its place. When the
 * joints cannot give that frame its rotation, the point lands beside it, so the
 * next fit is aimed off by the miss. It ends within the tolerance, or when a
 * pass gains nothing, and the nearest pass stands.
 *
 * @param goal The foot's or hand's wanted world frame.
 * @param anchor The touching point's wanted world place.
 * @param point Reads the touching point in the world.
 * @param fit Fits the limb to a frame.
 * @returns The nearest pose and its bones.
 */
export function refineContactPose(
  goal: IAutoMovieRigidTransform,
  anchor: IAutoMovieVector3,
  point: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3,
  fit: (goal: IAutoMovieRigidTransform) => IContactFitted,
): IContactFitted {
  let nearest: IContactFitted = fit(goal);
  let position: IAutoMovieVector3 = goal.position;
  let residual: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    anchor,
    point(nearest.bones),
  );
  let residualLen: number = AutoMovieGeometryVector3.length(residual);
  for (
    let pass: number = 1;
    pass < PASSES && residualLen > TOLERANCE;
    ++pass
  ) {
    position = AutoMovieGeometryVector3.add(position, residual);
    const next: IContactFitted = fit({ position, rotation: goal.rotation });
    const left: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      anchor,
      point(next.bones),
    );
    const leftLen: number = AutoMovieGeometryVector3.length(left);
    if (leftLen >= residualLen) break;
    nearest = next;
    residual = left;
    residualLen = leftLen;
  }
  return nearest;
}

/** Fits a contact may take before its nearest one stands. */
const PASSES: number = 16;

/** Twenty micrometres, below what a contact budget names. */
const TOLERANCE: number = 2e-5;

/** A fitted pose and its bones. */
interface IContactFitted {
  pose: IAutoMoviePose;
  bones: IAutoMovieResolvedBones;
}
