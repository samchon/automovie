import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedPose,
  IAutoMovieRigCarrier,
  IAutoMovieRigRange,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";
import { nameCoordinate } from "../motion-measuring/nameCoordinate";
import type { IPoseBox } from "./IPoseBox";
import type { IPoseProblem } from "./IPoseProblem";
import { coordinateRange } from "./coordinateRange";
import { departPose } from "./departPose";
import { swingBorder } from "./swingBorder";

/** Part of a border beyond which the line through the present direction is asked too. */
const TOWARD_BORDER: number = 0.05;

/** Change of a coordinate over which the slope of a range that depends on it is read, in its unit. */
const SLOPE: number = 1e-4;

/** The four directions, degrees, along which a curved border is always asked. */
const CORNERS: readonly number[] = [45, 135, 225, 315];

/**
 * Read the room that the ranges, the borders of balls, the latches and the reachable speeds
 * leave around a pose.
 *
 * A curved border is asked by the lines that touch it, so it is passed by little and a pose
 * is brought back onto it afterwards. A range that depends on another unknown is a line over
 * both, so one coordinate can make room for the other.
 *
 * @reference placo c805092d1f715339e953efb55ced86ce5bb0966e (MIT),
 * `src/placo/kinematics/cone_constraint.cpp`: the method, flat lines around the swing.
 */
export function readBox({ bodies, freedoms, props }: IPoseProblem, pose: IAutoMovieResolvedPose): IPoseBox {
  const { staging, near, reach } = props;
  const count: number = freedoms.length;
  const least: Float64Array = new Float64Array(count).fill(-Infinity);
  const most: Float64Array = new Float64Array(count).fill(Infinity);
  const limits: (IAutoMovieStagingOpponentLimit | null)[] = Array.from({ length: 2 * count }, (): null => null);
  const lines: IPoseBox.ILine[] = [];
  const from: Float64Array | null = reach && departPose({ bodies, freedoms }, pose, reach.from);

  for (const { body, rig, root, first, columns } of bodies) {
    const { id } = staging.bodies[body]!;
    const { values } = pose.bodies.find((one) => one.body === body)!;
    const start: Float64Array = near.bodies.find((one) => one.body === body)!.values;
    const limit = (part: string, field: string, value: number, unit: AutoMovieStagingUnit): IAutoMovieStagingOpponentLimit => ({ type: "limit", body: id, part, field, limit: { value, unit } });
    /** Take the narrower room. A pose that stands beyond it stays and may come back. */
    const narrow = (unknown: number, below: number, above: number, named: (greatest: boolean) => IAutoMovieStagingOpponentLimit): void => {
      if (below > least[unknown]!) [least[unknown], limits[unknown]] = [Math.min(below, 0), named(false)];
      if (above < most[unknown]!) [most[unknown], limits[count + unknown]] = [Math.max(above, 0), named(true)];
    };
    /** Lines around a border with four half-axes, in the unit of both unknowns. */
    const surround = (one: number, other: number, half: readonly [number, number, number, number], x: number, y: number, named: IAutoMovieStagingOpponentLimit): void => {
      const directions: (readonly [number, number])[] = CORNERS.map((degree: number) => {
        const angle: number = AutoMovieGeometryMath.radians(degree);
        return [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
      });
      const [a, b, size] = swingBorder(half, x, y);
      if (size > TOWARD_BORDER) directions.push([a / size, b / size]);
      for (const [c, s] of directions) {
        const [across, along] = [c >= 0 ? half[1] : -half[0], s >= 0 ? half[3] : -half[2]];
        const [p, q] = [across > 0 ? c / across : 0, along > 0 ? s / along : 0];
        const terms = ([[one, p], [other, q]] as const).filter(([unknown, factor]) => unknown >= 0 && factor !== 0).map(([unknown, factor]) => [unknown, factor * freedoms[unknown]!.scale] as const);
        if (terms.length > 0) lines.push({ terms, room: Math.max(0, 1 - p * x - q * y), limit: named });
      }
    };

    columns.forEach((unknown: number, coordinate: number): void => {
      if (unknown < 0) return;
      const { unit, motion, ...whole } = rig.coordinates[coordinate]!;
      const { scale } = freedoms[unknown]!;
      const name: string = nameCoordinate(rig, coordinate);
      const at: number = values[coordinate]!;
      const present = coordinateRange(rig, coordinate, values);
      const moving: readonly number[] = present.by.filter((other: number) => columns[other]! >= 0);
      const range: IAutoMovieRigRange = moving.length > 0 ? whole : present;
      narrow(unknown, (range.least - at) / scale, (range.most - at) / scale, (greatest) => limit(name, "range", greatest ? range.most : range.least, unit));

      if (moving.length > 0) {
        const slopes = moving.map((other: number) => {
          const read = (change: number): IAutoMovieRigRange => {
            const moved: Float64Array = values.slice();
            moved[other] = moved[other]! + change;
            return coordinateRange(rig, coordinate, moved);
          };
          const [below, above] = [read(-SLOPE), read(SLOPE)];
          return { unknown: columns[other]!, least: (above.least - below.least) / (2 * SLOPE), most: (above.most - below.most) / (2 * SLOPE) };
        });
        const field: string = motion === "twist" && rig.coordinates[coordinate]!.by === null ? "twistBySwing" : "rangeBy";
        for (const side of ["least", "most"] as const) {
          const sign: number = side === "most" ? 1 : -1;
          lines.push({
            terms: [[unknown, sign * scale], ...slopes.map((slope) => [slope.unknown, -sign * slope[side] * freedoms[slope.unknown]!.scale] as const)],
            room: Math.max(0, sign * (present[side] - at)), limit: limit(name, field, present[side], unit),
          });
        }
      }

      const speed: number | undefined = reach === null ? undefined : coordinateFreedomOf(rig, coordinate)?.speed;
      if (speed !== undefined) {
        const way: number = (speed * reach!.over) / scale;
        // Where nothing is left of the range and the speed together, the range counts.
        const [below, above] = [-way - from![unknown]!, way - from![unknown]!];
        if (below <= most[unknown]! && above >= least[unknown]!) narrow(unknown, below, above, () => limit(name, "speed", speed, unit === "deg" ? "deg/s" : "m/s"));
      }
      if (motion === "swing-x" || (motion === "swing-y" && columns[coordinate - 1]! < 0)) {
        const x: number = motion === "swing-x" ? coordinate : coordinate - 1;
        const [one, other] = [coordinateRange(rig, x, values), coordinateRange(rig, x + 1, values)];
        surround(columns[x]!, columns[x + 1]!, [one.least, one.most, other.least, other.most], values[x]!, values[x + 1]!, limit(rig.coordinates[x]!.of, "motion", 1, "share"));
      }
    });

    for (const [index, coupling] of rig.couplings.entries()) {
      if (coupling.type !== "latch") continue;
      const { locked, by } = coupling;
      const named = (greatest: boolean): IAutoMovieStagingOpponentLimit =>
        limit(rig.rig.couplings![index]!.id, "free", greatest ? coupling.most : coupling.least, rig.coordinates[by]!.unit);
      const opens: number = values[by]!;
      // While the other coordinate is outside, the locked one stays where it is.
      if (opens < coupling.least || opens > coupling.most) {
        if (columns[locked]! >= 0) narrow(columns[locked]!, 0, 0, () => named(opens > coupling.most));
      } else if (columns[by]! >= 0 && values[locked] !== start[locked])
        narrow(columns[by]!, (coupling.least - opens) / freedoms[columns[by]!]!.scale, (coupling.most - opens) / freedoms[columns[by]!]!.scale, named);
    }

    const carrier: number = root && reach !== null ? rig.carriers.findIndex(({ link }) => link === 0) : -1;
    if (carrier < 0) continue;
    const { link, speed, turn }: IAutoMovieRigCarrier = rig.rig.carriers![carrier]!;
    if (speed !== undefined) {
      const way: number = speed * reach!.over;
      surround(first, first + 2, [-way, way, -way, way], from![first]!, from![first + 2]!, limit(link, "speed", speed, "m/s"));
    }
    if (turn !== undefined) {
      const way: number = AutoMovieGeometryMath.radians(turn * reach!.over);
      narrow(first + 4, -way - from![first + 4]!, way - from![first + 4]!, () => limit(link, "turn", turn, "deg/s"));
    }
  }
  return { least, most, limits, lines };
}
