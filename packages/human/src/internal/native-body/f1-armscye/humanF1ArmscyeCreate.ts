import { AutoMovieEngineLoftViewFullSource } from "@automovie/engine";
import type { IAutoMovieLoftSectionFrame, IAutoMovieLoftViewFullSource, IAutoMovieViewPart } from "@automovie/interface";
import type { AutoMovieHumanF1Armscye } from "../../../generation/AutoMovieHumanF1Armscye";
import { HUMAN_F1_ARMSCYE_NEAR_MM } from "./HUMAN_F1_ARMSCYE_NEAR_MM";
import { HUMAN_F1_ARMSCYE_RING_MM } from "./HUMAN_F1_ARMSCYE_RING_MM";
import { humanJoinLoopCreate } from "../../attachment/join-loop/humanJoinLoopCreate";


type IContact = AutoMovieHumanF1Armscye.IContact;

type IRule = AutoMovieHumanF1Armscye.IRule;

/**
 * Generate the contact of an arm on a trunk.
 *
 * @param trunk The trunk's complete source, level sections on a straight path.
 * @param arm The arm's complete source on the stored side (+Z), carried inward to at least `RING_MM - NEAR_MM`.
 * @param count The join's column count: the loop's shares.
 * @param rule How the contact is sought; absent, about the arm's ring `RING_MM` within `NEAR_MM`.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Inside or outside the trunk is read in the trunk's own chart (a level section about a straight path: a point's station is its height along the path and its phase its polar angle); the crossing nearest the ring is bracketed outward from the ring in quarter millimetres and bisected; the station is faired round the arm's phase; each loop point is the trunk's own skin at the arm point's chart address; the shares are the loop's polar radii about its centroid in the chart normalized by its half extents.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Read, fair, drop on the trunk, write as shares.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No stored loop, landmark or person enters; a trunk that is not straight and level, an arm not carried far enough and a loop that is not star-shaped about its centre in the chart are refused with their numbers.
 * @evidence contracts/development/implementation.md#efficient-algorithms 360 phases, each at most 64 bracket reads and 40 bisections of two source points; no loft and no mesh.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Both source readers are prepared once and serve every read.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns plain numbers; the readers die with the call.
 * @evidence contracts/development/common.md#meaningful-documentation States the inputs' premises, the units and each refusal.
 */
export function humanF1ArmscyeCreate(trunk: IAutoMovieViewPart, arm: IAutoMovieViewPart, count: number, rule: IRule = {
  type: "ring",
  ring: HUMAN_F1_ARMSCYE_RING_MM,
  near: HUMAN_F1_ARMSCYE_NEAR_MM,
}): IContact {
  // By the dividing surface the loop is both skins cut by it, which is one generator for every part on a host's side.
  if (rule.type === "surface") return humanJoinLoopCreate(trunk, arm, count, rule.side);
  const [host, part]: IAutoMovieLoftViewFullSource.IReader[] = [
    AutoMovieEngineLoftViewFullSource.create(trunk),
    AutoMovieEngineLoftViewFullSource.create(arm),
  ];
  if (rule.type === "ring" && part!.domain[0] > rule.ring - rule.near)
    throw new Error("armscye: the arm's face starts at " + part!.domain[0] + " mm, past the contact's reach");
  function sub(a: readonly number[], b: readonly number[]): V {
    return [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
  }
  function dot(a: readonly number[], b: readonly number[]): number {
    return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  }

  // The trunk's chart of a world point: its path is straight and its frame constant, which is checked at both ends of its domain.
  const [foot, head]: IAutoMovieLoftSectionFrame[] = [
    trunk.axis.at(host!.domain[0]),
    trunk.axis.at(host!.domain[1]),
  ];
  const along: V = sub(head!.origin, foot!.origin);
  const length: number = Math.hypot(along[0], along[1], along[2]);
  const tangent: V = [
    along[0] / length,
    along[1] / length,
    along[2] / length,
  ];
  if (Math.abs(length - (host!.domain[1] - host!.domain[0])) > 1e-6 || Math.hypot(...sub(head!.u, foot!.u)) > 1e-9 || Math.abs(dot(tangent, foot!.u)) > 1e-9)
    throw new Error("armscye: the trunk's path is not straight with level sections");
  function chart(p: readonly number[]): [number, number, number] {
    const q: V = sub(p, foot!.origin);
    return [
      host!.domain[0] + dot(q, tangent),
      Math.atan2(dot(q, foot!.v), dot(q, foot!.u)),
      Math.hypot(dot(q, foot!.u), dot(q, foot!.v)),
    ];
  }
  function skin(station: number, phase: number): number {
    const q: V = sub(
      host!.point(station, phase),
      trunk.axis.at(station).origin,
    );
    return Math.hypot(dot(q, foot!.u), dot(q, foot!.v));
  }

  // How far inside the trunk's skin a point stands, mm, measured along the trunk's own radius; outside the trunk's stations, outside.
  function depth(p: readonly number[]): number {
    const [station, phase, radius]: [number, number, number] = chart(p);
    return station < host!.domain[0] || station > host!.domain[1]
      ? -radius
      : skin(station, phase) - radius;
  }

  // An arm whose path leaves the trunk obliquely has no ring beside the armscye: its contact is the station past which each
  // station line stays outside the trunk, the last leaving within `outermost` mm of the face's start. A phase without one takes its
  // nearest neighbour's.
  function last(outermost: number): number[] {
    const from: number = part!.domain[0];
    // Null where the phase's face never leaves the trunk within reach.
    const found: (number | null)[] = Array.from({ length: PHASES }, (_: unknown, j: number): number | null => {
      const phase: number = (2 * Math.PI * j) / PHASES;
      function at(s: number): number {
        return depth(part!.point(s, phase));
      }
      let station: number | null = null;
      let previous: number = at(from);
      for (let s: number = from + 0.5; s <= from + outermost; s += 0.5) {
        const d: number = at(s);
        if (previous > 0 && d <= 0) {
          let [lo, hi]: [number, number] = [s - 0.5, s];
          for (let i: number = 0; i < 40; ++i) {
            const middle: number = (lo + hi) / 2;
            if (at(middle) > 0) lo = middle;
            else hi = middle;
          }
          station = (lo + hi) / 2;
        }
        previous = d;
      }
      return station;
    });
    if (found.every((s: number | null): boolean => s === null)) throw new Error("armscye: the arm's face never leaves the trunk within " + outermost + " mm");
    return found.map((_: number | null, j: number): number => {
      for (let d: number = 0; d < PHASES; ++d)
        for (const k of [j + d, j - d]) {
          const near: number | null = found[(k + PHASES) % PHASES]!;
          if (near !== null) return near;
        }
      // Unreachable: at least one phase holds a station.
      throw new Error("armscye: no phase holds a station");
    });
  }

  // The crossing nearest the ring at each arm phase, or the ring.
  function around(ring: number, near: number): number[] {
    return Array.from({ length: PHASES }, (_: unknown, j: number): number => {
      const phase: number = (2 * Math.PI * j) / PHASES;
      function at(s: number): number {
        return depth(part!.point(s, phase));
      }
      for (let step: number = 0.25; step <= near; step += 0.25)
        for (const s of [ring - step, ring + step]) {
          let [lo, hi]: [number, number] = s < ring ? [s, s + 0.25] : [s - 0.25, s];
          if (at(lo) * at(hi) > 0) continue;
          for (let i: number = 0; i < 40; ++i) {
            const middle: number = (lo + hi) / 2;
            if (at(lo) * at(middle) <= 0) hi = middle;
            else lo = middle;
          }
          return (lo + hi) / 2;
        }
      return ring;
    });
  }
  const raw: number[] = rule.type === "outermost"
    ? last(rule.within)
    : around(rule.ring, rule.near);

  // Faired round the arm's phase by a periodic Gaussian.
  const reach: number = Math.ceil((3 * FAIR_RAD * PHASES) / (2 * Math.PI));
  const stations: number[] = raw.map((_: number, j: number): number => {
    let [sum, total]: [number, number] = [0, 0];
    for (let d: number = -reach; d <= reach; ++d) {
      const weight: number = Math.exp(
        -(((2 * Math.PI * d) / PHASES / FAIR_RAD) ** 2) / 2,
      );
      sum += weight * raw[(j + d + PHASES) % PHASES]!;
      total += weight;
    }
    return sum / total;
  });

  // Each loop point dropped on the trunk's skin at the arm point's chart address, with the gap between the two skins there.
  let gap: number = 0;
  const points: [number, number][] = stations.map(
    (station: number, j: number): [number, number] => {
      const p: readonly number[] = part!.point(
        station,
        (2 * Math.PI * j) / PHASES,
      );
      const [s, t]: [number, number, number] = chart(p);
      const q: readonly number[] = host!.point(s, t);
      gap = Math.max(gap, Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!));
      return [s, t];
    },
  );

  // The ellipse about the loop's centroid on its half extents, and the loop's share of it at each clock.
  const centre: [number, number] = [0, 1].map(
    (k: number): number => points.reduce((sum: number, p: [number, number]): number => sum + p[k]!, 0) / PHASES,
  ) as [number, number];
  const semi: [number, number] = [0, 1].map((k: number): number =>
    Math.max(
      ...points.map((p: [number, number]): number => Math.abs(p[k]! - centre[k]!)),
    ),
  ) as [number, number];
  if (semi[0] <= 0 || semi[1] <= 0 || semi[1] >= Math.PI) throw new Error("armscye: the loop's half extents on the trunk's chart are " + semi.join(" mm and ") + " rad");
  const polar: ICreatePolarItem[] = points.map(
    (p: [number, number], j: number): { clock: number; share: number; j: number } => {
      const [x, y]: [number, number] = [
        (p[0] - centre[0]) / semi[0],
        (p[1] - centre[1]) / semi[1],
      ];
      return { clock: Math.atan2(y, x), share: Math.hypot(x, y), j };
    },
  );

  // Star-shaped about the centre: the clock turns one way all round, once.
  const turn: number = polar.reduce(
    (sum: number, p: { clock: number }, j: number): number => {
      const d: number = p.clock - polar[(j + PHASES - 1) % PHASES]!.clock;
      return sum + Math.atan2(Math.sin(d), Math.cos(d));
    },
    0,
  );
  const way: number = turn > 0 ? 1 : -1;
  const back: number = polar.filter(
    (p: { clock: number }, j: number): boolean => {
      const d: number = p.clock - polar[(j + PHASES - 1) % PHASES]!.clock;
      return way * Math.atan2(Math.sin(d), Math.cos(d)) <= 0;
    },
  ).length;

  // The stored side's loop is written with the phase rising at clock pi / 2, as the trunk's other loops on that side are; its twin is
  // this loop with its centre's phase and its sense negated.
  const sense: 1 | -1 = 1;
  if (Math.abs(Math.abs(turn) - 2 * Math.PI) > 1e-6 || back > 0)
    throw new Error("armscye: the loop is not star-shaped about its centre on the trunk's chart (" + back + " of " + PHASES + " steps turn back)");

  // The share at each column's clock, read between the two loop points either side of it.
  const sorted: ICreateSortedItem[] = polar
    .map((p: { clock: number; share: number; j: number }): { clock: number; share: number; j: number } => ({ ...p, clock: ((sense * p.clock) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) }))
    .sort((a: { clock: number }, b: { clock: number }): number => a.clock - b.clock);
  function at(clock: number): ICreateAtResult {
    const k: number = sorted.findIndex(
      (p: { clock: number }): boolean => p.clock >= clock,
    );
    const [a, b] = [
      sorted[(k <= 0 ? sorted.length : k) - 1]!,
      sorted[k < 0 ? 0 : k]!,
    ];
    const span: number = ((b.clock - a.clock) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    const share: number = span === 0
      ? a.share
      : a.share + ((b.share - a.share) * (((clock - a.clock) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI))) / span;
    return { share, j: b.j };
  }
  const shape: number[] = Array.from(
    { length: count },
    (_: unknown, k: number): number => at((2 * Math.PI * k) / count).share,
  );
  const first: ICreateFirst = at(0);
  return {
    loop: {
      centre: { station: centre[0] / 1000, phase: centre[1] },
      semi: {
        stationMetres: semi[0] / 1000,
        phaseRadians: semi[1],
      },
      sense,
      shape,
    },
    part: {
      station: stations[first.j]! / 1000,
      phase: (2 * Math.PI * first.j) / PHASES,
    },
    host: {
      station: (centre[0] + first.share * semi[0]) / 1000,
      phase: centre[1],
    },
    gap,
    stations,
  };
}

/**
 * Arm phases the contact is read at.
 */
const PHASES: number = 360;

/**
 * The width, radians of the arm's phase, of the periodic Gaussian the contact's station is averaged by. Over the cap the two skins
 * cross wherever their half-millimetre weave happens to change sign, so the raw crossing station jitters by up to 7 mm between
 * neighbouring phases while both skins stay within that weave of each other; averaged over 15 degrees the loop runs fair and stays in
 * the weave.
 */
const FAIR_RAD: number = (15 * Math.PI) / 180;

type V = [number, number, number];

interface ICreatePolarItem {
  clock: number;
  share: number;
  j: number;
}

interface ICreateSortedItem {
  clock: number;
  share: number;
  j: number;
}

interface ICreateAtResult {
  share: number;
  j: number;
}

interface ICreateFirst {
  share: number;
  j: number;
}
