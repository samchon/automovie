import { AutoMovieEngineLoftViewFullSource } from "@automovie/engine";
import type { IAutoMovieLoftViewFullSource, IAutoMovieResult, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanSkinCutLoop } from "../../../generation/AutoMovieHumanSkinCutLoop";
import type { AutoMovieHumanJoinLoop } from "../../../generation/AutoMovieHumanJoinLoop";

import { address } from "./address";
import type { V } from "./V";

type IContact = AutoMovieHumanJoinLoop.IContact;

export function create(host: IAutoMovieViewPart, part: IAutoMovieViewPart, count: number, side: (p: readonly number[]) => number): IContact {
  const [onto, from]: IAutoMovieLoftViewFullSource.IReader[] = [
    AutoMovieEngineLoftViewFullSource.create(host),
    AutoMovieEngineLoftViewFullSource.create(part),
  ];

  function chart(p: readonly number[], guess: number): [number, number] {
    return address(host, onto!.domain, p, guess);
  }

  // The part's skin cut by the surface: on each station line, the one place the line passes from the host's side to the part's.
  const stations: number[] = Array.from({ length: PHASES }, (_: unknown, j: number): number => {
    const phase: number = (2 * Math.PI * j) / PHASES;
    function at(s: number): number {
      return side(from!.point(s, phase));
    }
    const crossings: number[] = [];
    let previous: number = at(from!.domain[0]);
    for (let s: number = from!.domain[0] + STEP_MM; s <= from!.domain[1]; s += STEP_MM) {
      const d: number = at(s);
      if (previous < 0 !== d < 0) {
        let [lo, hi]: [number, number] = [s - STEP_MM, s];
        for (let i: number = 0; i < 40; ++i) {
          const middle: number = (lo + hi) / 2;
          if (at(middle) < 0 === previous < 0) lo = middle;
          else hi = middle;
        }
        crossings.push((lo + hi) / 2);
      }
      previous = d;
    }
    if (crossings.length !== 1) throw new Error("join loop: the part's station line at phase " + phase + " rad passes the dividing surface " + crossings.length + " times, not once");
    return crossings[0]!;
  });

  // Each point's address on the host's chart, with the gap between the two skins there. The phase is unwrapped along the ring, so a
  // loop across the chart's seam keeps one centre.
  let gap: number = 0;
  const points: [number, number][] = [];
  stations.forEach((station: number, j: number): void => {
    const p: readonly number[] = from!.point(
      station,
      (2 * Math.PI * j) / PHASES,
    );
    const [s, t]: [number, number] = chart(
      p,
      points.length === 0
        ? (onto!.domain[0] + onto!.domain[1]) / 2
        : points.at(-1)![0],
    );
    const before: number = points.length === 0 ? t : points.at(-1)![1];
    const phase: number = before + Math.atan2(Math.sin(t - before), Math.cos(t - before));
    const q: readonly number[] = onto!.point(s, phase);
    gap = Math.max(gap, Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!));
    points.push([s, phase]);
  });
  const centre: [number, number] = [0, 1].map(
    (k: number): number => points.reduce((sum: number, p: [number, number]): number => sum + p[k]!, 0) / PHASES,
  ) as [number, number];
  const semi: [number, number] = [0, 1].map((k: number): number =>
    Math.max(
      ...points.map((p: [number, number]): number => Math.abs(p[k]! - centre[k]!)),
    ),
  ) as [number, number];
  if (semi[0] <= 0 || semi[1] <= 0 || semi[1] >= Math.PI) throw new Error("join loop: the loop's half extents on the host's chart are " + semi.join(" mm and ") + " rad");

  // Star-shaped about the centre: the part's ring turns one way round it, once.
  const clocks: number[] = points.map((p: [number, number]): number =>
    Math.atan2((p[1] - centre[1]) / semi[1], (p[0] - centre[0]) / semi[0]),
  );
  const steps: number[] = clocks.map((clock: number, j: number): number => {
    const d: number = clock - clocks[(j + PHASES - 1) % PHASES]!;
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
    throw new Error("join loop: the loop is not star-shaped about its centre on the host's chart (" + back + " of " + PHASES + " steps turn back)");

  // The host's own skin cut by the same surface, along each column's ray from the centre.
  const shapeResult: IAutoMovieResult<number[]> = AutoMovieHumanSkinCutLoop.shares(
    {
      point: (u: number, v: number): V => onto!.point(u, v) as V,
      centre: { u: centre[0], v: centre[1] },
      semi: { u: semi[0], v: semi[1] },
      sense: 1,
      count,
      side: (p: V): number => -side(p),
      reach: REACH,
    },
  );
  if (!shapeResult.success) throw new Error("join loop: " + shapeResult.reason);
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
      phase: (2 * Math.PI * first) / PHASES,
    },
    host: {
      station: (centre[0] + shape[0]! * semi[0]) / 1000,
      phase: centre[1],
    },
    gap,
    stations,
  };
}

/*
 * Part phases the cut is read at: one a degree.
 */
const PHASES: number = 360;

/*
 * The step a station line is walked in before a passing is bisected, mm.
 */
const STEP_MM: number = 0.5;

/*
 * How far past the loop's half extents on the host's chart a ray is walked for its crossing, as a share: a loop inside its own box
 * lies within `sqrt(2)` of its centre, and the host's skin is read where the part's stands off it by the gap, so twice the box is
 * walked and a ray that has not crossed by then is refused.
 */
const REACH: number = 2;
