import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_WALL_CORNER } from "./HUMAN_WALL_CORNER";
import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { bendHumanThigh } from "./bendHumanThigh";
import { doubleHumanRing } from "./doubleHumanRing";
import { measureHumanThighWall } from "./measureHumanThighWall";
import { prepareHumanRing } from "./prepareHumanRing";
import { reachHumanHalf } from "./reachHumanHalf";
import { roundHumanLess } from "./roundHumanLess";
import { runHumanFold } from "./runHumanFold";

/** Two sections this far apart, in bones, tell how the skin runs on. */
const NEAR: number = 1e-3;
/**
 * Directions in which the outline of the fold is read. Every second one is a point that sized the fold (`shapeHumanFold`), and between
 * them `doubleHumanRing` leads a cubic, which reads the fold again only at the corner beside the other thigh.
 */
const RING: readonly number[] = Array.from({ length: 84 }, (_, i) => 360 * i / 84);

/**
 * Lay the skin of the thigh on the hip, whose sections both share.
 *
 * At the seat, where the tape of the hip lies, the two thighs are the two halves of the
 * trunk. Below it each one leaves its half in place and slope and has the section of the fold where
 * the tape of the thigh lies, so the buttock runs out into the thigh and neither tape reads
 * a second skin. Behind it reaches that section higher up beside the lowest point of the fold (`runHumanFold`). From there it passes into its own section. Above the seat the half goes on up, for
 * the end of the thigh to dive under.
 *
 * @param places On the leg: the greatest section of the hip, the tape of the thigh, and where on the thigh has its own skin.
 * @param plane Way from the middle of the body to the plane between the thighs at a height, `fold.clear` at the tape (`partHumanLegs`).
 */
export function layHumanThigh(
  thigh: IHumanLimbTube, trunk: IHumanLimbTube, fold: IHumanFold, [seat, tape, free]: readonly [seat: number, tape: number, free: number], plane: (
    height: number,
  ) => number,
): IHumanLimbTube {
  const planeAt = (place: number): number => plane(
    thigh.frame(place).origin[1],
  );
  // The buried ends stay apart, but a positive gap at the seat already separates them.
  // Lifting that gap to the buried minimum would move the start of the curve off its own tangent.
  const gap: number = planeAt(seat);
  const apart: number = gap > 0
    ? Math.min(gap, APART * fold.clear)
    : APART * fold.clear;
  const clearAt = (place: number): number => Math.max(apart, planeAt(place));
  /** Middle of the thigh's own section, from which its directions go. Those of the hip and the fold go from there too, or a corner of the one would pass into a side of the other. */
  const middle = (place: number): AutoMovieVector3Tuple => {
    const [left, height]: AutoMovieVector3Tuple = thigh.at(place, 90);
    return [left, height, thigh.at(place, 0)[2]];
  };
  const [left, , ahead]: AutoMovieVector3Tuple = middle(seat);
  // All bearings at a level start from the same point. Only the seat
  // and the level used for its tangent recur across the whole drawing.
  const tops = new Map<number, AutoMovieVector3Tuple>();
  const sections = new Map<number, { origin: AutoMovieVector3Tuple; place: number | null; gap: number }>();
  const half = (
    place: number,
    turn: number,
    tangent: boolean = false,
  ): AutoMovieVector3Tuple => {
    const top = place === seat ? tops.get(turn) : undefined;
    if (top) return top;
    let fixed = sections.get(place);
    if (!fixed) {
      const origin: AutoMovieVector3Tuple = [left, thigh.frame(place).origin[1], ahead];
      fixed = { origin, place: trunk.placeOf(origin), gap: place === seat ? gap : plane(origin[1]) };
      if (place === seat || place === seat - NEAR) sections.set(place, fixed);
    }
    const { origin } = fixed;
    const { out, skin, wall }: ReturnType<typeof reachHumanHalf> = reachHumanHalf(
      trunk,
      origin,
      tangent && gap > 0 ? fixed.gap : Math.max(apart, fixed.gap),
      turn,
      fixed,
    );
    const point = AutoMovieGeometrySolidVector.add(
      origin,
      AutoMovieGeometrySolidVector.scale(
        out,
        roundHumanLess(
          skin,
          wall,
          HIP_CORNER * thigh.girdle,
        ),
      ),
    );
    if (place === seat) tops.set(turn, point);
    return point;
  };
  const samples = new Map<number, AutoMovieVector3Tuple>();
  const atTape = (turn: number): AutoMovieVector3Tuple => {
    const known = samples.get(turn);
    if (known) return known;
    const point = thigh.at(tape, turn);
    samples.set(turn, point);
    return point;
  };
  // The same sample also sets the slope of the skin just beyond the tape.
  const neighbours = new Map<number, AutoMovieVector3Tuple>();
  const besideTape = (turn: number): AutoMovieVector3Tuple => {
    const known = neighbours.get(turn);
    if (known) return known;
    const point = thigh.at(tape + NEAR, turn);
    neighbours.set(turn, point);
    return point;
  };
  let meet: ReturnType<typeof prepareHumanRing>;
  const more = new Map<number, AutoMovieVector3Tuple>();
  const moreAt = (turn: number): AutoMovieVector3Tuple => {
    const known = more.get(turn);
    if (known) return known;
    const own = AutoMovieGeometrySolidVector.sub(meet(turn), atTape(turn));
    more.set(turn, own);
    return own;
  };
  // The fold holds the back only. At the front a zero derivative of the
  // displacement would impose the free thigh's slope on the hip. Use the
  // tangent of the parabola through the three fitted front points instead.
  const span = free - tape;
  const run = tape - seat;
  // The foremost column changes between the seat and the fold. Carry
  // the tangent and the release towards the outer side on each ray.
  type Slope = readonly [side: number, front: number, outside: number];
  const slopes: Map<number, Slope> = new Map();
  const slopeAt = (turn: number): Slope => {
    const known = slopes.get(turn);
    if (known) return known;
    const seam = meet(turn);
    // Where the fold begins to hold the back, the front tangent fades out.
    const loose = 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(
      0,
      runHumanFold.BACK[0],
      (ahead - seam[2]) / (ahead - fold.seat.back),
    );
    // A forward lean can put the lateral column behind the hip bone.
    // Carry its own tangent wherever the fold has released the skin.
    const front = atTape(90);
    const limit = runHumanFold.RUN[1] * (fold.scale ?? 1) * fold.seat.outside;
    const outside = seam[0] <= front[0] ? 0 : seam[0] >= limit ? 1
      : AutoMovieGeometryUnitStepOperations.smoothstepBetween(front[0], limit, seam[0]);
    if (loose === 0 && outside === 0) {
      const zero: Slope = [0, 0, 0];
      slopes.set(turn, zero);
      return zero;
    }
    const top = half(seat, turn);
    const end = thigh.at(free, turn);
    const next = besideTape(turn);
    const own = atTape(turn);
    const delta = (axis: 0 | 2): number => {
      const before = (seam[axis] - top[axis]) / run;
      const after = (end[axis] - seam[axis]) / span;
      return (before * span + after * run) / (run + span) - (next[axis] - own[axis]) / NEAR;
    };
    // Project the tangent correction onto the ray. Weighting each
    // component separately by the squared direction cosine loses
    // both cross terms and halves the radial slope at 45 degrees.
    const x = own[0] - front[0];
    const middle = atTape(0)[2];
    const z = own[2] - middle;
    const norm = x * x + z * z;
    const depth = delta(2);
    const along = outside > 0 && norm > 0 ? outside * (delta(0) * x + depth * z) / norm : 0;
    // Medially the wall sets the width. Keep the front correction
    // alone and let it die away before it reaches the held back.
    const size = front[2] - middle;
    const share = size > 0 ? Math.min(1, Math.max(0, z / size)) : 0;
    const change: Slope = [
      along * x,
      along * z + (1 - outside) * loose * share * share * depth,
      outside,
    ];
    slopes.set(turn, change);
    return change;
  };
  // All columns of this row use the same two Hermite basis functions.
  // Only the displacement and tangent are interpolated. The free thigh
  // and the side of the parting plane are read at the requested place.
  const rowAt = (place: number): IRow => {
    const { origin } = thigh.frame(place);
    const clear = Math.max(apart, plane(origin[1]));
    const t = (place - tape) / span;
    const weight = 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, t);
    // At the sides the rising fold reaches this column above the tape.
    // Continue its tangent up to that meeting. Clamping there would
    // leave the position continuous but turn the normal at the tape.
    const remaining = 1 - Math.max(0, t);
    const way = (place - tape) * remaining * remaining;
    const between = (turn: number): AutoMovieVector3Tuple => {
      const skin = place === tape ? atTape(turn) : place === tape + NEAR ? besideTape(turn) : thigh.at(place, turn);
      const point = AutoMovieGeometrySolidVector.add(skin, AutoMovieGeometrySolidVector.scale(moreAt(turn), weight));
      if (place === tape || run <= 0) return point;
      const [side, front] = slopeAt(turn);
      return [point[0] + side * way, point[1], point[2] + front * way];
    };
    return { place, clear, bone: origin[0], between };
  };
  let current: IRow | undefined;
  let atBoundary: IRow | undefined;
  let pastBoundary: IRow | undefined;
  let inmost: number = 0;
  // Only a point between the seat and the free thigh needs the outline.
  // The floor of the trunk uses the fitted clearance without any such point.
  const prepare = (): void => {
    const known = RING.map((turn) => fold.at(turn));
    const ring = [2, 4].reduce(
      (own, times) => doubleHumanRing(own, (index) => fold.at(360 * index / (times * RING.length))),
      known as ReturnType<typeof doubleHumanRing>,
    );
    const [left, height]: AutoMovieVector3Tuple = atTape(90);
    const ahead: number = atTape(0)[2];
    meet = prepareHumanRing(ring, [left, height, ahead]);
    const [x, z] = ring.reduce((least, point) => (point[0] < least[0] ? point : least));
    inmost = (AutoMovieGeometryMath.atan2(z - ahead, left - x) * 180 / Math.PI + 360) % 360;
  };
  const below = (place: number, turn: number): AutoMovieVector3Tuple => {
    // Each ray leaving the hip needs the same two rows at the fold.
    // Keep those and the current drawing row only.
    let row: IRow;
    if (place === tape) {
      atBoundary ??= rowAt(place);
      row = atBoundary;
    } else if (place === tape + NEAR) {
      pastBoundary ??= rowAt(place);
      row = pastBoundary;
    } else {
      if (current?.place !== place) current = rowAt(place);
      row = current;
    }
    const { clear, bone, between } = row;
    const point = between(turn);
    if (row.past === undefined) {
      const distance = (one: number): number =>
        clear - (one === turn ? point[0] : between(one)[0]);
      row.past = measureHumanThighWall(distance, inmost, place !== tape && place !== tape + NEAR);
    }
    const excess = Math.max(row.past, clear - point[0]);
    if (excess === 0 || point[0] >= bone) return point;
    const [own, wall]: [number, number] = [bone - point[0], bone - clear];
    // Cut off at once, only the innermost line would follow the plane out of the tape, and the skin beside it would turn there.
    const led: number = own * wall / (wall + excess);
    const cut: number = roundHumanLess(
      own,
      wall,
      Math.min(excess, HUMAN_WALL_CORNER * thigh.girdle),
    );
    return [
      bone - led - AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, LED * thigh.girdle, excess) * (cut - led),
      point[1],
      point[2],
    ];
  };
  /** The way from the seat down to the fold in one direction. */
  const ways: Map<number, IWay> = new Map();
  const wayAt = (turn: number): IWay => {
    const known: IWay | undefined = ways.get(turn);
    if (known) return known;
    const [x, , z]: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(atTape(turn), moreAt(turn));
    const { rise, held }: ReturnType<typeof runHumanFold> = runHumanFold(
      fold,
      [x, z],
      ahead,
    );
    const foot: number = tape - rise * (tape - seat);
    const [from, to]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [
      half(seat, turn),
      below(foot, turn),
    ];
    const span: number = (foot - seat) / NEAR;
    // Inside it leaves along the plane. The ends in the trunk stay apart from each other, and their upright way would open a gap below.
    const over: AutoMovieVector3Tuple = half(seat - NEAR, turn, true);
    const [leave, reach]: AutoMovieVector3Tuple[] = [
      AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(from, over), span),
      AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(below(foot + NEAR, turn), to), span),
    ];
    // The attachment holds the crease even near the cleft. Its pull
    // on the mass above it fades towards the plane between the legs.
    // ESTIMATE: it carries the full arc at the inner end of the seat support.
    const pull = held * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, runHumanFold.RUN[0], x / ((fold.scale ?? 1) * fold.seat.outside));
    const arc: ReturnType<typeof bendHumanThigh> = bendHumanThigh(
      from, to, leave!, reach!, pull, (t) => clearAt(seat + t * (foot - seat)),
    );
    // Keep the medial wall on its bounded parabolas. In depth alone
    // let the posterior arc turn smoothly even above a held crease.
    // ESTIMATE: the tightest turn uses half the distance to the nearer tape.
    const room = Math.min(arc.bend, 1 - arc.bend);
    const radius = slopeAt(turn)[2] * (1 - held) * room;
    const depth = radius + (room - radius) * held * (1 - pull / 2);
    const own: IWay = { ...arc, foot, radius, depth, pull };
    ways.set(turn, own);
    return own;
  };
  return {
    ...thigh,
    at: (place, turn) => {
      if (place >= free) return thigh.at(place, turn);
      if (place <= seat) return half(place, turn);
      if (!meet) prepare();
      if (place >= tape) return below(place, turn);
      const { foot, radius, depth, pull, bend, from, leave, to, reach, upper, lower }: IWay = wayAt(turn);
      if (place >= foot) return below(place, turn);
      const t: number = (place - seat) / (foot - seat);
      const offset: number = t - bend;
      const first = offset < 0;
      const step = first ? t : t - 1;
      let point: AutoMovieVector3Tuple;
      let extra = 0;
      if (Math.abs(offset) < depth) {
        const weight = roundWeight(offset, radius);
        point = AutoMovieGeometrySolidVector.combine([
          [1, first ? from : to],
          [step, first ? leave : reach],
          [(first ? step * step : 0) - weight, upper],
          [(first ? 0 : step * step) + weight, lower],
        ]);
        if (depth !== radius) extra = (roundWeight(offset, depth) - weight) * (lower[2] - upper[2]);
      } else point = AutoMovieGeometrySolidVector.combine([
        [1, first ? from : to],
        [step, first ? leave : reach],
        [step * step, first ? upper : lower],
      ]);
      if (pull === 0 && extra === 0) return point;
      // ESTIMATE: moderate posterior fullness over the lower buttock so
      // the gluteal fold rounds smoothly into the thigh without a shelf.
      // Both end tangents and the curvature at the fold survive.
      const z = point[2] + extra;
      const rest = 1 - t;
      const arch = 5 * pull * t * t * rest * rest * rest;
      return [point[0], point[1], z + arch * (from[2] - z)];
    },
  };
}

// At a distance d from the common tangent the two parabolas differ
// by (lower - upper) d². The quintic matching position, slope and
// curvature at ±radius adds this multiple of the difference in coefficients.
function roundWeight(offset: number, radius: number): number {
  if (Math.abs(offset) >= radius) return 0;
  const u = Math.abs(offset) / radius;
  const rest = 1 - u;
  return offset * radius * (3 + u) * rest * rest * rest / 16;
}

/**
 * At the seat the half of the hip passes this round, as a share of the thigh's mean radius, into the plane beside the other thigh.
 *
 * The trunk covers that corner at the seat and leaves it on the way to the crotch, where the inside of a thigh is an oval. With
 * `HUMAN_WALL_CORNER` the inner side came out of the trunk as a flat wall with an upright edge in front and behind. Each buttock belongs to
 * its own thigh, though, and the cleft between them runs down to the gap between the legs. At 1.2 the floor of the trunk lay open there and
 * before the pubis, as level fields some 70 and 50 mm wide. ESTIMATE for adults and minors of both sexes.
 */
const HIP_CORNER: number = 0.5;

/**
 * Way past the plane from which the thigh is wholly cut off there, as a share of its mean radius. ESTIMATE for adults and minors of both
 * sexes: the inside of a thigh that would pass the plane by less, 7.5 mm on an average man, goes in as a whole and stays an oval. Cut off
 * from 1 mm on, his thigh ran 44 mm along the plane below the fold of the buttock, where an oval of its size runs 29.
 */
const LED: number = 0.08;

/** The ends of both thighs lie side by side inside the trunk, where the plane between them runs together. They keep this share of the way at the tape. ESTIMATE */
const APART: number = 0.25;

/** Two parabolas from the seat to the fold, which meet at a share of the way. */
interface IWay extends ReturnType<typeof bendHumanThigh> {
  /** Where the fold lies on the leg. */
  readonly foot: number;
  /** Half the interval over which both parabolas share a smooth turn. */
  readonly radius: number;
  /** Half the interval for the front-to-back coordinate alone. */
  readonly depth: number;
  /** How much the attachment carries the seat above this part of the fold. */
  readonly pull: number;
}

/** One level of the free thigh with its interpolated displacement and clearance at the parting plane. */
interface IRow {
  readonly place: number;
  readonly clear: number;
  readonly bone: number;
  readonly between: (turn: number) => AutoMovieVector3Tuple;
  past?: number;
}
