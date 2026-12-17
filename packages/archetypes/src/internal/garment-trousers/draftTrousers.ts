import type {
  AutoMovieHumanSide,
  IAutoMovieError,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieArchetypePattern } from "../../garment/AutoMovieArchetypePattern";
import type { AutoMovieArchetypeTrousers as Trousers } from "../../garment/AutoMovieArchetypeTrousers";
import type { ITrouserDraft } from "./ITrouserDraft";
import type { ITrouserPanel } from "./ITrouserPanel";
import type { ITrouserQuarter } from "./ITrouserQuarter";
import { trouserError } from "./trouserError";
import { trouserPanel } from "./trouserPanel";

const QUARTERS = ["frontLeft", "frontRight", "backLeft", "backRight"] as const;
export function draftTrousers(
  p: Trousers.IParams,
): IAutoMovieResult<ITrouserDraft, IAutoMovieError, null> {
  const errors: IAutoMovieError[] = [];
  function positive(path: string, value: number): boolean {
    if (Number.isFinite(value) && value > 0) return true;
    errors.push(
      trouserError(path, value, "Use a positive finite measurement."),
    );
    return false;
  }
  function finite(path: string, value: number): void {
    if (!Number.isFinite(value))
      errors.push(trouserError(path, value, "Use a finite signed length."));
  }
  if (p.density !== undefined && !(p.density > 0 && Number.isFinite(p.density)))
    errors.push(trouserError("density", p.density, "Use positive finite kilograms per square metre."));
  const heights: boolean = [positive("rise", p.rise), positive("depth", p.depth), positive("band", p.band)]
    .every(Boolean);
  for (const name of QUARTERS) {
    positive(`waist.${name}`, p.waist[name]);
    positive(`seat.${name}`, p.seat[name]);
    finite(`waistEase.${name}`, p.waistEase[name]);
    finite(`seatEase.${name}`, p.seatEase[name]);
  }
  for (const [i, level] of p.levels.entries()) {
    const above: number = p.levels[i - 1]?.drop ?? 0;
    if (
      !(Number.isFinite(level.drop) &&
      level.drop > above &&
      !(heights &&
      level.drop >= p.depth))
    )
      errors.push(trouserError(`levels[${i}].drop`, level.drop,
        "Measure each level below the previous one and above the full seat."));
    for (const name of QUARTERS) {
      positive(`levels[${i}].arcs.${name}`, level.arcs[name]);
      finite(`levels[${i}].ease.${name}`, level.ease[name]);
    }
  }
  for (const [i, dart] of p.darts.entries()) {
    if (
      !QUARTERS.includes(dart.quarter) ||
      p.darts.findIndex((d) => d.quarter === dart.quarter) !== i
    )
      errors.push(trouserError(`darts[${i}].quarter`, dart.quarter, "Name each quarter at most once."));
    const intake: boolean = positive(`darts[${i}].intake`, dart.intake);
    if (
      positive(`darts[${i}].depth`, dart.depth) &&
      heights &&
      !(dart.depth <
      p.depth)
    )
      errors.push(trouserError(`darts[${i}].depth`, dart.depth, "Place the apex above the full seat."));
    if (
      !(Number.isFinite(dart.centre) &&
      (!intake ||
      dart.centre > dart.intake / 2))
    )
      errors.push(trouserError(`darts[${i}].centre`, dart.centre, "Keep the inner leg outside the centre seam."));
  }
  for (const face of ["front", "back"] as const) {
    positive(`crotch.${face}`, p.crotch[face]);
    finite(`crotchEase.${face}`, p.crotchEase[face]);
    if (!(Number.isFinite(p.centre[face]) && p.centre[face] >= 0))
      errors.push(trouserError(`centre.${face}`, p.centre[face], "Use a finite nonnegative centre take-up."));
  }
  for (const key of ["seam", "waist", "hem"] as const)
    if (!(Number.isFinite(p.allowance[key]) && p.allowance[key] >= 0))
      errors.push(trouserError(`allowance.${key}`, p.allowance[key], "Use a finite nonnegative allowance."));
  if (!(Number.isInteger(p.segments) && p.segments >= 4 && p.segments <= 64))
    errors.push(trouserError("segments", p.segments, "Use 4 to 64 segments per half leg."));
  if (heights && !(p.band < p.depth && p.depth < p.rise))
    errors.push(trouserError("depth", p.depth, "Place the full seat between the waistband and the fork."));
  for (const side of ["left", "right"] as const) {
    const leg: Trousers.ILeg = p[side];
    for (
      const key of
      ["thigh", "ease", "knee", "kneeGirth", "hem", "passage", "inseam"] as const
    )
      positive(`${side}.${key}`, leg[key]);
  }
  if (errors.length) return { success: false, value: null, errors };

  const waist = (q: Quarter): number => p.waist[q] + p.waistEase[q];
  const seat = (q: Quarter): number => p.seat[q] + p.seatEase[q];
  for (const q of QUARTERS) {
    if (!(waist(q) >
      0))
      errors.push(trouserError(`waistEase.${q}`, p.waistEase[q], "Leave a positive sewn waist arc."));
    if (!(seat(q) >
      0))
      errors.push(trouserError(`seatEase.${q}`, p.seatEase[q], "Leave a positive seat arc."));
    for (const [i, level] of p.levels.entries())
      if (!(level.arcs[q] + level.ease[q] > 0))
        errors.push(trouserError(`levels[${i}].ease.${q}`, level.ease[q], "Leave a positive finished arc."));
  }
  // A curve point at parameter t is (tip t², h (1 - t)²). The rows through
  // it are equally spaced in height, at 1 - t = √(1 - k/n), so no strip
  // under the fork is much thinner than its columns are wide. Each chord's
  // length is convex and increasing in the tip, so Newton's method from
  // a point at or above the root decreases monotonically onto it.
  const h: number = p.rise - p.depth;
  const tips: Record<"front" | "back", number> = { front: 0, back: 0 };
  for (const face of ["front", "back"] as const) {
    const target: number = p.crotch[face] + p.crotchEase[face] -
      Math.hypot(p.depth, p.centre[face]);
    if (!(target > h)) {
      errors.push(
        trouserError(
          `crotch.${face}`,
          p.crotch[face],
          "The crotch arc must exceed the straight centre drop to reach a fork extension.",
        ),
      );
      continue;
    }
    const chords: [number, number][] = [];
    for (let k: number = 0; k < p.segments; ++k) {
      const s: number = 1 - Math.sqrt(1 - k / p.segments);
      const t: number = 1 - Math.sqrt(1 - (k + 1) / p.segments);
      chords.push([t * t - s * s, h / p.segments]);
    }
    let tip: number = target;
    for (let i: number = 0; i < 64; ++i) {
      let length: number = 0;
      let slope: number = 0;
      for (const [a, b] of chords) {
        const chord: number = Math.hypot(tip * a, b);
        length += chord;
        if (chord > 0) slope += tip * a * a / chord;
      }
      const next: number = tip - (length - target) / slope;
      if (!(next < tip) || !(next > 0)) break;
      tip = next;
    }
    tips[face] = tip;
  }
  if (errors.length) return { success: false, value: null, errors };

  // One row set above the seat for all four quarters, so each row index is
  // one body level when the panels are placed together.
  const drops: number[] = [...new Set([0, p.band, ...p.levels.map((level) => level.drop),
    ...p.darts.map((dart) => dart.depth)])].sort((
      a: number,
      b: number,
    ): number => a - b);
  const quarters: ITrouserPanel[] = [];
  const seams: IAutoMovieGarmentSeam[] = [];
  const forks: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  function join(id: string, edge: string, a: string, b: string): void {
    seams.push({
      id,
      a: [{ panel: a, edge, from: 0, to: 1 }],
      b: [{ panel: b, edge, from: 1, to: 0 }],
    });
  }
  for (const side of ["left", "right"] as const) {
    const leg: Trousers.ILeg = p[side];
    const front = side === "left" ? "frontLeft" : "frontRight";
    const back = side === "left" ? "backLeft" : "backRight";
    // Keep the side seam on the seat quadrant boundary. Moving it by s at a
    // drop above the seat runs the outseam seat - centre - (arc ± s) - open
    // on either face, where the centre line has its own inset and an open
    // dart its own run at that drop. Equal runs give 2s as the difference of
    // the unshifted runs, so every outseam segment between consecutive
    // vertices agrees as well. A dart apex between measured levels takes the
    // linear arc there, the same arc the straight seams give.
    const vertices: [string, number][] = [["waist", 0], ...p.levels.map(
      (level, i: number): [string, number] => [`levels[${i}].arcs`, level.drop])];
    for (const [i, dart] of p.darts.entries())
      if (
        (dart.quarter === front ||
        dart.quarter === back) &&
        !vertices.some((
        [, drop],
      ) => drop === dart.depth)
      )
        vertices.push([`darts[${i}].depth`, dart.depth]);
    vertices.sort((a, b): number => a[1] - b[1]);
    const knots = (q: Quarter): [number, number][] => [
      [0, waist(q)],
      ...p.levels.map((level): [number, number] => [level.drop, level.arcs[q] + level.ease[q]]),
      [p.depth, seat(q)],
    ];
    const arc = (q: Quarter, drop: number): number => {
      const curve: [number, number][] = knots(q);
      const j: number = curve.findIndex(
        (_, i: number): boolean => drop <= curve[i + 1]![0],
      );
      const [[a, u], [b, v]] = [curve[j]!, curve[j + 1]!];
      return drop === a ? u : u + (v - u) * (drop - a) / (b - a);
    };
    const open = (q: Quarter, drop: number): number => {
      const dart: Trousers.IDart | undefined = p.darts.find(
        (d) => d.quarter === q,
      );
      return dart && drop < dart.depth
        ? dart.intake * (1 - drop / dart.depth)
        : 0;
    };
    const outlines: Record<"front" | "back", { drop: number; width: number }[]> = {
      front: [],
      back: [],
    };
    let shifted: boolean = true;
    for (const [path, drop] of vertices) {
      const run = (face: "front" | "back", q: Quarter): number =>
        seat(q) -
          p.centre[face] * (1 -
          drop / p.depth) -
          arc(q, drop) -
          open(q, drop);
      const shift: number = (run("front", front) - run("back", back)) / 2;
      outlines.front.push({
        drop,
        width: arc(front, drop) + shift + open(front, drop),
      });
      outlines.back.push({
        drop,
        width: arc(back, drop) - shift + open(back, drop),
      });
      if (!(arc(front, drop) + shift > 0 && arc(back, drop) - shift > 0)) {
        errors.push(
          trouserError(
            path.startsWith("darts")
              ? path
              : `${path}.${shift > 0 ? back : front}`,
            shift,
            "The side seam shift that equalises both outseams consumes a quarter at this level.",
          ),
        );
        shifted = false;
      }
    }
    // Both legs stay inside the drafted quarter at every vertex down to
    // the apex. Between vertices every edge is straight, so that suffices.
    for (const [i, dart] of p.darts.entries()) {
      const face = dart.quarter === front
        ? "front"
        : dart.quarter === back
          ? "back"
          : null;
      if (face === null || !shifted) continue;
      const axis: number = p.centre[face] + dart.centre;
      if (outlines[face].some(({ drop, width }): boolean => drop <= dart.depth &&
          !(axis + open(dart.quarter, drop) / 2 < p.centre[face] * (1 - drop / p.depth) + width))) {
        errors.push(
          trouserError(
            `darts[${i}].centre`,
            dart.centre,
            "Keep both dart legs inside the quarter.",
          ),
        );
        shifted = false;
      }
    }
    if (!shifted) continue;
    const frontFork: number = seat(front) + tips.front;
    const backFork: number = seat(back) + tips.back;
    const girth: number = frontFork + backFork;
    forks[side] = girth;
    if (!(girth >= leg.thigh + leg.ease)) {
      errors.push(
        trouserError(
          `${side}.thigh`,
          leg.thigh,
          "The seat arcs and crotch extensions leave less than the thigh and its ease at the fork.",
        ),
      );
      continue;
    }
    const legs: { drop: number; inset: number }[] = [];
    const sections: [number, number][] = leg.knee < leg.inseam
      ? [
          [leg.knee, leg.kneeGirth + leg.ease],
          [leg.inseam, leg.hem],
        ]
      : [[leg.inseam, leg.hem]];
    for (const [drop, finished] of sections) {
      // Equal insets keep the inseam and outseam runs alike on both faces.
      const inset: number = (girth - finished) / 4;
      if (!(frontFork - 2 * inset > 0 && backFork - 2 * inset > 0)) {
        errors.push(
          trouserError(
            `${side}.${drop === leg.knee ? "kneeGirth" : "hem"}`,
            finished,
            "The taper consumes a front or back leg panel.",
          ),
        );
        break;
      }
      legs.push({ drop, inset });
    }
    // Each face spans its hem width with N chords. A chord's distance from
    // the axis is the radius times the cosine of half its angle, and the
    // wider face has the larger angle.
    const last = legs.at(-1);
    if (last && legs.length === sections.length) {
      const wider: number = Math.max(frontFork, backFork) - 2 * last.inset;
      if (
        leg.hem * Math.cos(Math.PI * wider / (leg.hem * p.segments)) <
        leg.passage
      )
        errors.push(trouserError(`${side}.hem`, leg.hem, "Widen the opening or add segments to pass the foot."));
    }
    const cut = (face: "front" | "back", q: Quarter): ITrouserQuarter => {
      const dart: Trousers.IDart | undefined = p.darts.find(
        (d) => d.quarter === q,
      );
      return {
        centre: p.centre[face],
        outline: outlines[face],
        seat: seat(q),
        tip: -tips[face],
        legs,
        dart: dart
          ? {
              axis: p.centre[face] + dart.centre,
              intake: dart.intake,
              depth: dart.depth,
            }
          : null,
      };
    };
    quarters.push(trouserPanel(p, side, 1, cut("front", front), drops));
    quarters.push(trouserPanel(p, side, -1, cut("back", back), drops));
    for (const edge of ["inseam", "outseam"])
      join(`${side}.${edge}`, edge, side + "Front", side + "Back");
  }
  if (errors.length) return { success: false, value: null, errors };
  for (const face of ["Front", "Back"])
    join(face + "Rise", "rise", "left" + face, "right" + face);
  const pattern: IAutoMovieGarmentPattern = {
    panels: quarters.map(({ id, grain, edges, darts }) => ({
      id,
      grain,
      edges,
      ...(darts ? { darts } : {}),
    })),
  };
  const checked: ReturnType<typeof AutoMovieArchetypePattern.validate> = AutoMovieArchetypePattern.validate(
    pattern,
  );
  return checked.success
    ? { success: true, value: { pattern, seams, quarters, forks } }
    : checked;
}

type Quarter = typeof QUARTERS[number];
