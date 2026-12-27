import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanHeadBack } from "./IHumanHeadBack";
import { borderHumanJaw } from "./borderHumanJaw";

type ISkin = (place: number, direction: number) => AutoMovieVector3Tuple;
type ICarry = (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;
type ISection = (place: number) => AutoMovieVector3Tuple;
type ISections = (direction: number, heights: IHeights) => ISection;

/** Measured places of the left side: the notch over the tragus, the angle of the jaw and the point at which the throat begins. */
interface IEnds {
  readonly tragion: AutoMovieVector3Tuple;
  readonly gonion: AutoMovieVector3Tuple;
  readonly menton: AutoMovieVector3Tuple;
  readonly cervical: AutoMovieVector3Tuple;
  /** Station on the trunk's neck where the submental line meets it. */
  readonly throatPlace: number;
}
/** The floor under the jaw, between the end of the neck and the border of the jaw. */
interface IFloor {
  readonly places: readonly [neck: number, border: number];
  readonly neck: AutoMovieVector3Tuple;
  /** Displacement left where the shortest floor ends inside the neck. */
  readonly shift: AutoMovieVector3Tuple;
  /** Level passed to the neck parameterization, before its slope changes it. */
  readonly height: number;
  readonly past: AutoMovieVector3Tuple;
  readonly border: AutoMovieVector3Tuple;
  /** Radii about the neck axis where the two ends lie at different bearings. */
  readonly radii: readonly [neck: number, border: number];
  /** Height of the form at the foot of the neck, and the share by which its heights over that are taken there. */
  readonly low: number;
  readonly share: number;
  /** Height at which the neck leaves the form for its last interval. */
  readonly start: number;
  /** Incoming rise over that interval less the rise of its chord, in mm. */
  readonly excess: number;
  /** How fast the way over the floor begins at the neck and ends at the border, against an even one. */
  readonly slopes: readonly [neck: number, border: number];
}

/** Degrees behind the side over which the skin passes from the sections of the face to the back, and before it over which the breadth of the side runs out. */
const BEHIND: number = 25;
const BEFORE: number = 45;
/**
 * Share of the way up to the border of the jaw from which the skin leaves the neck. ESTIMATE: under the jaw it goes out by some 20 mm.
 * Over 35 mm of the way the fold between neck and jaw is then as round as a radius of 10 mm. Over half of that it would be a crease.
 */
const LEAVE: number = 0.72;
/** Share of the way of that step at the side by which the neck ends under the border before the angle of the jaw. ESTIMATE: some 14 mm. Deeper, the floor there is as steep as the cheek, and no border shows. */
const DROP: number = 0.45;
/**
 * Half the ways in bones over which the fold between neck and floor and the border of the jaw are rounded. ESTIMATE: some 9 mm, which give
 * a fold of 45 degrees a radius of 20.
 */
const FOLD: number = 0.14;
const BORDER: number = 0.08;
/** Radius of the neck fold described at LEAVE, 10 mm on the same 106 mm jaw as the edge. */
const ROUND: number = 10 / 53;
/** Radius at the jaw as a share of the same half breadth. ESTIMATE: 6 mm on a 106 mm jaw. */
const EDGE: number = 6 / 53;
const CROWDED: number = 0.3;
/** Most slope of the way over the floor at one of its ends, beyond which it would run back, and the step in bones by which the slope of the face over the border is read. */
const STEEP: number = 3;
const NEXT: number = 0.04;
/** One-sided differences in station units, balancing truncation and roundoff. */
const TANGENT: number = Math.sqrt(Number.EPSILON);
/** Degrees from the side over which the floor height and chord transition into the measured median throat. */
const FRONT: readonly [from: number, to: number] = [66, 88];
/** Degrees near the median over which the cervicomental fillet fades to zero so the median line meets the measured throat point exactly while the paramedian throat keeps its full anatomical round. */
const ROUND_FRONT: readonly [from: number, to: number] = [84, 90];
/**
 * Close the skin of a head's form behind the ears and on the neck.
 *
 * Before the ears the skin is that of the sections. Under the jaw it is the person's neck, up to near the end of the neck at the
 * angle of the jaw and at the throat, so that no hollow of the form lies between the two. At the side it has the measured breadths
 * of the vault, of the tragion and of the jaw. Behind the ears it is one surface over the height: level
 * sections on the line of the back and between both sides, which take the shape of the neck down to the hollow of the nape.
 *
 * @param skin Skin of the form.
 * @returns The skin at the same places and directions under a map that takes the face to the person's measures. The neck is the person's
 *   own already, and the skin under the jaw lies on it after the map. A map that moved it would let it run in and out of the trunk's neck.
 */
export function closeHumanHead(
  skin: ISkin,
  back: IHumanHeadBack,
  ends: IEnds,
): (
  carry: ICarry,
) => ISkin {
  const { up, middle, square, hollow, line, nape, close, breadth: skull, lean: narrowing }: IHumanHeadBack = back;
  const { tragion, gonion, menton, cervical }: IEnds = ends;
  const { gonion: jaw }: typeof HUMAN_HEAD_SITES.landmarks = HUMAN_HEAD_SITES.landmarks;
  const heights: readonly IHeights[] = Array.from(
    { length: 180 / STEP + 1 },
    (_, i): IHeights => {
      const direction: number = i * STEP - 90;
      return {
        foot: nape(0, direction)[1],
        high: nape(hollow.place, direction)[1],
      };
    },
  );
  const heightsAt = (direction: number): IHeights => {
    const at: number = (direction + 90) / STEP;
    const i: number = Math.min(heights.length - 2, Math.floor(at));
    const [a, b]: [IHeights, IHeights] = [heights[i]!, heights[i + 1]!];
    const between = (key: keyof IHeights): number => a[key] +
      (at -
      i) * (b[key] -
      a[key]);
    return { foot: between("foot"), high: between("high") };
  };
  /** Half the breadth of the side: that of the skull down to the tragion, and from there one bow to the angle of the jaw. */
  const beside: number = skull(tragion[1]);
  const placeAt = (height: number, { foot, high }: IHeights): number => hollow.place * (height -
    foot) /
    (high -
    foot);
  const neckAt = (
    height: number,
    direction: number,
    own: IHeights,
  ): AutoMovieVector3Tuple => nape(placeAt(height, own), direction);
  const beneath: IHeights = heightsAt(0);
  const front: IHeights = heightsAt(90);
  // neckAt expects the linear station coordinate, not the skin's height.
  const endLevel: number = front.foot +
    (front.high -
    front.foot) * ends.throatPlace / hollow.place;
  const endShift: AutoMovieVector3Tuple = V.sub(
    cervical,
    nape(ends.throatPlace, 90),
  );
  /** Heights between which the side passes from the neck to the breadth of the jaw. */
  const leave: number = skin(LEAVE * jaw.place, 0)[1];
  /**
   * Height of the angle of the jaw on the form. The map takes it to the person's own height, so the side has the breadth of the jaw there
   * already. Both laws of the side meet at the higher of its heights there and before the side. Between the two the side would jump.
   */
  const reached: number = Math.max(
    skin(jaw.place, 0)[1],
    skin(jaw.place, jaw.direction)[1],
  );
  // The skin of a neck that is broader than the jaw passes over its angle.
  const neckWidth = neckAt(reached, 0, beneath)[0];
  const wide: number = Math.max(gonion[0], neckWidth);
  const rise = tragion[1] - reached;
  const span = reached - leave;
  const step = TANGENT * span;
  const slope = step <= 0 ? 0 : (neckWidth - neckAt(reached - step, 0, beneath)[0]) / step;
  const extra = wide - neckWidth;
  // The final two Bernstein controls of the clearance are extra +
  // change / 3 and extra. Bound their separation by the gap itself.
  // As that gap closes the upper jaw inherits the full neck slope.
  const change = Math.max(-3 * extra, Math.min(3 * extra, span * slope));
  const lead = span > 0 ? rise * (slope - change / span) : 0;
  const last = narrowing * beside * rise;
  // Hermite interpolation in Bernstein form. If either inner control
  // would cross the axis, a common weight on the inner controls brings
  // it back to the axis while keeping both endpoint derivatives.
  const weight = Math.max(3, -lead / wide, last / beside);
  const breadth = (height: number): number => {
    if (height >= tragion[1]) return skull(height);
    if (height <= reached) return wide;
    const t = (height - reached) / rise;
    const s = 1 - t;
    return (s * s * (s * wide + t * (weight * wide + lead)) +
      t * t * (t * beside + s * (weight * beside - last))) /
      (1 + (weight - 3) * s * t);
  };
  /** Half the breadth of the side at a height, which the skin before it and behind it share. It never lies in the neck. */
  const sideAt = (height: number): number => {
    if (height >= reached) return breadth(height);
    const [neck]: AutoMovieVector3Tuple = neckAt(height, 0, beneath);
    if (height <= leave || extra === 0) return neck;
    // Interpolate clearance above the moving neck. Clipping the jaw
    // against each section changes slope where their widths cross.
    // The clearance starts flat and takes up the part of the neck
    // slope that the upper jaw does not carry on.
    const t = (height - leave) / span;
    const s = 1 - t;
    return neck + t * t * (extra * t + s * (3 * extra + change));
  };
  const sideNeck: AutoMovieVector3Tuple = neckAt(hollow.up, 0, beneath);
  const deepNeck: number = sideNeck[2] -
    neckAt(hollow.up, -90, heightsAt(-90))[2];

  /** Skin of the form before the ears, with the breadth of the side. */
  const faced = (place: number, direction: number): AutoMovieVector3Tuple => {
    const [x, y, z]: AutoMovieVector3Tuple = skin(place, direction);
    return direction < BEFORE ? [x * widen(place, direction), y, z] : [x, y, z];
  };
  /** How far under the border the neck ends beside the angle of the jaw. In front the measured throat says it. */
  const drop: number = DROP * (reached - leave);
  const floorOf = (direction: number, own: IHeights, carry: ICarry): IFloor => {
    const { place, throatward, border: over }: ReturnType<typeof borderHumanJaw> = borderHumanJaw(
      direction,
    );
    const border: AutoMovieVector3Tuple = carry(faced(over, direction));
    const median: number = U.smoothstepBetween(...FRONT, direction);
    // The drop is a vertical measurement. A station on a tilted neck
    // need not have the nominal elevation used to parameterize it.
    const level = border[1] - drop - throatward * (menton[1] - cervical[1] - drop);
    const atLevel = (y: number) => neckAt(y, direction, own)[1] - level;
    const top = own.foot + 2 * (own.high - own.foot) / hollow.place;
    const held = median === 1 || atLevel(own.foot) >= 0 || atLevel(top) <= 0
      ? level
      : AutoMovieGeometryMath.bracketedRoot(atLevel, own.foot, top, TANGENT);
    const height = (1 - median) * held + median * endLevel;
    const shift: AutoMovieVector3Tuple = V.scale(endShift, median);
    const neck: AutoMovieVector3Tuple = V.add(
      neckAt(height, direction, own),
      shift,
    );
    const [low, high]: [number, number] = [
      skin(0, direction)[1],
      skin(LEAVE * place, direction)[1],
    ];
    // Up to its last part the neck keeps the heights of the form. That part is long enough for the round.
    const least: number = low + CROWDED * (height - low);
    const from: number = Math.max(
      least,
      height - ROUND * gonion[0] * (1 - LEAVE) * place / FOLD,
    );
    const long: number = V.norm(V.sub(border, neck)) / (over - place);
    const past: AutoMovieVector3Tuple = carry(faced(over + NEXT, direction));
    const share: number = Math.min(1, (from - low) / (high - low));
    const start: number = low + share * (high - low);
    // Keep the speed of the form here. Beside the jaw the same row
    // also samples another height on the neck, with a different tangent.
    const incoming = (1 - LEAVE) * place * share *
      (high - skin(LEAVE * place - TANGENT, direction)[1]) / TANGENT;
    return {
      places: [place, over],
      border,
      neck,
      radii: [
        AutoMovieGeometryMath.hypot(neck[0], neck[2] - sideNeck[2]),
        AutoMovieGeometryMath.hypot(border[0], border[2] - sideNeck[2]),
      ],
      height,
      shift,
      past,
      low,
      share,
      start,
      excess: height > start ? incoming - (height - start) : 0,
      slopes: [
        Math.min(STEEP, (height - start) / ((1 - LEAVE) * place * long)),
        Math.min(STEEP, V.norm(V.sub(past, border)) / (NEXT * long)),
      ],
    };
  };
  /** Skin before the angle of the jaw: the neck, the floor up to the border and the face above it. */
  const under = (
    place: number,
    direction: number,
    own: IHeights,
    carry: ICarry,
    floor: IFloor,
  ): AutoMovieVector3Tuple => {
    const { places: [end, over], neck, border, low, start, slopes: [first, last] } = floor;
    if (place >= over) return carry(faced(place, direction));
    if (place <= LEAVE * end)
      return neckAt(low + floor.share * (skin(place, direction)[1] - low), direction, own);
    if (place <= end) {
      const t: number = (place / end - LEAVE) / (1 - LEAVE);
      const s = 1 - t;
      const rise = floor.height - start;
      // Rational Hermite with the chord's speed at the throat. The
      // middle controls stay ordered even on a short rising interval.
      // Scale the weights by the rise so its reciprocal is never needed.
      const along = floor.excess === 0 ? t : t +
        s * (floor.excess * s * t / (rise + Math.max(0, floor.excess - rise) * s * t));
      return V.add(
        neckAt(start + along * rise, direction, own),
        V.scale(floor.shift, U.smoothstep(t)),
      );
    }
    // A place runs over both folds as fast as before them, so that each round lies as much on the floor as beside it.
    const way: number = (place - end) / (over - end);
    const back: number = 1 - way;
    const share: number = way *
      (way * (3 -
      2 * way) +
      back * (first * back -
      last * way));
    const on: AutoMovieVector3Tuple = V.combine([
      [1 - share, neck],
      [share, border],
    ]);
    // The neck and jaw columns need not have the same bearing. Their
    // chord would dive inside even a circular neck of constant radius.
    // Interpolate the radius between the actual ends instead of looking
    // up the tilted neck again with a world height as a station.
    const median: number = U.smoothstepBetween(...FRONT, direction);
    if (median === 1) return on;
    const radius = (1 - share) * floor.radii[0] + share * floor.radii[1];
    const ray = V.unit([on[0], 0, on[2] - sideNeck[2]]);
    if (!ray) return on;
    const arc: AutoMovieVector3Tuple = [radius * ray[0], on[1], sideNeck[2] + radius * ray[2]];
    return V.combine([[median, on], [1 - median, arc]]);
  };
  /** Replace a corner of two rays by the circle tangent to both. The tangent
   * distance is radius times the tangent of half the turn. Offset the skin
   * along the bisector only, preserving its curvature outside the round. */
  const prepareFloor = (
    direction: number,
    own: IHeights,
    carry: ICarry,
  ): ISection => {
    const floor: IFloor = floorOf(direction, own, carry);
    const { places: [end, over], neck, border, start } = floor;
    const read: ISection = (place) => under(
      place,
      direction,
      own,
      carry,
      floor,
    );
    const rounding: number = 1 - U.smoothstepBetween(...ROUND_FRONT, direction);
    if (!rounding) return read;
    const way = V.sub(border, neck);
    const length = V.norm(way);
    const entering = V.unit(V.sub(read(end + TANGENT), neck));
    const exiting = V.unit(V.sub(border, read(over - TANGENT)));
    const before = V.sub(neck, neckAt(start, direction, own));
    const after = V.sub(floor.past, border);
    // A chord over the full neck or cheek leaves a corner on curved skin.
    const rising = V.unit(V.sub(neck, read(end - TANGENT)));
    const leaving = V.unit(V.sub(read(over + TANGENT), border));
    if (!entering || !exiting || !rising || !leaving) return read;
    // Half the squared chord on the unit sphere gives 1 - cos(turn).
    const fold = (
      from: AutoMovieVector3Tuple,
      to: AutoMovieVector3Tuple,
      radius: number,
    ): number => {
      const cos: number = AutoMovieGeometryMath.clamp(V.dot(from, to), -1, 1);
      return cos === -1
        ? length
        : rounding * radius * Math.sqrt((1 - cos) / (1 + cos));
    };
    const low: number = Math.min(
      V.norm(before),
      fold(rising, entering, ROUND * gonion[0]),
    );
    const high: number = Math.min(
      V.norm(after) * 2 * BORDER / NEXT,
      fold(exiting, leaving, EDGE * gonion[0]),
    );
    // In a short floor the two tangencies can meet but cannot cross.
    const scale: number = low + high > length ? length / (low + high) : 1;
    const arc = (
      point: AutoMovieVector3Tuple, corner: AutoMovieVector3Tuple, first: AutoMovieVector3Tuple, last: AutoMovieVector3Tuple, half: number,
    ): AutoMovieVector3Tuple => {
      const d: number = V.norm(V.sub(point, corner));
      if (d >= half) return point;
      const turn: AutoMovieVector3Tuple = V.sub(last, first);
      const sin2: number = Math.min(1, V.dot(turn, turn) / 4);
      // Rationalize the difference of the circle and its tangent so that
      // both the offset and its derivative vanish at the point of contact.
      const divisor: number = half - sin2 * d +
        Math.sqrt((1 - sin2) * (half * half - sin2 * d * d));
      return V.add(
        point,
        V.scale(turn, (half - d) * (half - d) / (2 * divisor)),
      );
    };
    return (place) => {
      const point = read(place);
      if (place <= LEAVE * end) return point;
      if (
        place <= end ||
        (place < over &&
        V.norm(V.sub(point, neck)) < low * scale)
      )
        return arc(point, neck, rising, entering, low * scale);
      return arc(point, border, exiting, leaving, high * scale);
    };
  };
  /** Skin before and beside the ears, using one continuous floor law from the side to the midline. */
  const before = (
    place: number,
    direction: number,
    own: IHeights,
    carry: ICarry,
    section: ISections,
  ): AutoMovieVector3Tuple => {
    if (place >= jaw.place + 2 * BORDER) return carry(faced(place, direction));
    return section(direction, own)(place);
  };
  /** How much farther aside the skin lies than the form so that the side has its breadth. */
  const widen = (place: number, direction: number): number => {
    const side: AutoMovieVector3Tuple = skin(place, 0);
    const [aside, height]: AutoMovieVector3Tuple = side;
    // The vault closes to a point, which has no breadth to share.
    if (aside <= 0) return 1;
    const ratio: number = (height >= up ? close(side)[0] : breadth(height)) /
      aside;
    return 1 + (ratio - 1) * (1 - U.smoothstepBetween(0, BEFORE, direction));
  };
  const belowHollow = (
    y: number,
    direction: number,
    own: IHeights,
  ): AutoMovieVector3Tuple => {
    const [x, height, ahead] = neckAt(y, direction, own);
    return [
      y <= leave ? x : x * sideAt(y) / neckAt(y, 0, beneath)[0],
      height,
      ahead,
    ];
  };
  const slopes = new Map<number, AutoMovieVector3Tuple>();
  const behind = (
    point: AutoMovieVector3Tuple,
    direction: number,
    own: IHeights,
  ): AutoMovieVector3Tuple => {
    const [x, y, z]: AutoMovieVector3Tuple = point;
    if (y >= up) return close(point);
    if (y <= hollow.up) return belowHollow(y, direction, own);
    const heart: number = middle +
      (sideNeck[2] -
      middle) * (1 -
      U.smoothstepBetween(hollow.up, up, y));
    const [wide, deep]: [number, number] = [sideAt(y), heart - line(y)];
    const [aside, away]: [number, number] = [x / wide, (heart - z) / deep];
    const far: number = AutoMovieGeometryMath.hypot(aside, away);
    const [cos, sin]: [number, number] = [aside / far, away / far];
    const out: number = 1 + 4 * square * cos * cos * sin * sin;
    const skull: AutoMovieVector3Tuple = [
      wide * cos * out,
      y,
      heart - deep * sin * out,
    ];
    // Down to the hollow the section takes the shape of the neck's.
    const [neckAside, neckUp, neckAhead]: AutoMovieVector3Tuple = neckAt(
      hollow.up,
      direction,
      own,
    );
    // A section cuts a sloping neck at different heights across its
    // width. Keep its own elevation until the skull takes over. Otherwise
    // the first row above the hollow jumps back to the median height.
    const shaped: AutoMovieVector3Tuple = [
      wide * neckAside / sideNeck[0],
      neckUp + (y - hollow.up),
      heart - deep * (sideNeck[2] - neckAhead) / deepNeck,
    ];
    // A measured hollow can be level with the tragion. Then the next
    // available section of the skull is the foot of the vault.
    const finish = tragion[1] > hollow.up ? tragion[1] : up;
    const share: number = U.smoothstepBetween(hollow.up, finish, y);
    if (share === 1) return skull;
    // The section has the position of the neck at the hollow but its
    // slope follows only the side and the median. Continue the missing
    // slope with the cubic Hermite basis that vanishes at the end.
    const span = finish - hollow.up;
    const t = (y - hollow.up) / span;
    let change = slopes.get(direction);
    if (!change) {
      const step = TANGENT * span;
      const here = belowHollow(hollow.up, direction, own);
      const lower = V.sub(here, belowHollow(hollow.up - step, direction, own));
      // The centre of the upper section leaves the neck with zero slope.
      const upper: AutoMovieVector3Tuple = [
        (sideAt(hollow.up + step) - sideAt(hollow.up)) * neckAside / sideNeck[0],
        step,
        (line(hollow.up + step) - line(hollow.up)) * (sideNeck[2] - neckAhead) / deepNeck,
      ];
      change = V.scale(V.sub(lower, upper), span / step);
      if (Number.isInteger(4 * direction)) slopes.set(direction, change);
    }
    return V.combine([
      [1 - share, shaped],
      [share, skull],
      [t * (1 - t) * (1 - t), change],
    ]);
  };
  const left = (
    place: number,
    direction: number,
    carry: ICarry,
    section: ISections,
  ): AutoMovieVector3Tuple => {
    const own: IHeights = heightsAt(direction);
    const passed: number = U.smoothstepBetween(0, BEHIND, -direction);
    // Under the hollow the section already lies on the neck and widens
    // to the jaw with the side. Only the shift of the map runs in from
    // where a rear section would leave the neck. Fading the section
    // itself back to the neck would lose the breadth and the slope of
    // the side wherever the hollow lies over the jaw.
    const rear = (): AutoMovieVector3Tuple => {
      const point: AutoMovieVector3Tuple = skin(place, direction);
      const y: number = point[1];
      const base: AutoMovieVector3Tuple = behind(point, direction, own);
      if (y >= hollow.up) return carry(base);
      const from: number = Math.min(
        hollow.up,
        skin(LEAVE * jaw.place, direction)[1],
      );
      const share: number = U.smoothstepBetween(from, hollow.up, y);
      return share === 0
        ? base
        : V.add(base, V.scale(V.sub(carry(base), base), share));
    };
    if (passed >= 1) return rear();
    const ahead: AutoMovieVector3Tuple = before(
      place,
      direction,
      own,
      carry,
      section,
    );
    return passed <= 0
      ? ahead
      : V.combine([
          [1 - passed, ahead],
          [passed, rear()],
        ]);
  };
  return (carry) => {
    // The 0.75 degree drawing and 4 degree search net share a quarter-degree
    // lattice. Reuse exactly those meridians on this mapped head, without
    // retaining the intervening directions of individual search steps.
    const floors = new Map<number, ISection>();
    const section: ISections = (direction, own) => {
      if (!Number.isInteger(4 * direction))
        return prepareFloor(direction, own, carry);
      const found = floors.get(direction);
      if (found) return found;
      const read = prepareFloor(direction, own, carry);
      floors.set(direction, read);
      return read;
    };
    return (place, direction) => {
      const turn: number = direction + 90 -
        360 * Math.floor((direction + 90) / 360) -
        90;
      return turn > 90
        ? reflectHumanPoint(left(place, 180 - turn, carry, section))
        : left(place, turn, carry, section);
    };
  };
}

/** Steps in degrees at which the heights of both ends are read. Between them they run straight, which only slides a place along the skin. */
const STEP: number = 15;

/** Heights of the neck in one direction, at its foot and at its hollow. */
interface IHeights {
  readonly foot: number;
  readonly high: number;
}
