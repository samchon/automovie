import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ITrackEnd } from "../motion-measuring/ITrackEnd";
import { addWarnings } from "../staged-answers/addWarnings";
import type { IComparedRow } from "./IComparedRow";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { IMovedFrame } from "./IMovedFrame";
import type { StatementAsk } from "./StatementAsk";
import { compareFrames } from "./compareFrames";
import { moveFrameColumns } from "./moveFrameColumns";

/** Step of a turn in radians and of a place as a part of the size, over which a change is read. */
const STEP: number = 1e-4;

/** Radians below which a turn has no axis. */
const NO_TURN: number = 1e-12;

const DEGREE: number = 180 / Math.PI;

/**
 * The one row of a number that depends only on how some parts stand in a frame, such as an
 * area that is covered or a volume below a plane. Several parts add up.
 *
 * Such a number is a polynomial between two corners, so its change with the place and the
 * turn of a part is the difference over a small step to both sides. How these change with
 * each unknown is exact.
 *
 * @reference [J. Nocedal and S. J. Wright, Numerical Optimization (Springer, 2nd ed., 2006), Ch. 8.1](https://doi.org/10.1007/978-0-387-40065-5): central finite-difference derivative chained with exact analytical frame Jacobians.
 */
export function measureSeen(
  scene: IMeasuringScene,
  { base, parts, unit, asked, tolerance }: Extract<StatementAsk, { readonly type: "seen" }>,
): IAutoMovieStagingResult<readonly IComparedRow[]> {
  const from: IAutoMovieStagingResult<IMovedFrame> = moveFrameColumns(
    scene,
    base,
  );
  if (!from.success) return from;
  const change: Float64Array = new Float64Array(scene.width + 1);
  const sources: IAutoMovieStagingResult<IMovedFrame>[] = [from];
  let value: number = 0;
  let drifts: boolean = true;
  for (const { frame, size, read } of parts) {
    const to: IAutoMovieStagingResult<IMovedFrame> = moveFrameColumns(
      scene,
      frame,
    );
    if (!to.success) return to;
    sources.push(to);
    const seen = compareFrames(from.value, to.value, null);
    drifts &&= seen.drifts;
    value += read(standSeen(seen.value));
    seen.change.forEach((moves: Float64Array, axis: number): void => {
      const step: number = axis < 3 ? STEP * size : STEP * DEGREE;
      const [behind, ahead] = [-step, step].map((way: number): number =>
        read(
          standSeen(
            seen.value.map((one: number, own: number): number => (own === axis
              ? one + way
              : one)),
          ),
        ),
      );
      const slope: number = (ahead! - behind!) / (2 * step);
      if (slope !== 0)
        moves.forEach((one: number, column: number): void => { change[column] = change[column]! + slope * one; });
    });
  }
  return addWarnings(
    {
      success: true,
      value: [
        { part: null, pair: -1, value, unit, asked, tolerance, change, drifts },
      ],
    },
    sources,
  );
}

/** The origin and the three axes of a frame by its place in metres and its rotation vector in degrees. */
function standSeen(seen: Float64Array): Pick<ITrackEnd, "place" | "axes"> {
  const [x, y, z] = [3, 4, 5].map(
    (axis: number): number => seen[axis]! / DEGREE,
  );
  const angle: number = Math.sqrt(x! * x! + y! * y! + z! * z!);
  const share: number = angle < NO_TURN
    ? 0.5
    : AutoMovieGeometryMath.sin(angle / 2) / angle;
  const rotation: IAutoMovieQuaternion = {
    x: share * x!,
    y: share * y!,
    z: share * z!,
    w: AutoMovieGeometryMath.cos(angle / 2),
  };
  const axes: readonly number[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].flatMap(
    (axis) => {
      const turned = AutoMovieGeometryQuaternion.rotateVector(rotation, axis);
      return [turned.x, turned.y, turned.z];
    },
  );
  return { place: seen.slice(0, 3), axes: Float64Array.from(axes) };
}
