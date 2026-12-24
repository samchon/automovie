import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieResolvedMass,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagedRelation,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { CurveList } from "./CurveList";
import type { FrameTurner } from "./FrameTurner";
import type { ILoadPart } from "./ILoadPart";
import { fitCubics } from "./fitCubics";
import { holdValue } from "./holdValue";
import { isStill } from "./isStill";
import { listLoadParts } from "./listLoadParts";
import { markChains } from "./markChains";
import { readMassNumbers } from "./readMassNumbers";
import { turnFrames } from "./turnFrames";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Write the point, the force and the moment of each relation whose whole time is told by the
 * movements of the common masses.
 *
 * A load is a power series with exponentials in the world, and its curves are cubics in the
 * axes of the first frame, which turns. So this is the one step of the writer that
 * approximates. With `R` for the attitude of that frame and `w` for its angular velocity, a
 * force `F` has the value `R^T F` there and the rate `R^T (F' - w x F)`. An event of a body
 * that carries the frame may change `w` at once, so it is a knot.
 *
 * Where the frames themselves meet, the point is left out while the load presses within the
 * tolerance of the second one.
 *
 * @param motion The motion with its events, sound but for the loads.
 * @param numbers Number of each statement among the relations.
 * @returns The relations with the numbers of their curves, and what is wrong with a frame.
 *   A relation whose frame has no place bears an unknown load.
 */
export function writeLoads(
  producer: string,
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  masses: readonly IAutoMovieResolvedMass[],
  motion: IAutoMovieStagedMotion,
  numbers: Int32Array,
  list: CurveList,
): { readonly relations: readonly IAutoMovieStagedRelation[]; readonly errors: ReturnType<typeof turnFrames>["errors"] } {
  if (!masses.length) return { relations: motion.relations, errors: [] };
  const borne = motion.relations.flatMap((relation, number) => {
    const statement: number = numbers.indexOf(number);
    const { start, end } = relation.interval;
    const carriers: ReadonlySet<number> = new Set(markChains(motion, [relation.a]).keys());
    const bends: readonly number[] = motion.events.flatMap((
      { kind, second, bodies },
    ) =>
      (kind !== "instant" && second > start && second < end && bodies.some((
        body,
      ) => carriers.has(body)) ? [second] : []));
    const parts = listLoadParts(staging, schedule, masses, statement, relation.interval, (
      second,
      near,
    ) =>
      bends.find((one) => Math.abs(one - second) <= near) ?? second);
    const { statement: declared } = staging.statements[statement]!;
    return parts ? [{ relation, number, statement, parts, bends, meets: declared.type === "relation" && declared.meet === "frames" }] : [];
  });
  const firsts: ReturnType<typeof turnFrames> = turnFrames(
    producer,
    motion,
    borne.map(({ relation }) => relation.a),
    borne.map(({ statement }) => ["statements", statement, "a"]),
    staging.staging.tolerance.distance,
  );
  const meeting = borne.filter(({ meets }) => meets);
  const seconds: ReturnType<typeof turnFrames> = turnFrames(
    producer,
    motion,
    meeting.map(({ relation }) => relation.b),
    meeting.map(({ statement }) => ["statements", statement, "b"]),
    staging.staging.tolerance.distance,
  );
  const met: ReadonlySet<number> = new Set(
    meeting.flatMap(
      ({ number, parts }, index) => (meetsThere(parts, seconds.turners[index]!)
        ? [number]
        : []),
    ),
  );

  const relations: IAutoMovieStagedRelation[] = [...motion.relations];
  for (const [index, { relation, number, parts, bends }] of borne.entries()) {
    const curves = writeLoad(relation, parts, bends, firsts.turners[index]!);
    if (!curves) continue;
    const [point, force, moment] = curves.map((curve) => {
      if (!isStill(curve.coefficients, 3)) return curve;
      return holdValue(
        "place",
        [curve.coefficients[0]!, curve.coefficients[4]!, curve.coefficients[8]!],
        relation.interval,
      );
    });
    relations[number] = {
      ...relation, point: parts[0]!.rest && !met.has(number) ? list.add(point!) : -1, force: list.add(force!), moment: list.add(moment!),
    };
  }
  return { relations, errors: [...firsts.errors, ...seconds.errors] };
}

/** The curves of point, force and moment, or `null` when the first frame lacks a place at a second. */
function writeLoad(
  { interval }: IAutoMovieStagedRelation,
  parts: readonly ILoadPart[],
  bends: readonly number[],
  turner: FrameTurner,
): readonly IAutoMovieStagedCurve[] | null {
  const lost: number[] = [];
  const read = (
    part: ILoadPart,
    second: number,
    side: AutoMovieCompilerSide,
  ): fitCubics.IState => {
    const { point, force, moment } = readLoad(part, second);
    const frame = turner(second, side);
    if (!frame) lost.push(second);
    const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
      frame ? frame.at.rotation : AutoMovieGeometryQuaternion.identity(),
    );
    const spin: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      frame ? frame.angular : NONE,
      AutoMovieGeometryQuaternion.DEG2RAD,
    );
    const turned = (
      { value, rate }: ReturnType<typeof readMassNumbers>,
    ): ReturnType<typeof readMassNumbers> => ({
      value: AutoMovieGeometryQuaternion.rotateVector(back, value),
      rate: AutoMovieGeometryQuaternion.rotateVector(
        back,
        AutoMovieGeometryVector3.subtract(
          rate,
          AutoMovieGeometryVector3.cross(spin, value),
        ),
      ),
    });
    const whole = [point, turned(force), turned(moment)];
    return {
      values: Float64Array.from(
        whole.flatMap(({ value: { x, y, z } }) => [x, y, z]),
      ),
      rates: Float64Array.from(
        whole.flatMap(({ rate: { x, y, z } }) => [x, y, z]),
      ),
    };
  };
  if (interval.start === interval.end) {
    const { values } = read(parts[0]!, interval.start, "right");
    return lost.length
      ? null
      : [0, 3, 6].map((at) =>
          holdValue("place", Array.from(values.subarray(at, at + 3)), interval),
        );
  }
  const spans = parts.flatMap((part) => {
    const { start, end } = part.interval;
    const cuts: readonly number[] = [
      start,
      ...new Set(bends.filter((bend) => bend > start && bend < end)),
      end,
    ];
    return cuts.slice(1).map((until) => ({ part, until }));
  });
  const curves = fitCubics(
    [interval.start, ...spans.map(({ until }) => until)],
    (second, side, span) => read(spans[span]!.part, second, side),
    (found, wanted, span) => {
      const { force, moment, distance } = spans[span]!.part;
      return [distance, force, moment].every((most, group) => {
        const [x, y, z] = [0, 1, 2].map(
          (axis) => found[3 * group + axis]! - wanted[3 * group + axis]!,
        );
        return AutoMovieGeometryVector3.length({ x: x!, y: y!, z: z! }) <= most;
      });
    },
  );
  return lost.length ? null : curves;
}

/** The load on the second body in the world, with its changes per second. */
function readLoad(
  { mass, load, sign, rest }: ILoadPart,
  second: number,
): Readonly<Record<"point" | "force" | "moment", ReturnType<typeof readMassNumbers>>> {
  const none = { value: NONE, rate: NONE };
  if (!load)
    return { point: { value: rest ?? NONE, rate: NONE }, force: none, moment: none };
  const read = (
    numbers: Float64Array,
    factor: number,
  ): ReturnType<typeof readMassNumbers> => {
    const { value, rate } = readMassNumbers(
      numbers,
      mass.rate,
      second - mass.interval.start,
    );
    return factor === 1
      ? { value, rate }
      : {
          value: AutoMovieGeometryVector3.scale(value, factor),
          rate: AutoMovieGeometryVector3.scale(rate, factor),
        };
  };
  return {
    point: read(load.point, 1),
    force: read(load.force, sign),
    moment: load.moment ? read(load.moment, sign) : none,
  };
}

/** Whether a load presses within its tolerance of a frame at five places of each part. */
function meetsThere(parts: readonly ILoadPart[], turner: FrameTurner): boolean {
  return parts.every((part) => {
    const { load, distance, interval: { start, end } } = part;
    if (!load) return true;
    return [0, 0.25, 0.5, 0.75, 1].every((share) => {
      const second: number = share === 1 ? end : start + share * (end - start);
      const frame = turner(second, share === 1 ? "left" : "right");
      return frame !== null && AutoMovieGeometryVector3.distance(frame.at.position, readLoad(part, second).point.value) <= distance;
    });
  });
}
