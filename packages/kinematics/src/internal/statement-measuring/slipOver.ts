import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { directSlip } from "../motion-measuring/directSlip";
import { touchSurface } from "../motion-measuring/touchSurface";
import type { IComparison } from "./IComparison";
import type { IMovedFrame } from "./IMovedFrame";
import type { ISurfacesAsk } from "./ISurfacesAsk";
import { compareFrames } from "./compareFrames";
import { offsetMoved } from "./offsetMoved";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UPWARD: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const RADIAN: number = Math.PI / 180;

/**
 * How far a round surface has slipped over a flat one, along `x` and `z` of their relation,
 * with its change.
 *
 * The slip is known where the round side stands as the reference says. From there it goes on
 * by what the frame has gone, `c`, and by what its turn `r` carries the touching point at the
 * arm `d`: `c + r x d`. For a surface of one radius that rolls about one axis this holds for
 * any turn below half a turn, and for any other surface to the first order. So a reference
 * near the pose that is asked is exact. Without one the pose itself is it, and only the
 * change says something.
 */
export function slipOver(flat: IMovedFrame, round: IMovedFrame, { plane, over, reference }: ISurfacesAsk.IRolls): IComparison {
  const { inverse, rotateVector } = AutoMovieGeometryQuaternion;
  const at: IAutoMovieRigidTransform = reference?.at ?? relate(flat.at, round.at);
  const { value, change, drifts }: IComparison = compareFrames(flat, offsetMoved(round, ORIGIN, inverse(at.rotation)), null);
  const normal: IAutoMovieVector3 = rotateVector(inverse(at.rotation), UPWARD);
  const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(rotateVector(at.rotation, touchSurface(over, normal)), UPWARD, -over.radius);
  const rolls: IAutoMovieVector3 | null = over.rolls && rotateVector(at.rotation, over.rolls);
  const slip = (of: (row: number) => number, from: IAutoMovieVector3): readonly [x: number, z: number] =>
    directSlip(
      [of(0) - from.x + RADIAN * (of(4) * arm.z - of(5) * arm.y), of(2) - from.z + RADIAN * (of(3) * arm.y - of(4) * arm.x)],
      rolls,
      plane === "b",
    );

  const [x, z] = slip((row: number): number => value[row]!, at.position);
  const [sx, sz]: readonly [number, number] = reference?.slip ?? [0, 0];
  const columns: readonly (readonly [number, number])[] = Array.from(change[0]!, (_: number, column: number) => slip((row: number): number => change[row]![column]!, ORIGIN));
  return {
    value: Float64Array.of(x + sx, z + sz),
    change: [Float64Array.from(columns, ([one]) => one), Float64Array.from(columns, ([, one]) => one)],
    drifts,
  };
}

/** See one place from another one. */
function relate(outer: IAutoMovieRigidTransform, inner: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
  const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(outer.rotation);
  return {
    position: AutoMovieGeometryQuaternion.rotateVector(back, AutoMovieGeometryVector3.subtract(inner.position, outer.position)),
    rotation: AutoMovieGeometryQuaternion.multiply(back, inner.rotation),
  };
}
