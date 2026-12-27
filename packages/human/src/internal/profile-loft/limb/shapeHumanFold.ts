import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_WALL_CORNER } from "./HUMAN_WALL_CORNER";
import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { broadenHumanThigh } from "./broadenHumanThigh";
import { reachHumanHalf } from "./reachHumanHalf";
import { reachHumanOval } from "./reachHumanOval";
import { roundHumanLess } from "./roundHumanLess";
import { sizeHumanThigh } from "./sizeHumanThigh";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** Directions in degrees of the points round which the tape goes. */
const TURNS: readonly number[] = Array.from(
  { length: 42 },
  (_, i) => 360 * i / 42,
);
/** Tapes that agree this closely, in millimetres, are the same to a tailor. */
const TOLERANCE: number = 0.01;
const ROUNDS: number = 24;
/** Girth for a millimetre at one side of a round section. */
const ROUND: number = Math.PI / 2;

/**
 * Shape the section of a thigh at the fold of the buttock from the half of the hip over it.
 *
 * The hip is one section of both thighs, so a thigh is its half first: the skin of the trunk outside, and the plane
 * between the thighs inside. Outside the bone the skin runs down from the hip as it is, so it has no edge even on a heavy
 * person, whose fold lies close under the seat. Inside, where the other thigh covers it, a thigh of its own is an oval, and
 * the tape tells how much of the flat side is left. The outer side and the front go out from there (`broadenHumanThigh`),
 * and what the tape still lacks goes in at the three outer sides (`sizeHumanThigh`).
 *
 * @param seat Point of the thigh's bone at the height of the seat.
 * @param clear Way from the middle of the body to the plane at which the thigh ends.
 * @param way Way from the seat down to the fold.
 * @param girth Tape round one thigh at the fold.
 */
export function shapeHumanFold(
  trunk: IHumanLimbTube,
  seat: AutoMovieVector3Tuple,
  clear: number,
  way: number,
  girth: number,
): IHumanFold {
  const bone: IPoint = [seat[0], seat[2]];
  /** The half of the hip in a direction, and the way out to it. */
  const halfAt = (
    turn: number,
  ): { readonly out: IPoint; readonly half: number } => {
    const { out, skin, wall }: ReturnType<typeof reachHumanHalf> = reachHumanHalf(
      trunk,
      seat,
      clear,
      turn,
    );
    return {
      out: [out[0], out[2]],
      half: roundHumanLess(
        skin,
        wall,
        HUMAN_WALL_CORNER * girth / (2 * Math.PI),
      ),
    };
  };
  const halves: readonly ReturnType<typeof halfAt>[] = TURNS.map(halfAt);
  const hip: IBounds = {
    ...boundsOf(halves.map(({ out, half }) => from(bone, out, half))),
    inside: clear,
  };
  const oval = ({ out, half }: ReturnType<typeof halfAt>) => ({
    out,
    half,
    radius: reachHumanOval(hip, bone, out),
    weight: U.smoothstepBetween(0, 1, -out[0] * half / (bone[0] - clear)),
  });
  const rays = halves.map(oval);
  /** Skin at the size of the hip. Outside the bone it is that of the hip. @param flat 1 for the half of the hip at the plane and 0 for the oval. */
  const skinAt = (flat: number) => (
    { out, half, radius, weight }: ReturnType<typeof oval>,
  ): IPoint => {
    const round: number = (1 - flat) * weight;
    return from(bone, out, (1 - round) * half + round * radius);
  };
  // Keep the raw section while the fit moves its bounds. Each trial of
  // the rear extent still needs its own scaled points and tape.
  const section = (flat: number) => {
    const points: IPoint[] = rays.map(skinAt(flat));
    const own: IBounds = boundsOf(points);
    const fitTo = (to: IBounds) => {
      const inner: number = (bone[0] - to.inside) / (bone[0] - own.inside);
      const outer: number = (to.outside - bone[0]) / (own.outside - bone[0]);
      const deep: number = (to.front - bone[1]) / (own.front - bone[1]);
      const low: number = (bone[1] - to.back) / (bone[1] - own.back);
      return ([left, ahead]: IPoint): IPoint => [
        bone[0] + (left < bone[0] ? inner : outer) * (left - bone[0]),
        bone[1] + (ahead > bone[1] ? deep : low) * (ahead - bone[1]),
      ];
    };
    const bounds: IBounds = { ...own, inside: clear };
    const lessWith = (to: IBounds): number => tapeHumanPoints(points.map(fitTo(to))) -
      girth;
    return { flat, points, bounds, fitTo, lessWith, excess: lessWith(bounds) };
  };
  const out: ReturnType<typeof broadenHumanThigh> = broadenHumanThigh(
    hip.outside,
    clear,
    way,
    girth,
  );
  // What the side and the front go out makes the tape longer, and the inner side takes that first.
  const { flat, points, bounds: own, fitTo, lessWith, excess } = flattenSection(
    section,
    ROUND * (out.side + out.front),
  );
  const [side, fore, aft]: readonly [number, number, number] = sizeHumanThigh(
    out,
    excess,
  );
  let to: IBounds = {
    inside: clear,
    outside: own.outside - side,
    front: own.front - fore,
    back: own.back + aft,
  };
  for (let round: number = 0; round < ROUNDS; ++round) {
    const less: number = lessWith(to);
    if (Math.abs(less) < TOLERANCE) break;
    to = { ...to, back: to.back + less / ROUND };
  }
  const fit: ReturnType<typeof fitTo> = fitTo(to);
  const at = (turn: number): IPoint => {
    const index: number = Math.round(turn * TURNS.length / 360);
    return fit(
      TURNS[index] === turn ? points[index]! : skinAt(flat)(oval(halfAt(turn))),
    );
  };
  return {
    clear,
    outside: to.outside,
    front: to.front,
    back: to.back,
    flat,
    seat: { ...hip, flat: 1 },
    at,
  };
}
type IPoint = readonly [left: number, ahead: number];

/** The farthest points of a section. */
type IBounds = Parameters<typeof reachHumanOval>[0];

function from([left, ahead]: IPoint, out: IPoint, way: number): IPoint {
  return [left + way * out[0], ahead + way * out[1]];
}

function boundsOf(points: readonly IPoint[]): IBounds {
  const [left, ahead]: readonly number[][] = [
    points.map((point) => point[0]),
    points.map((point) => point[1]),
  ];
  return {
    inside: Math.min(...left!),
    outside: Math.max(...left!),
    front: Math.max(...ahead!),
    back: Math.min(...ahead!),
  };
}

/** How much of the hip's half the tape leaves, which is the longer the more there is. It is found out, or the sides would take the rest. */
function flattenSection<T extends { readonly excess: number }>(
  section: (flat: number) => T,
  extra: number,
): T {
  let [low, high]: [number, number] = [0, 1];
  const full: T = section(high);
  if (full.excess + extra <= 0) return full;
  const round: T = section(low);
  if (round.excess + extra >= 0) return round;
  for (let i: number = 0; i < ROUNDS; ++i) {
    const middle: number = (low + high) / 2;
    if (section(middle).excess + extra > 0) high = middle;
    else low = middle;
  }
  return section((low + high) / 2);
}
