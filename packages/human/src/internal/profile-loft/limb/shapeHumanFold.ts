import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_WALL_CORNER } from "./HUMAN_WALL_CORNER";
import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { broadenHumanThigh } from "./broadenHumanThigh";
import { reachHumanHalf } from "./reachHumanHalf";
import { reachHumanOval } from "./reachHumanOval";
import { roundHumanLess } from "./roundHumanLess";
import { runHumanFold } from "./runHumanFold";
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
 * The hip's half passes into the oval over this share of the way from the bone to the plane. Own: over the whole way the corner of the half
 * beside the pubis stayed in the outline as a ridge, and over a third of it the outline turned in an upright edge before the bone.
 */
const JOIN: number = 0.6;
/**
 * Share by which the sartorius and the adductors fill the thigh out of its oval between the front and the inner side. ESTIMATE for adults and
 * minors of both sexes. A plain oval fell away beside the bone, where the hip over it is level, and turned there in an upright edge.
 */
const FILL: number = 0.06;
/**
 * Share of the way in under the buttock that the back does not go where the fold has run out (`runHumanFold.RUN`). The gluteus maximus runs
 * down and outwards over the fold to the femur and the iliotibial band, so only the inner part of the back goes in under it. ESTIMATE for
 * adults and minors of both sexes. With an even share the fold crossed the whole thigh as one level step.
 */
const FREE: number = 0.4;

/**
 * Shape the section of a thigh at the fold of the buttock from the half of the hip over it.
 *
 * The hip is one section of both thighs, so a thigh is its half first: the skin of the trunk outside, and the plane
 * between the thighs inside. Outside the bone the skin runs down from the hip as it is, so it has no edge even on a heavy
 * person, whose fold lies close under the seat. Inside, where the other thigh covers it, a thigh of its own is an oval, and
 * the tape tells how much of the flat side is left. The outer side goes out from there (`broadenHumanThigh`),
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
  const level = { place: trunk.placeOf(seat) };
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
      level,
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
  /**
   * The oval goes on inside from the skin before and behind the bone. The hip stands out farther at its middle, before the pubis and
   * beside the cleft. An oval as deep as that rose from the front of the thigh to a ridge beside the groin.
   */
  const inner: IBounds = {
    ...hip,
    front: bone[1] + halfAt(90).half,
    back: bone[1] - halfAt(270).half,
  };
  const oval = ({ out, half }: ReturnType<typeof halfAt>) => ({
    out,
    half,
    radius: reachHumanOval(inner, bone, out) * fillGroin(inner, out),
    weight: U.smoothstepBetween(0, JOIN, -out[0] * half / (bone[0] - clear)),
  });
  const rays = halves.map(oval);
  /** Skin at the size of the hip. Outside the bone it is that of the hip. @param flat 1 for the half of the hip at the plane and 0 for the oval. */
  const skinAt = (flat: number) => (
    { out, half, radius, weight }: ReturnType<typeof oval>,
  ): IPoint => {
    const round: number = (1 - flat) * weight;
    return from(bone, out, (1 - round) * half + round * radius);
  };
  let trials: number = 0;
  // Keep the raw section while the fit moves its bounds. Each trial of
  // the rear extent still needs its own scaled points and tape.
  const section = (flat: number) => {
    const points: IPoint[] = rays.map(skinAt(flat));
    const own: IBounds = boundsOf(points);
    // Only the scale of the back changes through the second solve.
    const release = (left: number): number => FREE * U.smoothstepBetween(
      runHumanFold.RUN[0],
      runHumanFold.RUN[1],
      left / hip.outside,
    );
    const weights = points.map(([x, z]) => z > bone[1] ? 0 : release(x));
    const fitTo = (to: IBounds) => {
      const inner: number = (bone[0] - to.inside) / (bone[0] - own.inside);
      const outer: number = (to.outside - bone[0]) / (own.outside - bone[0]);
      const deep: number = (to.front - bone[1]) / (own.front - bone[1]);
      const low: number = (bone[1] - to.back) / (bone[1] - own.back);
      return ([left, ahead]: IPoint, index?: number): IPoint => {
        const free = index === undefined ? release(left) : weights[index]!;
        return [
          bone[0] + (left < bone[0] ? inner : outer) * (left - bone[0]),
          bone[1] +
          (ahead > bone[1] ? deep : low + free * (1 - low)) *
            (ahead - bone[1]),
        ];
      };
    };
    const bounds: IBounds = { ...own, inside: clear };
    let last: IBounds | undefined;
    let fitted: readonly IPoint[] = [];
    const fitPoints = (to: IBounds): readonly IPoint[] => {
      if (last !== to) {
        fitted = points.map(fitTo(to));
        last = to;
      }
      return fitted;
    };
    const lessWith = (to: IBounds): number => {
      ++trials;
      return tapeHumanPoints(fitPoints(to)) - girth;
    };
    return { flat, fitPoints, bounds, fitTo, lessWith, excess: lessWith(bounds) };
  };
  const out: ReturnType<typeof broadenHumanThigh> = broadenHumanThigh(
    hip.outside,
    clear,
    way,
  );
  // What the side goes out makes the tape longer, and the inner side takes that first.
  const { flat, fitPoints, bounds: own, fitTo, lessWith, excess } = flattenSection(
    section,
    ROUND * out.side,
  );
  const [side, fore, aft]: readonly [number, number, number] = sizeHumanThigh(
    out,
    excess,
  );
  // Rounding the inner corner has already taken some of the front off the
  // hip. Count it in the descent to the tape. Otherwise a short thigh can
  // recede twice, leaving the belly standing on a shelf above it. ESTIMATE:
  // the front gives up 0.54 mm per millimetre down before the
  // fold takes the rest. Start the tape solve at the same total depth.
  const carried: number = Math.max(0, Math.min(
    fore,
    hip.front - own.front + fore - 0.54 * way,
  ));
  let to: IBounds = {
    inside: clear,
    outside: own.outside - side,
    front: own.front - fore + carried,
    back: own.back + aft + carried,
  };
  // The first step goes by a round section, and each later one by what the last step took off the tape.
  let last: { readonly back: number; readonly less: number } | undefined;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const less: number = lessWith(to);
    if (Math.abs(less) < TOLERANCE) break;
    const taken: number = last ? (last.less - less) / (to.back - last.back) : ROUND;
    last = { back: to.back, less };
    to = { ...to, back: to.back + less / (taken > 0 ? taken : ROUND) };
  }
  const fitted = fitPoints(to);
  const fit: ReturnType<typeof fitTo> = fitTo(to);
  const at = (turn: number): IPoint => {
    const index: number = Math.round(turn * TURNS.length / 360);
    return TURNS[index] === turn ? fitted[index]! : fit(skinAt(flat)(oval(halfAt(turn))));
  };
  return {
    clear,
    outside: to.outside,
    front: to.front,
    back: fitted.reduce((low, point) => Math.min(low, point[1]), Infinity),
    flat,
    seat: { ...hip, flat: 1 },
    trials,
    at,
  };
}
type IPoint = readonly [left: number, ahead: number];

/** The farthest points of a section. */
type IBounds = Parameters<typeof reachHumanOval>[0];

/**
 * How far the oval stands out between its foremost and its innermost point: by the square of the sine of twice the angle, so on both axes it
 * neither changes nor turns.
 */
function fillGroin(
  { inside, outside, front, back }: IBounds,
  [across, along]: IPoint,
): number {
  if (along <= 0 || across >= 0) return 1;
  const [x, z]: IPoint = [across / (outside - inside), along / (front - back)];
  const size: number = x * x + z * z;
  return 1 + FILL * 4 * x * x * z * z / (size * size);
}

function from([left, ahead]: IPoint, out: IPoint, way: number): IPoint {
  return [left + way * out[0], ahead + way * out[1]];
}

function boundsOf(points: readonly IPoint[]): IBounds {
  let inside = Infinity;
  let outside = -Infinity;
  let front = -Infinity;
  let back = Infinity;
  for (const [x, z] of points) {
    inside = Math.min(inside, x);
    outside = Math.max(outside, x);
    front = Math.max(front, z);
    back = Math.min(back, z);
  }
  return { inside, outside, front, back };
}

/** How much of the hip's half the tape leaves, which is the longer the more there is. It is found out, or the sides would take the rest. */
function flattenSection<T extends { readonly excess: number; readonly flat: number }>(
  section: (flat: number) => T,
  extra: number,
): T {
  const full: T = section(1);
  if (full.excess + extra <= 0) return full;
  const round: T = section(0);
  if (round.excess + extra >= 0) return round;
  // The tape grows nearly evenly with the share, so a secant comes to it in a few trials.
  let own: T = round;
  const share: number = AutoMovieGeometryIllinois.root(
    (flat) => {
      own = flat === 0 ? round : flat === 1 ? full : section(flat);
      return own.excess + extra;
    },
    0,
    1,
    TOLERANCE,
    ROUNDS,
  )!;
  return own.flat === share ? own : section(share);
}
