import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieDirection,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { lengthOf } from "../least-work/lengthOf";
import type { ICoordinateSpread } from "./ICoordinateSpread";
import type { ILoopMeasure } from "./ILoopMeasure";
import { boundLinkReach } from "./boundLinkReach";
import { carryIntoLink } from "./carryIntoLink";
import { placeInLink } from "./placeInLink";
import { readTurnHold } from "./readTurnHold";

/**
 * Measure by how much a loop is open: the distance of its second frame's origin from
 * the places that the first frame allows it, and the way of a point as far out as the
 * loop reaches through the angle by which a held turn is missed.
 *
 * The nearest allowed place is a projection, which stretches nothing. So it stays
 * within a ball around the allowed place that is nearest to the first frame's origin,
 * as large as the second one can be away from that origin. The angle between two frames
 * changes by no more than both of them turn, so its way changes by no more than the
 * points of two balls of that radius move.
 *
 * @param spread What the coordinates can be over the whole box.
 * @returns One measure for the place and one for the turns, each only where it holds
 *   something. Turns that cannot be measured are left out, so that a box is kept in which
 *   they are missed, and never one be dropped that the loop can take.
 */
export function measureLoop(
  rig: IAutoMovieResolvedRig,
  { a, b, hold }: IAutoMovieResolvedRig.ILoop,
  spread: ICoordinateSpread,
): readonly ILoopMeasure[] {
  const bounds: readonly (readonly [number, number])[] = (["x", "y", "z"] as const).map(
    (name): readonly [number, number] => {
      const direction: IAutoMovieDirection | undefined = hold[name];
      if (direction === undefined) return [0, 0];
      if (direction.type === "held" && typeof direction.value === "number")
        return [direction.value, direction.value];
      if (direction.type !== "bounded") return [-Infinity, Infinity];
      const { least, most } = direction;
      return [
        typeof least === "number" ? least : -Infinity,
        typeof most === "number" ? most : Infinity,
      ];
    },
  );
  const [x, y, z] = bounds.map(([least, most]) =>
    Math.min(Math.max(0, least), most),
  ) as [number, number, number];
  const reach: number = size(a.transform.position) +
    boundLinkReach(rig, a.link, b.link, spread) +
    size(b.transform.position);
  const measures: ILoopMeasure[] = [];
  if (bounds.some(([least, most]) => least > -Infinity || most < Infinity))
    measures.push({
      a: a.link,
      b: b.link,
      ballA: { centre: placeInLink(a.transform, { x, y, z }), radius: bounds.every((
        [least, most],
      ) => least === most) ? 0 : reach },
      ballB: { centre: b.transform.position, radius: 0 },
      read: (places) => lengthOf(missPlace(places)),
      miss: missPlace,
    });
  const turns: ((turn: Float64Array) => readonly number[]) | null = readTurnHold(
    hold,
  );
  if (turns !== null && turns(Float64Array.of(0, 0, 0, 1)).length > 0) {
    // Without any length between both frames every radius says the same.
    const radius: number = reach === 0 ? 1 : reach;
    measures.push({
      a: a.link,
      b: b.link,
      ballA: { centre: a.transform.position, radius },
      ballB: { centre: b.transform.position, radius },
      read: (places) => {
        const sine: number = lengthOf(turns(turnBetween(places)));
        return 2 * radius * AutoMovieGeometryMath.atan2(sine, Math.sqrt(Math.max(0, 1 - sine * sine)));
      },
      miss: (places) =>
        turns(turnBetween(places)).map((part) => 2 * radius * part),
    });
  }
  return measures;

  function missPlace(places: Float64Array): readonly number[] {
    const place: Float64Array = carryIntoLink(
      places,
      b.link,
      b.transform.position,
      a.link,
      a.transform,
    );
    return bounds.map(
      ([least, most], axis) => place[axis]! - Math.min(Math.max(place[axis]!, least), most),
    );
  }

  /** The attitude of the second frame seen from the first one. */
  function turnBetween(places: Float64Array): Float64Array {
    const [first, second] = [
      attitudeOf(a),
      attitudeOf(b),
    ] as [Float64Array, Float64Array];
    const back: Float64Array = Float64Array.of(
      -first[0]!,
      -first[1]!,
      -first[2]!,
      first[3]!,
    );
    AutoMovieGeometryRotationVectorOperations.multiplyTurns(
      back,
      0,
      second,
      0,
      back,
      0,
    );
    return back;

    function attitudeOf(
      { link, transform: { rotation } }: { readonly link: number; readonly transform: IAutoMovieRigidTransform },
    ): Float64Array {
      const turned: Float64Array = new Float64Array(4);
      AutoMovieGeometryRotationVectorOperations.multiplyTurns(
        places,
        7 * link + 3,
        [rotation.x, rotation.y, rotation.z, rotation.w],
        0,
        turned,
        0,
      );
      return turned;
    }
  }

  function size(vector: IAutoMovieVector3): number {
    return AutoMovieGeometryMath.hypot(vector.x, vector.y, vector.z);
  }
}
