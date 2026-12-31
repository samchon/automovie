import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigJointMotion,
} from "@automovie/interface";

import type { IRigRoom } from "./IRigRoom";
import type { IRigRow } from "./IRigRow";
import { WIDEST_SWING } from "./WIDEST_SWING";
import { firstRigRowAbove } from "./firstRigRowAbove";
import { readRigRow } from "./readRigRow";
import { twistRoom } from "./twistRoom";

const EMPTY_SLOPES: readonly IRigRoom.ISlope[] = [];
const RANGE_BINDS: IRigRoom["binds"] = { least: "range", most: "range" };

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
  const entry = coordinates[coordinate]!;
  const { link, motion, by } = entry;
  let leastVal: number = entry.least;
  let mostVal: number = entry.most;
  if (motion === "swing-x" || motion === "swing-y") {
    if (-WIDEST_SWING > leastVal)
      leastVal = -WIDEST_SWING > mostVal ? mostVal : -WIDEST_SWING;
    if (WIDEST_SWING < mostVal)
      mostVal = WIDEST_SWING < leastVal ? leastVal : WIDEST_SWING;
  }

  let hasTwist: boolean = false;
  let twistFirst: number = -1;
  let twistSamples:
    | readonly {
        readonly x: number;
        readonly y: number;
        readonly range: { readonly least: number; readonly most: number };
      }[]
    | undefined;
  if (motion === "twist") {
    const linkInfo = links[link]!;
    const ball: IAutoMovieRigJointMotion = rig.joints![linkInfo.joint]!.motion;
    if (
      ball.type === "ball" &&
      ball.twistBySwing !== undefined &&
      ball.twistBySwing.length > 0
    ) {
      hasTwist = true;
      twistFirst = linkInfo.first;
      twistSamples = ball.twistBySwing;
    }
  }

  if (by === null && !hasTwist) {
    return {
      least: leastVal,
      most: mostVal,
      slopes: EMPTY_SLOPES,
      binds: RANGE_BINDS,
    };
  }

  // Bound source tags: 0 = range, 1 = rangeBy(low), 2 = rangeBy(high),
  // 3 = twistBySwing(low), 4 = twistBySwing(high).
  let leastTag: number = 0;
  let mostTag: number = 0;
  let byCoord: number = -1;
  let byLowSlope: number = 0;
  let byHighSlope: number = 0;

  if (by !== null) {
    byCoord = by.coordinate;
    const at: number = values[byCoord]!;
    const above = firstRigRowAbove(by.rows, 3, at);
    const lowRow: IRigRow = readRigRow(by.rows, 3, at, 1, above);
    const highRow: IRigRow = readRigRow(by.rows, 3, at, 2, above);
    byLowSlope = (lowRow.falling + lowRow.growing) / 2;
    byHighSlope = (highRow.falling + highRow.growing) / 2;
    if (lowRow.value > leastVal) {
      if (lowRow.value > mostVal) {
        leastVal = mostVal;
        leastTag = mostTag;
      } else {
        leastVal = lowRow.value;
        leastTag = 1;
      }
    }
    if (highRow.value < mostVal) {
      if (highRow.value < leastVal) {
        mostVal = leastVal;
        mostTag = leastTag;
      } else {
        mostVal = highRow.value;
        mostTag = 2;
      }
    }
  }

  let twistLowX: number = 0;
  let twistLowY: number = 0;
  let twistHighX: number = 0;
  let twistHighY: number = 0;
  if (hasTwist) {
    const { range, byX, byY } = twistRoom(
      twistSamples!,
      values[twistFirst]!,
      values[twistFirst + 1]!,
    );
    twistLowX = byX.least;
    twistLowY = byY.least;
    twistHighX = byX.most;
    twistHighY = byY.most;
    if (range.least > leastVal) {
      if (range.least > mostVal) {
        leastVal = mostVal;
        leastTag = mostTag;
      } else {
        leastVal = range.least;
        leastTag = 3;
      }
    }
    if (range.most < mostVal) {
      if (range.most < leastVal) {
        mostVal = leastVal;
        mostTag = leastTag;
      } else {
        mostVal = range.most;
        mostTag = 4;
      }
    }
  }

  const slopeFor = (tag: number, other: number): number => {
    if (tag === 1) return other === byCoord ? byLowSlope : 0;
    if (tag === 2) return other === byCoord ? byHighSlope : 0;
    if (tag === 3)
      return other === twistFirst
        ? twistLowX
        : other === twistFirst + 1
          ? twistLowY
          : 0;
    if (tag === 4)
      return other === twistFirst
        ? twistHighX
        : other === twistFirst + 1
          ? twistHighY
          : 0;
    return 0;
  };

  const slopes: IRigRoom.ISlope[] = [];
  if (byCoord !== -1) {
    slopes.push({
      coordinate: byCoord,
      least: slopeFor(leastTag, byCoord),
      most: slopeFor(mostTag, byCoord),
    });
  }
  if (hasTwist) {
    if (twistFirst !== byCoord) {
      slopes.push({
        coordinate: twistFirst,
        least: slopeFor(leastTag, twistFirst),
        most: slopeFor(mostTag, twistFirst),
      });
    }
    const twistSecond: number = twistFirst + 1;
    if (twistSecond !== byCoord) {
      slopes.push({
        coordinate: twistSecond,
        least: slopeFor(leastTag, twistSecond),
        most: slopeFor(mostTag, twistSecond),
      });
    }
  }

  return {
    least: leastVal,
    most: mostVal,
    slopes,
    binds: {
      least: reasonOf(leastTag),
      most: reasonOf(mostTag),
    },
  };
}

function reasonOf(tag: number): IRigRoom.Reason {
  if (tag === 0) return "range";
  if (tag === 1 || tag === 2) return "rangeBy";
  return "twistBySwing";
}
