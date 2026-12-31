import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedPose,
  IAutoMovieRigCarrier,
  IAutoMovieRigJointBall,
  IAutoMovieRigRange,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import { ballOfSwing } from "../motion-measuring/ballOfSwing";
import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";
import { nameCoordinate } from "../motion-measuring/nameCoordinate";
import type { IPoseBox } from "./IPoseBox";
import type { IPoseProblem } from "./IPoseProblem";
import { departPose } from "./departPose";

/** Part of a border beyond which the line through the present direction is asked too. */
const TOWARD_BORDER: number = 0.05;

/** Cosine and sine of the four diagonals along which an elliptic border is always asked. */
const CORNERS: readonly (readonly [cos: number, sin: number])[] = [45, 135, 225, 315].map((degree) => {
  const angle: number = AutoMovieGeometryMath.radians(degree);
  return [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
});

/**
 * Read the room that the ranges, the borders of balls, the latches and the reachable speeds
 * leave around a pose.
 *
 * A curved border is asked by the lines that touch it, so it is passed by little and a pose
 * is brought back onto it afterwards. A measured one need not be convex, so it is asked only
 * where the step can reach it, and at a dent by both sides of which one is enough. A range that
 * depends on another unknown is a line over both, so one coordinate can make room for the other.
 *
 * @reference [Placo](https://github.com/Rhoban/placo): linearized half-space constraints around a swing cone.
 */
export function readBox(
  { bodies, freedoms, props }: IPoseProblem,
  pose: IAutoMovieResolvedPose,
): IPoseBox {
  const { staging, near, reach } = props;
  const count: number = freedoms.length;
  const least: Float64Array = new Float64Array(count).fill(-Infinity);
  const most: Float64Array = new Float64Array(count).fill(Infinity);
  const limits: (IAutoMovieStagingOpponentLimit | null)[] = Array.from(
    { length: 2 * count },
    (): null => null,
  );
  const lines: IPoseBox.ILine[] = [];
  const dents: IPoseBox.IDent[] = [];
  const from: Float64Array | null = reach && !reach.jointsOnly
    ? departPose({ bodies, freedoms }, pose, reach.from)
    : null;

  for (const { body, rig, root, first, columns, travel } of bodies) {
    const { id } = staging.bodies[body]!;
    const { values } = pose.bodies.find((one) => one.body === body)!;
    const start: Float64Array = near.bodies.find(
      (one) => one.body === body,
    )!.values;
    const limit = (
      part: string,
      field: string,
      value: number,
      unit: AutoMovieStagingUnit,
    ): IAutoMovieStagingOpponentLimit => ({
      type: "limit",
      body: id,
      part,
      field,
      limit: { value, unit },
    });
    /** Take the narrower room. A pose that stands beyond it stays and may come back. */
    const narrow = (
      unknown: number,
      below: number,
      above: number,
      named: (greatest: boolean) => IAutoMovieStagingOpponentLimit,
    ): void => {
      if (below > least[unknown]!)
        [least[unknown], limits[unknown]] = [Math.min(below, 0), named(false)];
      if (above < most[unknown]!)
        [most[unknown], limits[count + unknown]] = [Math.max(above, 0), named(true)];
    };
    /** Factors on two numbers in their own unit, as far as they are unknown. */
    const termsOf = (
      one: number,
      p: number,
      other: number,
      q: number,
    ): IPoseBox.ILine["terms"] =>
      ([[one, p], [other, q]] as const).filter(([unknown, factor]) => unknown >= 0 && factor !== 0).map(
        ([unknown, factor]) => [unknown, factor * freedoms[unknown]!.scale] as const,
      );
    /** The four fixed lines around a border with four half-axes. */
    const surround = (
      one: number,
      other: number,
      { x: first, y: second }: AutoMovieGeometryRigRoomOperations.ISwingBounds,
      x: number,
      y: number,
      named: IAutoMovieStagingOpponentLimit,
    ): void => {
      for (const [c, s] of CORNERS) {
        const [across, along] = [
          c >= 0 ? first.most : -first.least,
          s >= 0 ? second.most : -second.least,
        ];
        const [p, q] = [across > 0 ? c / across : 0, along > 0 ? s / along : 0];
        const terms = termsOf(one, p, other, q);
        if (terms.length > 0)
          lines.push({ terms, room: Math.max(0, 1 - p * x - q * y), limit: named });
      }
    };
    /** The line of a border at the present place, or one for each side of a corner of it. */
    const touch = (
      one: number,
      other: number,
      { share, slopes, dent }: Pick<AutoMovieGeometryRigRoomOperations.ISwingShare, "share" | "slopes" | "dent">,
      named: IAutoMovieStagingOpponentLimit,
    ): void => {
      const sides: readonly IPoseBox.ILine[] = slopes
        .map(({ x, y }): IPoseBox.ILine => ({ terms: termsOf(one, x, other, y), room: Math.max(0, 1 - share), limit: named }))
        .filter(({ terms }): boolean => terms.length > 0);
      if (dent) {
        // A side along which the share does not change limits nothing, and one side is enough.
        if (sides.length < 2) return;
        const [first, second] = [slopes[0]!, slopes[1]!];
        dents.push({
          sides: [lines.length, lines.length + 1],
          across: termsOf(one, first.x - second.x, other, first.y - second.y),
        });
      }
      lines.push(...sides);
    };
    const swing = (coordinate: number): void => {
      const [one, other] = [columns[coordinate]!, columns[coordinate + 1]!];
      const [x, y] = [values[coordinate]!, values[coordinate + 1]!];
      const bounds: AutoMovieGeometryRigRoomOperations.ISwingBounds = {
        x: AutoMovieGeometryRigRoomOperations.roomOf(rig, coordinate, values),
        y: AutoMovieGeometryRigRoomOperations.roomOf(rig, coordinate + 1, values),
      };
      const ball: IAutoMovieRigJointBall = ballOfSwing(rig, coordinate);
      const named: IAutoMovieStagingOpponentLimit = limit(
        rig.coordinates[coordinate]!.of,
        ball.border === undefined ? "motion" : "border",
        1,
        "share",
      );
      const at: AutoMovieGeometryRigRoomOperations.ISwingShare = AutoMovieGeometryRigRoomOperations.swingOf(ball, bounds, x, y);
      if (ball.border === undefined) {
        surround(one, other, bounds, x, y, named);
        if (at.share > TOWARD_BORDER) touch(one, other, at, named);
        return;
      }
      const farthest: number = Math.max(...at.slopes.map((slope): number =>
        termsOf(one, slope.x, other, slope.y).reduce((
          sum: number,
          [unknown, factor],
        ) => sum + Math.abs(factor) * freedoms[unknown]!.step, at.share)));
      if (farthest >= 1) touch(one, other, at, named);
    };

    columns.forEach((unknown: number, coordinate: number): void => {
      if (unknown < 0) return;
      const { unit, motion, ...whole } = rig.coordinates[coordinate]!;
      const { scale } = freedoms[unknown]!;
      const name: string = nameCoordinate(rig, coordinate);
      const at: number = values[coordinate]!;
      const present: AutoMovieGeometryRigRoomOperations.IRigRoom = AutoMovieGeometryRigRoomOperations.roomOf(rig, coordinate, values);
      const moving: readonly AutoMovieGeometryRigRoomOperations.IRigRoom["slopes"][number][] = present.slopes.filter((
        slope,
      ) => columns[slope.coordinate]! >= 0);
      const range: IAutoMovieRigRange = moving.length > 0 ? whole : present;
      narrow(unknown, (range.least - at) / scale, (range.most - at) / scale, (
        greatest,
      ) => limit(name, "range", greatest ? range.most : range.least, unit));

      if (moving.length > 0)
        for (const side of ["least", "most"] as const) {
          const sign: number = side === "most" ? 1 : -1;
          lines.push({
            terms: [[unknown, sign * scale], ...moving.map((slope) => {
              const other: number = columns[slope.coordinate]!;
              return [other, -sign * slope[side] * freedoms[other]!.scale] as const;
            })],
            room: Math.max(0, sign * (present[side] - at)), limit: limit(name, present.binds[side], present[side], unit),
          });
        }

      const bound = travel?.get(coordinate);
      const speed = reach === null || travel ? undefined : coordinateFreedomOf(rig, coordinate)?.speed;
      if (bound) {
        const below = (bound.least - at) / scale;
        const above = (bound.most - at) / scale;
        if (below <= most[unknown]! && above >= least[unknown]!)
          narrow(unknown, below, above, (greatest) => bound.faster?.[greatest ? "most" : "least"]
            ? limit(name, "acceleration", bound.faster.acceleration, unit === "deg" ? "deg/s2" : "m/s2")
            : limit(name, "speed", bound.speed, unit === "deg" ? "deg/s" : "m/s"));
      } else if (speed !== undefined) {
        const way: number = (speed * reach!.over) / scale;
        // Where nothing is left of the range and the speed together, the range counts.
        const [below, above] = [-way - from![unknown]!, way - from![unknown]!];
        if (below <= most[unknown]! && above >= least[unknown]!)
          narrow(unknown, below, above, () => limit(name, "speed", speed, unit === "deg" ? "deg/s" : "m/s"));
      }
      if (motion === "swing-x") swing(coordinate);
      else if (motion === "swing-y" && columns[coordinate - 1]! < 0)
        swing(coordinate - 1);
    });

    for (const [index, coupling] of rig.couplings.entries()) {
      if (coupling.type !== "latch") continue;
      const { locked, by } = coupling;
      const named = (greatest: boolean): IAutoMovieStagingOpponentLimit =>
        limit(
          rig.rig.couplings![index]!.id,
          "free",
          greatest ? coupling.most : coupling.least,
          rig.coordinates[by]!.unit,
        );
      const opens: number = values[by]!;
      // While the other coordinate is outside, the locked one stays where it is.
      if (opens < coupling.least || opens > coupling.most) {
        if (columns[locked]! >= 0)
          narrow(columns[locked]!, 0, 0, () => named(opens > coupling.most));
      } else if (columns[by]! >= 0 && values[locked] !== start[locked])
        narrow(columns[by]!, (coupling.least - opens) / freedoms[columns[by]!]!.scale, (coupling.most - opens) / freedoms[columns[by]!]!.scale, named);
    }

    const carrier: number = root && from !== null
      ? rig.carriers.findIndex(({ link }) => link === 0)
      : -1;
    if (carrier < 0) continue;
    const { link, speed, turn }: IAutoMovieRigCarrier = rig.rig.carriers![carrier]!;
    if (speed !== undefined) {
      const way: number = speed * reach!.over;
      const named: IAutoMovieStagingOpponentLimit = limit(
        link,
        "speed",
        speed,
        "m/s",
      );
      const [x, y] = [from![first]!, from![first + 2]!];
      surround(
        first,
        first + 2,
        { x: { least: -way, most: way }, y: { least: -way, most: way } },
        x,
        y,
        named,
      );
      const away: number = AutoMovieGeometryMath.hypot(x, y);
      if (way > 0 && away > TOWARD_BORDER * way)
        touch(first, first + 2, { share: away / way, slopes: [{ x: x / away / way, y: y / away / way }], dent: false }, named);
    }
    if (turn !== undefined) {
      const way: number = AutoMovieGeometryMath.radians(turn * reach!.over);
      narrow(first + 4, -way - from![first + 4]!, way - from![first + 4]!, () =>
        limit(link, "turn", turn, "deg/s"),
      );
    }
  }
  return { least, most, limits, lines, dents };
}
