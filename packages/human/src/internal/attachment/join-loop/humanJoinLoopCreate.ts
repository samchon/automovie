import { AutoMovieGeometryLoftViewFullSource } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftViewFullSource,
  IAutoMovieResult,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { AutoMovieHumanJoinLoop } from "../../../generation/attachment/AutoMovieHumanJoinLoop";
import { humanSkinCutLoopShares } from "../../body-surface/skin-cut-loop/humanSkinCutLoopShares";
import { humanCalibratedValue } from "../../result/humanCalibratedValue";
import { humanResultReason } from "../../result/humanResultReason";
import { HUMAN_JOIN_LOOP_PHASES } from "./HUMAN_JOIN_LOOP_PHASES";
import { HUMAN_JOIN_LOOP_REACH } from "./HUMAN_JOIN_LOOP_REACH";
import { HUMAN_JOIN_LOOP_STEP_MM } from "./HUMAN_JOIN_LOOP_STEP_MM";
import { humanJoinLoopAddress } from "./humanJoinLoopAddress";

/**
 * Generate the contact of a part on a host.
 *
 * @param host The host's complete source; every point of the part's cut stands inside its path's radius of curvature.
 * @param part The part's complete source on the stored side (+Z), carried inward past the surface.
 * @param count The join's column count: the loop's shares.
 * @param side The dividing surface, mm: positive on the part's side, zero on it.
 */
export function humanJoinLoopCreate(
  host: IAutoMovieViewPart,
  part: IAutoMovieViewPart,
  count: number,
  side: (p: readonly number[]) => number,
): AutoMovieHumanJoinLoop.IContact {
  const [onto, from]: IAutoMovieLoftViewFullSource.IReader[] = [
    humanCalibratedValue(AutoMovieGeometryLoftViewFullSource.create(host)),
    humanCalibratedValue(AutoMovieGeometryLoftViewFullSource.create(part)),
  ];

  function chart(p: readonly number[], guess: number): [number, number] {
    return humanJoinLoopAddress(host, onto!.domain, p, guess);
  }

  // The part's skin cut by the surface: on each station line, the one place the line passes from the host's side to the part's.
  const stations: number[] = Array.from({ length: HUMAN_JOIN_LOOP_PHASES }, (
    _: unknown,
    j: number,
  ): number => {
    const phase: number = (2 * Math.PI * j) / HUMAN_JOIN_LOOP_PHASES;
    function at(s: number): number {
      return side(humanCalibratedValue(from!.point(s, phase)));
    }
    const crossings: number[] = [];
    let previous: number = at(from!.domain[0]);
    for (
      let s: number = from!.domain[0] + HUMAN_JOIN_LOOP_STEP_MM;
      s <= from!.domain[1];
      s += HUMAN_JOIN_LOOP_STEP_MM
    ) {
      const d: number = at(s);
      if (previous < 0 !== d < 0) {
        let [lo, hi]: [number, number] = [s - HUMAN_JOIN_LOOP_STEP_MM, s];
        for (let i: number = 0; i < 40; ++i) {
          const middle: number = (lo + hi) / 2;
          if (at(middle) < 0 === previous < 0) lo = middle;
          else hi = middle;
        }
        crossings.push((lo + hi) / 2);
      }
      previous = d;
    }
    if (crossings.length !== 1)
      throw new Error("join loop: the part's station line at phase " + phase + " rad passes the dividing surface " + crossings.length + " times, not once");
    return crossings[0]!;
  });

  // Each point's address on the host's chart, with the gap between the two skins there. The phase is unwrapped along the ring, so a
  // loop across the chart's seam keeps one centre.
  let gap: number = 0;
  const points: [number, number][] = [];
  stations.forEach((station: number, j: number): void => {
    const p: readonly number[] = humanCalibratedValue(
      from!.point(station, (2 * Math.PI * j) / HUMAN_JOIN_LOOP_PHASES),
    );
    const [s, t]: [number, number] = chart(
      p,
      points.length === 0
        ? (onto!.domain[0] + onto!.domain[1]) / 2
        : points.at(-1)![0],
    );
    const before: number = points.length === 0 ? t : points.at(-1)![1];
    const phase: number = before + Math.atan2(Math.sin(t - before), Math.cos(t - before));
    const q: readonly number[] = humanCalibratedValue(onto!.point(s, phase));
    gap = Math.max(gap, Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!));
    points.push([s, phase]);
  });
  const centre: [number, number] = [0, 1].map(
    (k: number): number => points.reduce((
      sum: number,
      p: [number, number],
    ): number => sum + p[k]!, 0) / HUMAN_JOIN_LOOP_PHASES,
  ) as [number, number];
  const semi: [number, number] = [0, 1].map((k: number): number =>
    Math.max(
      ...points.map((p: [number, number]): number => Math.abs(p[k]! - centre[k]!)),
    ),
  ) as [number, number];
  if (semi[0] <= 0 || semi[1] <= 0 || semi[1] >= Math.PI)
    throw new Error("join loop: the loop's half extents on the host's chart are " + semi.join(" mm and ") + " rad");

  // Star-shaped about the centre: the part's ring turns one way round it, once.
  const clocks: number[] = points.map((p: [number, number]): number =>
    Math.atan2((p[1] - centre[1]) / semi[1], (p[0] - centre[0]) / semi[0]),
  );
  const steps: number[] = clocks.map((clock: number, j: number): number => {
    const d: number = clock - clocks[(j + HUMAN_JOIN_LOOP_PHASES - 1) % HUMAN_JOIN_LOOP_PHASES]!;
    return Math.atan2(Math.sin(d), Math.cos(d));
  });
  const turn: number = steps.reduce(
    (sum: number, d: number): number => sum + d,
    0,
  );
  const back: number = steps.filter(
    (d: number): boolean => Math.sign(turn) * d <= 0,
  ).length;
  if (Math.abs(Math.abs(turn) - 2 * Math.PI) > 1e-6 || back > 0)
    throw new Error("join loop: the loop is not star-shaped about its centre on the host's chart (" + back + " of " + HUMAN_JOIN_LOOP_PHASES + " steps turn back)");

  // The host's own skin cut by the same surface, along each column's ray from the centre.
  const shapeResult: IAutoMovieResult<number[], IAutoMovieGeometryError, null> = humanSkinCutLoopShares({
    point: (u: number, v: number): AutoMovieVector3Tuple => humanCalibratedValue(onto!.point(u, v)) as AutoMovieVector3Tuple,
    centre: { u: centre[0], v: centre[1] },
    semi: { u: semi[0], v: semi[1] },
    sense: 1,
    count,
    side: (p: AutoMovieVector3Tuple): number => -side(p),
    reach: HUMAN_JOIN_LOOP_REACH,
  });
  if (!shapeResult.success)
    throw new Error("join loop: " + humanResultReason(shapeResult));
  const shape: number[] = shapeResult.value;

  // The part's ring point nearest clock 0, for the seed.
  const first: number = clocks.reduce(
    (best: number, clock: number, j: number): number => (Math.abs(clock) < Math.abs(clocks[best]!)
      ? j
      : best),
    0,
  );
  return {
    loop: {
      centre: { station: centre[0] / 1000, phase: centre[1] },
      semi: {
        stationMetres: semi[0] / 1000,
        phaseRadians: semi[1],
      },
      sense: 1,
      shape,
    },
    part: {
      station: stations[first]! / 1000,
      phase: (2 * Math.PI * first) / HUMAN_JOIN_LOOP_PHASES,
    },
    host: {
      station: (centre[0] + shape[0]! * semi[0]) / 1000,
      phase: centre[1],
    },
    gap,
    stations,
  };
}
