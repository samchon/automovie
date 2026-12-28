import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import { joinHumanNeckSide } from "../limb/joinHumanNeckSide";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanHeadBack } from "./IHumanHeadBack";
import { borderHumanJaw } from "./borderHumanJaw";
import { roundHumanJaw } from "./roundHumanJaw";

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

/**
 * Degrees behind the side over which the skin passes from the side profile to the back, before it over which the side takes the breadth of
 * the jaw, before it over which the floor under the jaw comes in, and before it over which the breadth of the side runs out.
 *
 * ESTIMATE: the border of the jaw runs out into the side over some 25 mm before its angle. Over half as many the floor stands there as an edge.
 */
const BEHIND: number = 25;
const BESIDE: number = 14;
const BEFORE: number = 45;
/**
 * Share of the way up to the border of the jaw from which the skin leaves the neck. ESTIMATE: under the jaw it goes out by some 20 mm.
 * Over 35 mm of the way the fold between neck and jaw is then as round as a radius of 10 mm. Over half of that it would be a crease.
 */
const LEAVE: number = 0.72;
/**
 * Share of the way of that step at the side by which the neck ends under the border before the angle of the jaw. ESTIMATE: some 9 mm. Deeper,
 * the floor there is as steep as the cheek, and no border shows. At the angle itself, where the border runs out, it is the whole way: the
 * jaw stands some 30 mm ahead of the neck there, and a section that left the neck higher than the side would pass over it.
 */
const DROP_SIDE: number = 0.26;
const DROP: number = 0.12;
/** Half the way in bones over which the fold between neck and floor is rounded. ESTIMATE: some 9 mm. */
const FOLD: number = 0.14;
/** Way in bones over the angle of the jaw past which no round of its border reaches. */
const BORDER: number = 0.28;
/** Radius of the neck fold described at LEAVE, 10 mm on a 106 mm jaw. */
const ROUND: number = 10 / 53;
/**
 * How far over the border of the jaw its round touches a cheek that stands square to the floor, as a share of the same half breadth. That
 * is the radius of the round. ESTIMATE: 12 mm on a 106 mm jaw, a bone of 6 with as much skin and fat over it.
 */
const EDGE: number = 9.5 / 53;
const CROWDED: number = 0.3;
/** Most slope of the way over the floor at one of its ends, beyond which it would run back, and the step in bones by which the slope of the face over the border is read. */
const STEEP: number = 3;
const NEXT: number = 0.04;
/** One-sided differences in station units, balancing truncation and roundoff. */
const TANGENT: number = Math.sqrt(Number.EPSILON);
/**
 * Tolerances derived from `HUMAN_SKIN_ACCURACY` (0.1 mm): a tenth of what is seen of the skin.
 * `LEVEL_TOL` is in millimetres on the neck height; `WAY_TOL` is dimensionless on the ~30 mm floor span.
 */
const LEVEL_TOL: number = 100 * HUMAN_SKIN_ACCURACY;
const WAY_TOL: number = 1e-4;
/** Degrees from the side over which the floor height and chord transition into the measured median throat. */
const FRONT: readonly [from: number, to: number] = [66, 88];
/**
 * The same over which the round of the throat runs out. The throat point and the menton are measured on the skin of the median, so no round
 * cuts them there. Ending the round before the median leaves a C¹-flat band across the midline.
 */
const THROAT: readonly [from: number, to: number] = [66, 87];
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
  const outline: (height: number) => number = joinHumanNeckSide(
    (height) => neckAt(height, 0, beneath)[0],
    { leave, angle: reached, ear: tragion[1] },
    gonion[0],
    { half: beside, slope: narrowing * beside },
    ROUND * gonion[0],
  );
  /** Half the breadth of the side at a height, which the skin before it and behind it share. It never lies in the neck. */
  const sideAt = (height: number): number => height >= tragion[1]
    ? skull(height)
    : outline(height);
  /** Half the breadth at the angle of the jaw, which the face before it keeps down to the border. */
  const wide: number = sideAt(reached);
  const sideNeck: AutoMovieVector3Tuple = neckAt(hollow.up, 0, beneath);
  const deepNeck: number = sideNeck[2] -
    neckAt(hollow.up, -90, heightsAt(-90))[2];

  /** Skin of the form before the ears, with the breadth of the side. */
  const faced = (place: number, direction: number): AutoMovieVector3Tuple => {
    const [x, y, z]: AutoMovieVector3Tuple = direction === 0
      ? sideRow(place).point
      : skin(place, direction);
    return direction < BEFORE ? [x * widen(place, direction), y, z] : [x, y, z];
  };
  /** How far under the border the neck ends beside the angle of the jaw. In front the measured throat says it. */
  const dropAt = (direction: number, overhang: number): number => {
    const shallow: number = DROP_SIDE + (DROP - DROP_SIDE) * U.smoothstepBetween(0, 35, direction);
    return (reached - leave) * (1 - (1 - shallow) * U.smoothstepBetween(0, 10, overhang));
  };
  const floorOf = (direction: number, own: IHeights, carry: ICarry): IFloor => {
    const { place, throatward, border: over }: ReturnType<typeof borderHumanJaw> = borderHumanJaw(
      direction,
    );
    const border: AutoMovieVector3Tuple = carry(faced(over, direction));
    const median: number = U.smoothstepBetween(...FRONT, direction);
    // Only form a shallow submandibular shelf where the jaw border actually stands outside the neck.
    // Where a thick neck is flush with or wider than the jaw, keep the full vertical drop so the floor never folds inward.
    const neckSide: AutoMovieVector3Tuple | undefined = median === 1 ? undefined : neckAt(leave, direction, own);
    const overhang: number = neckSide === undefined
      ? 0
      : AutoMovieGeometryMath.hypot(border[0], border[2] - sideNeck[2]) -
        AutoMovieGeometryMath.hypot(neckSide[0], neckSide[2] - sideNeck[2]);
    const drop: number = dropAt(direction, overhang);
    // The drop is a vertical measurement. A station on a tilted neck
    // need not have the nominal elevation used to parameterize it.
    const level = border[1] - drop - throatward * (menton[1] - cervical[1] - drop);
    const atLevel = (y: number) => neckAt(y, direction, own)[1] - level;
    const top = own.foot + 2 * (own.high - own.foot) / hollow.place;
    const lowLevel: number = median === 1 ? 0 : atLevel(own.foot);
    const highLevel: number = median === 1 || lowLevel >= 0 ? 0 : atLevel(top);
    const held: number = median === 1 || lowLevel >= 0 || highLevel <= 0
      ? level
      : AutoMovieGeometryMath.bracketedRoot(
          (y) => y === own.foot ? lowLevel : y === top ? highLevel : atLevel(y),
          own.foot,
          top,
          LEVEL_TOL,
        );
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
    const share: number = shareOf(way, first, last);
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
  /** Replace the corner of the neck and the floor by the circle tangent to both. The
   * tangent distance is radius times the tangent of half the turn. Offset the skin
   * along the bisector only, preserving its curvature outside the round. The skin over
   * the border bends on its own, so that round replaces it instead. */
  const prepareFloor = (
    direction: number,
    own: IHeights,
    carry: ICarry,
  ): ISection => {
    const floor: IFloor = floorOf(direction, own, carry);
    const { places: [end, over], neck, border, start, slopes: [first, last] } = floor;
    const read: ISection = (place) => under(
      place,
      direction,
      own,
      carry,
      floor,
    );
    const throat: number = 1 - U.smoothstepBetween(...THROAT, direction);
    const chin: number = 1 - U.smoothstepBetween(...FRONT, direction);
    if (throat === 0) return read;
    const way = V.sub(border, neck);
    const length = V.norm(way);
    const entering = V.unit(V.sub(read(end + TANGENT), neck));
    const exiting = V.unit(V.sub(border, read(over - TANGENT)));
    const before = V.sub(neck, neckAt(start, direction, own));
    // A chord over the full neck leaves a corner on curved skin.
    const rising = V.unit(V.sub(neck, read(end - TANGENT)));
    if (!entering || !exiting || !rising) return read;
    // Half the squared chord on the unit sphere gives 1 - cos(turn).
    const fold = (
      from: AutoMovieVector3Tuple,
      to: AutoMovieVector3Tuple,
      radius: number,
    ): number => {
      const cos: number = AutoMovieGeometryMath.clamp(V.dot(from, to), -1, 1);
      return cos === -1
        ? length
        : radius * Math.sqrt((1 - cos) / (1 + cos));
    };
    // In a short floor the rounds of both its ends can meet but cannot cross.
    const low: number = Math.min(
      V.norm(before),
      fold(rising, entering, throat * ROUND * gonion[0]),
      length / 2,
    );
    const rise: number = V.norm(V.sub(floor.past, border)) / NEXT;
    const edge: ReturnType<typeof roundHumanJaw> = rise === 0 || chin === 0 ? undefined : roundHumanJaw(
      read, [over, over + chin * Math.min(BORDER, EDGE * gonion[0] / rise)], {
        border, way: exiting, room: length - low,
        back: (far) => far <= 0 ? over : end + (over - end) * AutoMovieGeometryMath.bracketedRoot(
          (way) => shareOf(way, first, last) - 1 + far / length, 0, 1, WAY_TOL,
        ),
      },
    );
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
      if (edge && place > edge.from && place < edge.to) return edge.at(place);
      const point = read(place);
      return place <= LEAVE * end || place >= over ? point : arc(point, neck, rising, entering, low);
    };
  };
  /** Skin before and beside the ears. Behind the gonial angle the floor shelf fades smoothly to the side/neck profile so anterior and posterior halves meet C¹ at `direction = 0`. */
  const before = (
    place: number,
    direction: number,
    own: IHeights,
    carry: ICarry,
    section: ISections,
  ): AutoMovieVector3Tuple => {
    if (place >= jaw.place + BORDER) return carry(faced(place, direction));
    const shelf: number = U.smoothstepBetween(0, BESIDE, direction);
    if (shelf >= 1) return section(direction, own)(place);
    const side = (): AutoMovieVector3Tuple => {
      const point: AutoMovieVector3Tuple = faced(place, direction);
      const y: number = point[1];
      const base: AutoMovieVector3Tuple = belowHollow(y, direction, own);
      const rise: number = U.smoothstepBetween(leave, reached, y);
      if (rise <= 0) return base;
      const top: AutoMovieVector3Tuple = carry(point);
      if (rise >= 1) return top;
      return V.combine([[1 - rise, base], [rise, top]]);
    };
    if (shelf <= 0) return side();
    return V.combine([[1 - shelf, side()], [shelf, section(direction, own)(place)]]);
  };
  // A row of directions shares one `skin(place, 0)` sample and side breadth.
  // Keep only the last `place` so repeated directions read the form once with O(1) memory.
  let lastSide: {
    readonly place: number;
    readonly point: AutoMovieVector3Tuple;
    readonly own: number;
    readonly high: number;
  } | undefined;
  const sideRow = (place: number) => {
    if (lastSide && lastSide.place === place) return lastSide;
    const point: AutoMovieVector3Tuple = skin(place, 0);
    const [aside, height]: AutoMovieVector3Tuple = point;
    const own: number = aside > 0 && height < up ? sideAt(height) : 0;
    const high: number = aside > 0 && height >= up ? close(point)[0] : 0;
    lastSide = { place, point, own, high };
    return lastSide;
  };
  /** How much farther aside the skin lies than the form so that the side has its breadth. */
  const widen = (place: number, direction: number): number => {
    const { point, own, high } = sideRow(place);
    const [aside, height]: AutoMovieVector3Tuple = point;
    // The vault closes to a point, which has no breadth to share.
    if (aside <= 0) return 1;
    // Under the angle the side runs in to the neck, and the border of the jaw before it does not.
    const breadth: number = height >= up
      ? high
      : height >= reached
        ? own
        : own + (wide - own) * U.smoothstepBetween(0, BESIDE, direction);
    const ratio: number = breadth / aside;
    // Up to where the floor has taken over from the side, the skin keeps the whole breadth. An own section of the face showing through
    // beside the ear would go in and out once more there.
    return 1 + (ratio - 1) * (1 - U.smoothstepBetween(BESIDE, BEFORE, direction));
  };
  const belowHollow = (
    y: number,
    direction: number,
    own: IHeights,
  ): AutoMovieVector3Tuple => {
    const [x, height, ahead] = neckAt(y, direction, own);
    if (y <= leave) return [x, height, ahead];
    return [
      direction === 0 ? sideAt(y) : x * sideAt(y) / neckAt(y, 0, beneath)[0],
      height,
      ahead,
    ];
  };
  const slopes = new Map<number, AutoMovieVector3Tuple>();
  const hollowNecks = new Map<number, AutoMovieVector3Tuple>();
  const leaveHeights = new Map<number, number>();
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
    let neckAtHollow = hollowNecks.get(direction);
    if (!neckAtHollow) {
      neckAtHollow = neckAt(hollow.up, direction, own);
      if (Number.isInteger(4 * direction))
        hollowNecks.set(direction, neckAtHollow);
    }
    const [neckAside, neckUp, neckAhead]: AutoMovieVector3Tuple = neckAtHollow;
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
      // One-sided finite difference on coordinates near 1700 mm: a step of
      // `1e-4 * span` (~0.006 mm) keeps truncation error ~1e-4 while reducing
      // float64 cancellation by 10^4x relative to `sqrt(EPSILON) * span`.
      const step = 1e-4 * span;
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
      let leaveHeight = leaveHeights.get(direction);
      if (leaveHeight === undefined) {
        leaveHeight = skin(LEAVE * jaw.place, direction)[1];
        if (Number.isInteger(4 * direction))
          leaveHeights.set(direction, leaveHeight);
      }
      const from: number = Math.min(hollow.up, leaveHeight);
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

/** Share of the floor passed at a share of its places, which begins and ends with the two given speeds against an even one. */
function shareOf(way: number, first: number, last: number): number {
  const back: number = 1 - way;
  return way * (way * (3 - 2 * way) + back * (first * back - last * way));
}

/** Steps in degrees at which the heights of both ends are read. Between them they run straight, which only slides a place along the skin. */
const STEP: number = 15;

/** Heights of the neck in one direction, at its foot and at its hollow. */
interface IHeights {
  readonly foot: number;
  readonly high: number;
}
