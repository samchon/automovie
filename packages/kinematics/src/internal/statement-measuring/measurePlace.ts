import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import { addWarnings } from "../staged-answers/addWarnings";
import type { IAskedRange } from "./IAskedRange";
import type { IComparedRow } from "./IComparedRow";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { IMovedFrame } from "./IMovedFrame";
import type { StatementAsk } from "./StatementAsk";
import { compareFrames } from "./compareFrames";
import { moveFrameColumns } from "./moveFrameColumns";
import { offsetMoved } from "./offsetMoved";

const NOTHING: IAskedRange = { least: 0, most: 0, leastRate: 0, mostRate: 0 };

/**
 * How far a frame is from a place and an attitude that are stated in another frame.
 *
 * The turn is the one that is left from the stated attitude, in the axes of the other
 * frame, so it is 0 where the frame has it.
 */
export function measurePlace(
  scene: IMeasuringScene,
  { frame, in: around, at, velocity, shift, turn, tolerance }: Extract<StatementAsk, { readonly type: "place" }>,
): IAutoMovieStagingResult<readonly IComparedRow[]> {
  const moved: IAutoMovieStagingResult<IMovedFrame> = moveFrameColumns(
    scene,
    frame,
  );
  if (!moved.success) return moved;
  const outer: IAutoMovieStagingResult<IMovedFrame> = moveFrameColumns(
    scene,
    around,
  );
  if (!outer.success) return outer;
  const left: IMovedFrame = offsetMoved(
    moved.value,
    { x: 0, y: 0, z: 0 },
    AutoMovieGeometryQuaternion.inverse(at.rotation),
  );
  const { value, change, drifts, active } = compareFrames(outer.value, left, [
    NOTHING,
    NOTHING,
    NOTHING,
  ]);
  const place: readonly number[] = [
    at.position.x,
    at.position.y,
    at.position.z,
    0,
    0,
    0,
  ];
  const rates: readonly number[] = velocity === null
    ? [0, 0, 0, 0, 0, 0]
    : [
        velocity.linear.x,
        velocity.linear.y,
        velocity.linear.z,
        velocity.angular.x,
        velocity.angular.y,
        velocity.angular.z,
      ];
  return addWarnings(
    {
      success: true,
      value: AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.flatMap(
        (part, axis: number): readonly IComparedRow[] =>
          (axis < 3 ? shift : turn)
            ? [
                {
                  part,
                  pair: -1,
                  value: value[axis]!,
                  unit: axis < 3 ? "m" : "deg",
                  change: change[axis]!,
                  ...(active === undefined ? {} : { active }),
                  drifts,
                  asked: {
                    least: place[axis]!,
                    most: place[axis]!,
                    leastRate: rates[axis]!,
                    mostRate: rates[axis]!,
                  },
                  tolerance: axis < 3 ? tolerance.distance : tolerance.angle,
                },
              ]
            : [],
      ),
    },
    [moved, outer],
  );
}
