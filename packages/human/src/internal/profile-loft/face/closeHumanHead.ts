import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanHeadBack } from "./IHumanHeadBack";
import { borderHumanJaw } from "./borderHumanJaw";

type ISkin = (place: number, direction: number) => AutoMovieVector3Tuple;
type ICarry = (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;

/** Measured places of the left side: the notch over the tragus, the angle of the jaw and the point at which the throat begins. */
interface IEnds {
  readonly tragion: AutoMovieVector3Tuple;
  readonly gonion: AutoMovieVector3Tuple;
  readonly cervical: AutoMovieVector3Tuple;
}

/** Degrees behind the side over which the skin passes from the sections of the face to the back, and before it over which the breadth of the side runs out. */
const BEHIND: number = 25;
const BEFORE: number = 45;
/**
 * Share of the way up to the border of the jaw from which the skin leaves the neck. ESTIMATE: under the jaw it goes out by some 20 mm.
 * Over 35 mm of the way the fold between neck and jaw is then as round as a radius of 10 mm. Over half of that it would be a crease.
 */
const LEAVE: number = 0.72;
/** Share of that way from which the skin under a jaw that lies in the neck goes over to the skin of the face above it, and degrees before the side from which it does. */
const PASSED: number = 0.9;
const ASIDE: number = 10;
/** Share of the way up to the throat at which the floor under the chin is that of the form again, before the menton at 1.29. */
const CHIN: number = 1.25;
/**
 * Half the way in bones over which a fold under the jaw is rounded. ESTIMATE: some 8 mm, which give a fold of 80 degrees
 * a radius of 11. Towards the front, from the first of the directions to the second, the way runs out, since the throat is a measured point.
 */
const FOLD: number = 0.08;
const FRONT: readonly [from: number, to: number] = [66, 88];
/** Share of a way from its middle at which a mean by two points reads it. */
const GAUSS: number = 1 / (2 * Math.sqrt(3));
/** Steps in degrees at which the heights of both ends are read. Between them they run straight, which only slides a place along the skin. */
const STEP: number = 15;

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
export function closeHumanHead(skin: ISkin, back: IHumanHeadBack, ends: IEnds): (carry: ICarry) => ISkin {
  const { up, half, middle, square, hollow, line, nape, close }: IHumanHeadBack = back;
  const { tragion, gonion, cervical }: IEnds = ends;
  const { gonion: jaw, cervical: throat }: typeof HUMAN_HEAD_SITES.landmarks = HUMAN_HEAD_SITES.landmarks;
  const throatward = (direction: number): number => borderHumanJaw(direction).throatward;
  const endOf = (direction: number): number => borderHumanJaw(direction).place;
  const heights: readonly IHeights[] = Array.from({ length: 180 / STEP + 1 }, (_, i): IHeights => {
    const direction: number = i * STEP - 90;
    const [foot, high]: [number, number] = [nape(0, direction)[1], nape(hollow.place, direction)[1]];
    const top: number = gonion[1] + throatward(direction) * (cervical[1] - gonion[1]);
    return { foot, high, low: skin(0, direction)[1], end: skin(endOf(direction), direction)[1], top: hollow.place * (top - foot) / (high - foot) };
  });
  const heightsAt = (direction: number): IHeights => {
    const at: number = (direction + 90) / STEP;
    const i: number = Math.min(heights.length - 2, Math.floor(at));
    const [a, b]: [IHeights, IHeights] = [heights[i]!, heights[i + 1]!];
    const between = (key: keyof IHeights): number => a[key] + (at - i) * (b[key] - a[key]);
    return { foot: between("foot"), high: between("high"), low: between("low"), end: between("end"), top: between("top") };
  };
  /** Half the breadth of the side: a quarter ellipse from the widest place to the tragion, and from there one bow to the angle of the jaw. */
  const narrow: number = Math.min(1, tragion[0] / half);
  const beside: number = narrow * half;
  const drop: number = up - tragion[1];
  const placeAt = (height: number, { foot, high }: IHeights): number => hollow.place * (height - foot) / (high - foot);
  const neckAt = (height: number, direction: number, own: IHeights): AutoMovieVector3Tuple => nape(placeAt(height, own), direction);
  const beneath: IHeights = heightsAt(0);
  /** Heights between which the side passes from the neck to the breadth of the jaw. */
  const leave: number = skin(LEAVE * jaw.place, 0)[1];
  /**
   * Height of the angle of the jaw on the form. The map takes it to the person's own height, so the side has the breadth of the jaw there
   * already. Both laws of the side meet at the higher of its heights there and before the side. Between the two the side would jump.
   */
  const reached: number = Math.max(beneath.end, skin(jaw.place, jaw.direction)[1]);
  // The skin of a neck that is broader than the jaw passes over its angle.
  const wide: number = Math.max(gonion[0], neckAt(reached, 0, beneath)[0]);
  const breadth = (height: number): number => {
    if (height >= tragion[1]) {
      const down: number = Math.max(0, up - height) / drop;
      return half * Math.sqrt(1 - (1 - narrow * narrow) * down * down);
    }
    const deep: number = tragion[1] - reached;
    const way: number = Math.min(1, (tragion[1] - height) / deep);
    // The bow leaves the ellipse with its slope, unless it would come out again below. To a broader neck it runs straight.
    const lean: number = wide > beside ? beside - wide : Math.min(half * (1 - narrow * narrow) / (narrow * drop) * deep, 2 * (beside - wide));
    return beside - lean * way + (lean + wide - beside) * way * way;
  };
  /** Half the breadth of the side at a height, which the skin before it and behind it share. It never lies in the neck. */
  const sideAt = (height: number): number => {
    const share: number = U.smoothstepBetween(leave, reached, height);
    if (share >= 1) return breadth(height);
    const [neck]: AutoMovieVector3Tuple = neckAt(height, 0, beneath);
    return share > 0 ? neck + share * Math.max(0, gonion[0] - neck) : neck;
  };
  const sideNeck: AutoMovieVector3Tuple = neckAt(hollow.up, 0, beneath);
  const deepNeck: number = sideNeck[2] - neckAt(hollow.up, -90, heightsAt(-90))[2];

  /** Skin before and beside the ears. */
  const before = (place: number, direction: number, own: IHeights, carry: ICarry): AutoMovieVector3Tuple => {
    const point: AutoMovieVector3Tuple = skin(place, direction);
    const share: number = place / endOf(direction);
    const y: number = point[1];
    const spread = (from: AutoMovieVector3Tuple, at: number): AutoMovieVector3Tuple =>
      direction < BEFORE && at > LEAVE * endOf(direction) ? [from[0] * widen(at, direction), from[1], from[2]] : from;
    const scaled: AutoMovieVector3Tuple = spread(point, place);
    // The throat is a place of the neck itself, and the floor of the form under the chin starts from there.
    const throat: number = throatward(direction);
    // Beside the throat a point lies on the neck at its own height, as it does behind the side. A mean of two places of the neck would stand out of its hollow.
    const under = (height: number, up: number = y): AutoMovieVector3Tuple => {
      const level: number = placeAt(height, own);
      return nape(level + throat * (own.top * (up - own.low) / (own.end - own.low) - level), direction);
    };
    if (share >= 1) {
      const kept: number = throat * U.smoothstepBetween(CHIN, 1, share);
      if (kept <= 0) return carry(scaled);
      const edge: AutoMovieVector3Tuple = skin(endOf(direction), direction);
      return carry(V.add(scaled, V.scale(V.sub(under(edge[1], edge[1]), spread(edge, endOf(direction))), kept)));
    }
    const lying: AutoMovieVector3Tuple = under(y);
    const off: number = U.smoothstepBetween(LEAVE, 1, share);
    const laid: AutoMovieVector3Tuple = under(y + carry(lying)[1] - lying[1]);
    if (off <= 0) return laid;
    const way: AutoMovieVector3Tuple = V.sub(carry(V.combine([[throat, lying], [1 - throat, scaled]])), laid);
    // A neck that is broader than the jaw passes over its border, so the skin never goes in from it.
    const out: AutoMovieVector3Tuple = V.unit([laid[0], 0, laid[2] - sideNeck[2]])!;
    const into: number = Math.min(0, V.dot(way, out)) * U.smoothstepBetween(0, ASIDE, direction) * (1 - U.smoothstepBetween(PASSED, 1, share));
    return V.combine([[1, laid], [off, way], [-off * into, out]]);
  };
  /**
   * The same skin with both folds under the jaw rounded, the one between the neck and the floor and that along the border: the mean of
   * its points over a way that is widest on a fold. Between the folds the skin is smooth, so two points of Gauss read each part of that way.
   */
  const rounded = (place: number, direction: number, own: IHeights, carry: ICarry): AutoMovieVector3Tuple => {
    const folds: readonly number[] = [throat.place, endOf(direction)];
    const off: number = Math.min(...folds.map((fold) => Math.abs(place - fold))) / (2 * FOLD);
    const near: number = 1 - off * off;
    const reach: number = near <= 0 ? 0 : FOLD * (1 - U.smoothstepBetween(...FRONT, direction)) * near;
    const [from, to]: [number, number] = [place - reach, place + reach];
    if (from >= to) return before(place, direction, own, carry);
    const ends: number[] = [from, ...folds.filter((fold) => fold > from && fold < to), to];
    return V.combine(ends.slice(1).flatMap((high, i) => [-1, 1].map((side): [number, AutoMovieVector3Tuple] =>
      [(high - ends[i]!) / (2 * (to - from)), before((ends[i]! + high) / 2 + side * GAUSS * (high - ends[i]!), direction, own, carry)])));
  };
  /** How much farther aside the skin lies than the form so that the side has its breadth. */
  const widen = (place: number, direction: number): number => {
    const side: AutoMovieVector3Tuple = skin(place, 0);
    const [aside, height]: AutoMovieVector3Tuple = side;
    // The vault closes to a point, which has no breadth to share.
    if (aside <= 0) return 1;
    const ratio: number = (height >= up ? close(side)[0] : breadth(height)) / aside;
    return 1 + (ratio - 1) * (1 - U.smoothstepBetween(0, BEFORE, direction));
  };
  /** Skin behind the ears by the height of a point. */
  const behind = (point: AutoMovieVector3Tuple, direction: number, own: IHeights): AutoMovieVector3Tuple => {
    const [x, y, z]: AutoMovieVector3Tuple = point;
    if (y >= up) return close(point);
    if (y <= hollow.up) {
      const [neckAside, neckUp, neckAhead]: AutoMovieVector3Tuple = neckAt(y, direction, own);
      return [y <= leave ? neckAside : neckAside * sideAt(y) / neckAt(y, 0, beneath)[0], neckUp, neckAhead];
    }
    const heart: number = middle + (sideNeck[2] - middle) * (1 - U.smoothstepBetween(hollow.up, up, y));
    const [wide, deep]: [number, number] = [sideAt(y), heart - line(y)];
    const [aside, away]: [number, number] = [x / wide, (heart - z) / deep];
    const far: number = AutoMovieGeometryMath.hypot(aside, away);
    const [cos, sin]: [number, number] = [aside / far, away / far];
    const out: number = 1 + 4 * square * cos * cos * sin * sin;
    const skull: AutoMovieVector3Tuple = [wide * cos * out, y, heart - deep * sin * out];
    // Down to the hollow the section takes the shape of the neck's.
    const [neckAside, , neckAhead]: AutoMovieVector3Tuple = neckAt(hollow.up, direction, own);
    const shaped: AutoMovieVector3Tuple = [wide * neckAside / sideNeck[0], y, heart - deep * (sideNeck[2] - neckAhead) / deepNeck];
    const share: number = U.smoothstepBetween(hollow.up, tragion[1], y);
    return V.combine([[1 - share, shaped], [share, skull]]);
  };
  const left = (place: number, direction: number, carry: ICarry): AutoMovieVector3Tuple => {
    const point: AutoMovieVector3Tuple = skin(place, direction);
    const own: IHeights = heightsAt(direction);
    const passed: number = U.smoothstepBetween(0, BEHIND, -direction);
    if (passed >= 1) return carry(behind(point, direction, own));
    const ahead: AutoMovieVector3Tuple = rounded(place, direction, own, carry);
    return passed <= 0 ? ahead : V.combine([[1 - passed, ahead], [passed, carry(behind(point, direction, own))]]);
  };
  return (carry) => (place, direction) => {
    const turn: number = direction + 90 - 360 * Math.floor((direction + 90) / 360) - 90;
    return turn > 90 ? reflectHumanPoint(left(place, 180 - turn, carry)) : left(place, turn, carry);
  };
}

/** Heights in one direction: on the neck its foot and its hollow, on the form its foot and its end, and the place of the neck as high as that end. */
interface IHeights {
  readonly foot: number;
  readonly high: number;
  readonly low: number;
  readonly end: number;
  readonly top: number;
}
