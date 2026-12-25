import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigJointMotion,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { IRigBound } from "./IRigBound";
import type { IRigRoom } from "./IRigRoom";
import type { IRigRow } from "./IRigRow";
import { WIDEST_SWING } from "./WIDEST_SWING";
import { readRigRow } from "./readRigRow";
import { twistRoom } from "./twistRoom";

/**
 * What a coordinate may be at one pose of its body, and how that changes with the others.
 *
 * A range that is measured over another coordinate, or over the swing of its ball, is linear
 * between the rows and stays within the range that encloses all of them. The border of a swing
 * over both of its coordinates is no matter of one coordinate and is asked by `swingOf`.
 *
 * @param values The value of each coordinate of the rig. Only those on which this one depends
 *   are read, and they may lie outside of their own ranges.
 */
export function roomOf(
  { rig, links, coordinates }: Pick<IAutoMovieResolvedRig, "rig" | "links" | "coordinates">,
  coordinate: number,
  values: ArrayLike<number>,
): IRigRoom {
  const { link, motion, by, ...whole } = coordinates[coordinate]!;
  let [least, most]: [IRigBound, IRigBound] = [
    { value: whole.least, reason: "range", slopes: [] },
    { value: whole.most, reason: "range", slopes: [] },
  ];
  const on: number[] = [];
  if (motion === "swing-x" || motion === "swing-y")
    narrow({ value: -WIDEST_SWING, reason: "range", slopes: [] }, { value: WIDEST_SWING, reason: "range", slopes: [] });
  if (by !== null) {
    on.push(by.coordinate);
    const bound = (column: number): IRigBound => {
      const { value, falling, growing }: IRigRow = readRigRow(
        by.rows,
        3,
        values[by.coordinate]!,
        column,
      );
      return {
        value,
        reason: "rangeBy",
        slopes: [[by.coordinate, (falling + growing) / 2]],
      };
    };
    narrow(bound(1), bound(2));
  }
  if (motion === "twist") {
    const { joint, first } = links[link]!;
    const ball: IAutoMovieRigJointMotion = rig.joints![joint]!.motion;
    if (
      ball.type === "ball" &&
      ball.twistBySwing !== undefined &&
      ball.twistBySwing.length > 0
    ) {
      on.push(first, first + 1);
      const { range, byX, byY } = twistRoom(
        ball.twistBySwing,
        values[first]!,
        values[first + 1]!,
      );
      const bound = (side: keyof IAutoMovieRigRange): IRigBound => ({
        value: range[side],
        reason: "twistBySwing",
        slopes: [
          [first, byX[side]],
          [first + 1, byY[side]],
        ],
      });
      narrow(bound("least"), bound("most"));
    }
  }
  return {
    least: least.value,
    most: most.value,
    slopes: [...new Set(on)].map(
      (other): IRigRoom.ISlope => ({
        coordinate: other,
        least: slopeOf(least, other),
        most: slopeOf(most, other),
      }),
    ),
    binds: { least: least.reason, most: most.reason },
  };

  /** Take the tighter bound on each side. Neither passes the other one. */
  function narrow(low: IRigBound, high: IRigBound): void {
    if (low.value > least.value) least = low.value > most.value ? most : low;
    if (high.value < most.value) most = high.value < least.value ? least : high;
  }

  function slopeOf({ slopes }: IRigBound, other: number): number {
    return slopes.find(([one]) => one === other)?.[1] ?? 0;
  }
}
