import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import { joinHumanNeckSide } from "../limb/joinHumanNeckSide";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanHeadBack } from "./IHumanHeadBack";
import { borderHumanJaw } from "./borderHumanJaw";
import { prepareHumanSubmentalArc } from "./prepareHumanSubmentalArc";
import { roundHumanJaw } from "./roundHumanJaw";

type ISkin = (place: number, direction: number, section?: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;
type ICarry = (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;
type ICheek = (place: number, direction: number, point?: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;
type ISection = (place: number) => AutoMovieVector3Tuple;
type ISections = (direction: number, heights: IHeights) => { readonly floor: IFloor; readonly at: ISection };

/** Measured places of the left side and the median chin and throat, in millimetres. */
interface IEnds {
  readonly tragion: AutoMovieVector3Tuple;
  readonly gonion: AutoMovieVector3Tuple;
  /** Half breadth of the soft tissue where the angle is buried. */
  readonly covering?: (up: number, ahead: number) => number;
  readonly menton: AutoMovieVector3Tuple;
  /** Intersection of the submental and neck tangents. The skin rounds this corner. */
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
  /** Excess squared chord on the horizontal plane over the change of squared radius. */
  readonly bow: number;
  /** Share of the rise that levels off tangent to the jaw from below. */
  readonly shelf: number;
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
/** ESTIMATE: the neck ends a few millimetres below a free mandibular border, as a share of the step to the jaw. */
const DROP: number = 0.12;
/** Half the way in bones over which the fold between neck and floor is rounded. ESTIMATE: some 9 mm. */
const FOLD: number = 0.14;
/** Way in bones over the angle of the jaw past which no round of its border reaches. */
const BORDER: number = 0.28;
/** Radius of the neck fold described at LEAVE, 10 mm on a 106 mm jaw. */
const ROUND: number = 10 / 53;
/**
 * ESTIMATE: the border has a radius of 6 mm on a 106 mm jaw, twice
 * that with the skin and fat over it. A section running along the
 * angle sees only the bone, a transverse one the whole cushion.
 */
const EDGE: number = 6 / 53;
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
  precision: number = 1,
): (
  carry?: ICarry,
) => ISkin {
  const { up, middle, square, hollow, line, nape, close, breadth: skull, lean: narrowing }: IHumanHeadBack = back;
  const { tragion, gonion, menton, cervical }: IEnds = ends;
  const { gonion: jaw, jawSide, masseter, zygion, eurion } = HUMAN_HEAD_SITES.landmarks;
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
    const a = heights[i]!;
    const b = heights[i + 1]!;
    const share = at - i;
    return { foot: a.foot + share * (b.foot - a.foot), high: a.high + share * (b.high - a.high) };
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
  const endShift: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    cervical,
    nape(ends.throatPlace, 90),
  );
  /** Heights between which the side passes from the neck to the breadth of the jaw. */
  const leave: number = skin(LEAVE * jaw.place, 0)[1];
  /**
   * Height of the angle of the jaw on the form. The map takes it to the person's own height, so the side has the breadth of the jaw there
   * already. Both laws of the side meet at the higher of its heights there and before the side. Between the two the side would jump.
   */
  const sideAnchor: AutoMovieVector3Tuple = skin(jaw.place, 0);
  const reached: number = Math.max(
    sideAnchor[1],
    skin(jaw.place, jaw.direction)[1],
  );
  // The side outline and the scale under the hollow both use this
  // same horizontal radius. Keep their common reading in millimetres.
  let sideHeight: number | undefined;
  let sideWidth: number = 0;
  const neckWidth = (height: number): number => {
    if (!Object.is(height, sideHeight)) {
      sideWidth = neckAt(height, 0, beneath)[0];
      sideHeight = height;
    }
    return sideWidth;
  };
  const outline: (height: number) => number = joinHumanNeckSide(
    neckWidth,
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
  const faced = (
    place: number, direction: number, section?: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple => {
    const point = section ??
      (direction === 0 ? sideRow(place).point : skin(place, direction));
    const x = direction < BEFORE ? point[0] * widen(place, direction) : point[0];
    return [x, point[1], point[2]];
  };
  // The neck starts turning out at the level of the same row at
  // the side. In profile, raising successive columns while the jaw
  // descends makes the two outlines cross. The departure line can
  // descend with the border once that border is low enough.
  const sideLevel: number = skin(borderHumanJaw(0).place, 0)[1];
  const radius: number = ROUND * gonion[0];
  // Continue the lean of the cheek down to a level border. The
  // slope goes to zero linearly over one neck radius, so the
  // terminal drop is half the initial slope times that distance.
  // A return to the original width below would form a second lip.
  const reach = Math.max(0, Math.min(radius, reached - leave));
  const step = TANGENT * reach;
  const lean = step > 0 ? (sideAt(reached + step) - wide) / step : 0;
  // Adjacent columns must leave the neck in the same order as
  // their borders. A change of drop with the breadth of the lower
  // neck makes the departure line climb where the jaw descends.
  const drop: number = (reached - leave) * DROP;
  const floorOf = (direction: number, own: IHeights, cheek: ICheek): IFloor => {
    const { place, throatward, border: over }: ReturnType<typeof borderHumanJaw> = borderHumanJaw(
      direction,
    );
    const border: AutoMovieVector3Tuple = cheek(over, direction);
    const median: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(...FRONT, direction);
    const borderRadius: number = AutoMovieGeometryMath.hypot(border[0], border[2] - sideNeck[2]);
    // The drop is a vertical measurement. A station on a tilted neck
    // need not have the nominal elevation used to parameterize it.
    const free = border[1] - drop - throatward * (menton[1] - cervical[1] - drop);
    // A tangent parabola replaces the corner over one neck fillet.
    const gap = Math.max(0, radius - Math.abs(free - sideLevel));
    const level = Math.min(free, sideLevel) - (gap > 0 ? gap * gap / (4 * radius) : 0);
    // The linear height is exact on an untilted neck. On a curved
    // one it gives one end of the bracket, so only the other end
    // needs a second section. Keep the point from the last probe.
    let station = median === 1 ? endLevel : level;
    let contact = neckAt(station, direction, own);
    const miss = contact[1] - level;
    let held = level;
    if (median < 1 && Math.abs(miss) > LEVEL_TOL * precision) {
      const top = own.foot + 2 * (own.high - own.foot) / hollow.place;
      const low = miss > 0 ? own.foot : Math.max(own.foot, level);
      const high = miss < 0 ? top : Math.min(top, level);
      if (low < high) {
        const atLevel = (y: number) => y === level ? miss : neckAt(y, direction, own)[1] - level;
        const below = atLevel(low);
        const above = atLevel(high);
        if (below < 0 && above > 0)
          held = AutoMovieGeometryMath.bracketedRoot((y) => {
            if (y === low) return below;
            if (y === high) return above;
            station = y;
            contact = neckAt(y, direction, own);
            return contact[1] - level;
          }, low, high, LEVEL_TOL * precision);
      }
    }
    const height = (1 - median) * held + median * endLevel;
    const shift: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(endShift, median);
    const neck: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
      station === height ? contact : neckAt(height, direction, own),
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
    const long: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(border, neck)) / (over - place);
    const past: AutoMovieVector3Tuple = cheek(over + NEXT, direction);
    const share: number = Math.min(1, (from - low) / (high - low));
    const start: number = low + share * (high - low);
    // Keep the speed of the form here. Beside the jaw the same row
    // also samples another height on the neck, with a different tangent.
    const incoming = (1 - LEAVE) * place * share *
      (high - skin(LEAVE * place - TANGENT, direction)[1]) / TANGENT;
    const rise = border[1] - neck[1];
    // Compare the two ends of this floor, not a wider section at
    // the foot of the neck. Only a projecting jaw can level off.
    // On a short span the round itself sets the required width.
    const neckRadius = AutoMovieGeometryMath.hypot(neck[0], neck[2] - sideNeck[2]);
    const overhang = borderRadius - neckRadius;
    const width = Math.max(radius, rise);
    const dx = border[0] - neck[0];
    const dz = border[2] - neck[2];
    return {
      places: [place, over],
      shelf: overhang <= 0 ? 0 : (1 - median) * (overhang >= width ? 1 : AutoMovieGeometryUnitStepOperations.smoothstep(overhang / width)),
      border,
      neck,
      bow: median === 1 ? 0 : (1 - median) * Math.max(0,
        dx * dx + dz * dz - Math.abs(overhang) * (borderRadius + neckRadius)),
      height,
      shift,
      past,
      low,
      share,
      start,
      excess: height > start ? incoming - (height - start) : 0,
      slopes: [
        Math.min(STEEP, (height - start) / ((1 - LEAVE) * place * long)),
        Math.min(STEEP, AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(past, border)) / (NEXT * long)),
      ],
    };
  };
  // A fitted field can already return to zero near the ramus. Fading
  // it a second time shortens the rise and creases the cheek. Join the
  // displacement at the border to the stationary side with one cubic.
  // The jaw round takes its tangent from this curve.
  const middleOfRamus = (jaw.place + zygion.place) / 2;
  const carried = (place: number, direction: number): boolean =>
    place >= eurion.place || direction >= masseter.direction;
  const prepareCheek = (carry: ICarry): ICheek => {
    type IAngle = {
      readonly place: number;
      readonly foot: number;
      readonly slope: number;
      readonly lift: number;
      readonly shift: AutoMovieVector3Tuple;
    };
    // Retain only the drawing lattice and the current off-grid
    // meridian while its floor and both tangents are prepared.
    let angles: Map<number, IAngle> | undefined;
    let last: (IAngle & { readonly direction: number }) | undefined;
    const angleAt = (direction: number, at: number, sample: AutoMovieVector3Tuple): IAngle => {
      if (last?.direction === direction) return last;
      const found = angles?.get(direction);
      if (found) return found;
      const folds = direction > 0 ? borderHumanJaw(direction) : undefined;
      const place = folds?.border ?? jaw.place;
      const foot = folds?.place ?? place;
      const point = at === place ? sample : faced(place, direction);
      // The side fixes both end slopes. Towards the free border
      // the floor takes its tangent from the cheek. Releasing the
      // lower slope gives the minimum-bending cubic with zero
      // second derivative there and zero value and slope above.
      const slope = 1.5 * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, jawSide.direction, direction);
      const shift = AutoMovieGeometrySolidVector.sub(carry(point), point);
      // Account for the lift of the angle in the distance available
      // to release the breadth. At the fixed side keep both slopes.
      // The vertical Hermite curve stays ordered while 1.5 lifts
      // fit in the span, its peak speed being 1.5 times the mean.
      const span = slope > 0 && shift[1] > 0 ? skin(middleOfRamus, direction)[1] - point[1] : 0;
      const lift = span > 0 ? shift[1] / Math.max(span - shift[1], shift[1] / 2) : 0;
      const angle = { direction, place, foot, slope, lift, shift };
      if (Number.isInteger(4 * direction)) {
        angles ??= new Map();
        angles.set(direction, angle);
      } else last = angle;
      return angle;
    };
    return (place, direction, point = faced(place, direction)) => {
      if (carried(place, direction)) return carry(point);
      // The front of the ramus runs from the chewing muscle to the
      // arch. The measured points on that line still move in full.
      const front = masseter.direction + (zygion.direction - masseter.direction) *
        AutoMovieGeometryUnitStepOperations.smoothstepBetween(masseter.place, zygion.place, place);
      if (direction >= front) return carry(point);
      const share = AutoMovieGeometryUnitStepOperations.smoothstepBetween(jawSide.direction, front, direction);
      if (place >= middleOfRamus) {
        const high = AutoMovieGeometryUnitStepOperations.smoothstepBetween(zygion.place, eurion.place, place);
        const weight = share + (1 - share) * high;
        return weight === 0 ? point : AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(carry(point), point), weight));
      }
      const angle = angleAt(direction, place, point);
      const t = (place - angle.place) / (middleOfRamus - angle.place);
      // Carry the released tangent back only across the floor.
      // Its Hermite basis vanishes with zero slope at the neck.
      // A straight extrapolation magnifies the fitted offset on
      // the side just where it is blending into the lower neck.
      const under = place < angle.place && place > angle.foot
        ? (place - angle.foot) / (angle.place - angle.foot)
        : 0;
      // Only the breadth takes the free slope. Releasing the
      // height too would subtract 1.5 times the lift of the jaw
      // from the available rise at the border and compress the
      // first few millimetres of cheek into a second fold.
      const rest = t <= 0 ? under : 1 - t;
      const weight = t <= 0 ? 1 : rest * rest * (1 + 2 * t);
      // Divide the actual rise (linear rise minus the Hermite
      // lift already lost) by the remaining height. Continue
      // its initial speed below the border for a common tangent.
      const u = t + angle.lift * t * (1 - t) * (1 - 2 * t);
      // Blend the two boundary conditions on the displacement.
      // The side is clamped in station space. The free border
      // releases in physical height, however close to the side.
      const free = t <= 0
        ? 1 - 1.5 * (1 + angle.lift) * t * rest * rest
        : (1 - u) * (1 - u) * (1 + 0.5 * u);
      const aside = weight + angle.slope / 1.5 * (free - weight);
      const side: AutoMovieVector3Tuple = [
        point[0] + angle.shift[0] * aside,
        point[1] + angle.shift[1] * weight,
        point[2] + angle.shift[2] * weight,
      ];
      if (share === 0 || place === angle.place) return side;
      return AutoMovieGeometrySolidVector.add(side, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(carry(point), side), share));
    };
  };
  /** Station of the neck on a column that will turn out onto the floor. */
  const stationOf = (place: number, floor: IFloor, y: number): number => {
    const { places: [end], low, start, excess } = floor;
    if (place <= LEAVE * end) return low + floor.share * (y - low);
    const t = (place / end - LEAVE) / (1 - LEAVE);
    const s = 1 - t;
    const rise = floor.height - start;
    // Rational Hermite with the chord's speed at the throat. The
    // middle controls stay ordered even on a short rising interval.
    const along = excess === 0 ? t : t + s * s * excess * t / (rise + Math.max(0, excess - rise) * s * t);
    return start + along * rise;
  };
  /** Skin before the angle of the jaw: the neck, the floor up to the border and the face above it. */
  const under = (
    place: number,
    direction: number,
    own: IHeights,
    cheek: ICheek,
    floor: IFloor,
  ): AutoMovieVector3Tuple => {
    const { places: [end, over], neck, border, slopes: [first, last] } = floor;
    if (place >= over) return cheek(place, direction);
    if (place <= end) {
      const below = place <= LEAVE * end;
      const station = stationOf(place, floor, below ? skin(place, direction)[1] : floor.start);
      const point = neckAt(station, direction, own);
      if (below) return point;
      const t = (place / end - LEAVE) / (1 - LEAVE);
      return AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(floor.shift, AutoMovieGeometryUnitStepOperations.smoothstep(t)));
    }
    // A place runs over both folds as fast as before them, so that each round lies as much on the floor as beside it.
    const way: number = (place - end) / (over - end);
    const share: number = shareOf(way, first, last);
    const on: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
      [1 - share, neck],
      [share, border],
    ]);
    // A free floor rises out of the neck and levels at the border.
    // Preserve the chord slope at the throat and meet the border
    // with zero slope and curvature. The derivative of this quartic
    // is (1 - t)^2 (1 + 8t), so a rising floor cannot turn back.
    on[1] += floor.shelf * (border[1] - neck[1]) * share * share * (1 - share) * (3 - 2 * share);
    // At fraction t the squared radius of a chord falls below the
    // interpolation of the squared end radii by t(1-t) times its
    // squared length. Restore only the excess that would make it
    // turn inward at the smaller end. Equal radii give a circle.
    // An already outgoing chord keeps its tangent at the jaw.
    if (floor.bow === 0) return on;
    const z = on[2] - sideNeck[2];
    const squared = on[0] * on[0] + z * z;
    if (squared === 0) return on;
    const scale = Math.sqrt(1 + share * (1 - share) * floor.bow / squared);
    return [on[0] * scale, on[1], sideNeck[2] + z * scale];
  };
  /** Replace the corner of the neck and the floor by the circle tangent to both. The
   * tangent distance is radius times the tangent of half the turn. Offset the skin
   * along the bisector only, preserving its curvature outside the round. The skin over
   * the border bends on its own, so that round replaces it instead. */
  const prepareFloor = (
    direction: number,
    own: IHeights,
    cheek: ICheek,
    floor: IFloor,
  ): ISection => {
    const { places: [end, over], neck, border, start, slopes: [first, last] } = floor;
    const read: ISection = (place) => under(
      place,
      direction,
      own,
      cheek,
      floor,
    );
    // The submental tangent extends from menton to the virtual C-point.
    // Turning only below C would hook back inside the neck. Use the
    // same bounded two-sided round through the median as on its flanks.
    const chin: number = 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(...FRONT, direction);
    const way = AutoMovieGeometrySolidVector.sub(border, neck);
    const length = AutoMovieGeometrySolidVector.norm(way);
    const entering = AutoMovieGeometrySolidVector.unit(direction === 90 ? way : AutoMovieGeometrySolidVector.sub(read(end + TANGENT), neck));
    const exiting = direction === 90 ? entering : AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(border, read(over - TANGENT)));
    const before = AutoMovieGeometrySolidVector.sub(neck, neckAt(start, direction, own));
    // A chord over the full neck leaves a corner on curved skin.
    const rising = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(neck, read(end - TANGENT)));
    if (!entering || !exiting || !rising) return read;
    // Half the squared chord on the unit sphere gives 1 - cos(turn).
    const fold = (
      from: AutoMovieVector3Tuple,
      to: AutoMovieVector3Tuple,
      radius: number,
    ): number => {
      const cos: number = AutoMovieGeometryMath.clamp(AutoMovieGeometrySolidVector.dot(from, to), -1, 1);
      return cos === -1
        ? length
        : radius * Math.sqrt((1 - cos) / (1 + cos));
    };
    // In a short floor the rounds of both its ends can meet but cannot cross.
    const low: number = Math.min(
      AutoMovieGeometrySolidVector.norm(before),
      fold(rising, entering, radius),
      length / 2,
    );
    const rise: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(floor.past, border)) / NEXT;
    // Support of the elliptical section in the direction of the
    // floor tangent, with semiaxes one and two bone radii.
    const angle = AutoMovieGeometryMath.radians(direction);
    const across = exiting[0] * AutoMovieGeometryMath.cos(angle) + exiting[2] * AutoMovieGeometryMath.sin(angle);
    const edgeRadius: number = EDGE * gonion[0] * Math.sqrt(1 + 3 * across * across);
    const turn: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(entering, rising);
    const sin2: number = Math.min(1, AutoMovieGeometrySolidVector.dot(turn, turn) / 4);
    const profile = prepareHumanSubmentalArc(
      (place) => skin(place, direction), floor.places, direction, way, length, low, radius, 1 - chin,
    );
    const rounded: ISection = (place) => {
      const point = read(place);
      if (place <= LEAVE * end || place >= over) return point;
      const d: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, neck));
      if (d >= low) {
        if (!profile || place <= end) return point;
        return profile(point, shareOf((place - end) / (over - end), first, last));
      }
      // Rationalize the difference of the circle and its tangent so that
      // both the offset and its derivative vanish at the point of contact.
      const divisor: number = low - sin2 * d +
        Math.sqrt((1 - sin2) * (low * low - sin2 * d * d));
      const scale = (low - d) * (low - d) / (2 * divisor);
      return [point[0] + turn[0] * scale, point[1] + turn[1] * scale, point[2] + turn[2] * scale];
    };
    if (rise === 0) return rounded;
    // Where the neck covers the angle, the cheek rises out of the
    // throat round itself. Move the contact back along that round
    // as the exposed shelf disappears. A floor travelling around an
    // uncovered neck still needs its own arc even at constant radius.
    const buried: number = ends.covering ? chin - floor.shelf : 0;
    // The median floor must reach menton. Shrink the contact on
    // the floor to that point, but keep the other one on the chin.
    // Collapsing both leaves the fitted cheek's slope at menton.
    const contact = chin === 1 ? over : HUMAN_HEAD_SITES.chin + chin * (over - HUMAN_HEAD_SITES.chin);
    const edge: ReturnType<typeof roundHumanJaw> = roundHumanJaw(
      rounded, [over, contact + chin * Math.min(BORDER, edgeRadius / rise), contact], {
        border, way: exiting, room: length - low,
        back: (far) => {
          if (buried === 1) return end;
          const along: number = (1 - buried) * (far <= 0 ? 1 : 1 - chin * far / length);
          return along === 1 ? over : end + (over - end) * AutoMovieGeometryMath.bracketedRoot(
            (way) => shareOf(way, first, last) - along, 0, 1, WAY_TOL * precision,
          );
        },
      },
    );
    if (!edge) return rounded;
    return (place) => place > edge.from && place < edge.to ? edge.at(place) : rounded(place);
  };
  /** The side of a broad neck continues up to its contact with the jaw. */
  const covered = (point: AutoMovieVector3Tuple, direction: number, shelf: number): AutoMovieVector3Tuple => {
    const [x, y, z] = point;
    if (!ends.covering || y >= gonion[1] + radius || y <= cervical[1] - radius || direction >= FRONT[1]) return point;
    // A buried border has no exposed edge at the level of the
    // angle. Roll the neck out over one radius on either side.
    const support = ends.covering(Math.min(y, gonion[1]), z);
    const extra = support - x;
    const half = Math.min(radius, support);
    if (extra <= -half) return point;
    // The parabola touches both outlines at their respective
    // ends. A hard maximum cuts a groove where they cross.
    const over = extra >= half ? extra : (extra + half) * (extra + half) / (4 * half);
    const front = 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(...FRONT, direction);
    const fade = AutoMovieGeometryUnitStepOperations.smoothstepBetween(cervical[1] - radius, cervical[1], y) *
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(gonion[1] + radius, gonion[1] - radius, y);
    return [x + over * shelf * front * fade, y, z];
  };
  /** Skin beside the jaw. */
  // The border descends monotonically from the angle to the chin.
  const aboveJaw = (place: number, direction: number): boolean => {
    if (place >= jaw.place + BORDER) return true;
    const { jawFront } = HUMAN_HEAD_SITES.landmarks;
    if (direction < jawFront.direction) return false;
    const span = jawFront.place + BORDER - HUMAN_HEAD_SITES.chin;
    return place >= HUMAN_HEAD_SITES.chin + span * (1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(...FRONT, direction));
  };
  const before = (
    place: number,
    direction: number,
    own: IHeights,
    cheek: ICheek,
    section: ISections,
    rawPoint?: AutoMovieVector3Tuple,
    sharedNeck?: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple => {
    if (aboveJaw(place, direction)) return cheek(place, direction, faced(place, direction, rawPoint));
    // The side climbs from the neck over the full ramus. Blend
    // that rise into the floor as far as the back of the jaw.
    // Completing it already at the first side station makes adjacent
    // meridians run back across one another in horizontal sections.
    const t = direction / HUMAN_HEAD_SITES.landmarks.jawBack.direction;
    if (t >= 1) return covered(section(direction, own).at(place), direction, 1);
    if (sharedNeck && AutoMovieGeometryUnitStepOperations.smoothstepBetween(leave, reached, rawPoint![1]) === 0) return sharedNeck;
    const point = faced(place, direction, rawPoint);
    const y = point[1];
    const rise = AutoMovieGeometryUnitStepOperations.smoothstepBetween(leave, reached, y);
    const side = (): AutoMovieVector3Tuple => {
      if (rise >= 1) return cheek(place, direction, point);
      const base: AutoMovieVector3Tuple = sharedNeck ?? belowHollow(y, direction, own);
      if (rise <= 0) return base;
      return AutoMovieGeometrySolidVector.combine([[1 - rise, base], [rise, cheek(place, direction, point)]]);
    };
    if (t <= 0) return side();
    const { floor, at } = section(direction, own);
    const [end, over] = floor.places;
    // The underside starts at the side with zero slope and
    // curvature. The quartic t³(4 - 3t) does this with zero
    // slope at the opposite end. Above the border the ramus
    // already turns: keep the ordinary clamped cubic there.
    // Their difference is 3t²(1-t)². Release that correction
    // over the same floor, preserving both end tangents.
    const bow = t * (1 - t);
    const shelf = AutoMovieGeometryUnitStepOperations.smoothstep(t) - 3 * bow * bow * AutoMovieGeometryUnitStepOperations.smoothstepBetween(over, end, place);
    const blend = (): AutoMovieVector3Tuple => AutoMovieGeometrySolidVector.combine([[1 - shelf, side()], [shelf, at(place)]]);
    // Two stations on a curved neck do not have their chord on
    // the neck. Interpolate the station while both skins coincide
    // and release it with the first of the two departures.
    if (place >= end || rise === 1) return covered(blend(), direction, shelf);
    const together = (1 - rise) * (1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(LEAVE * end, end, place));
    const shared = neckAt(y + shelf * (stationOf(place, floor, y) - y), direction, own);
    return covered(together === 1 ? shared : AutoMovieGeometrySolidVector.combine([[together, shared], [1 - together, blend()]]), direction, shelf);
  };
  // A row of directions shares one `skin(place, 0)` sample and side breadth.
  // Keep only the last `place` so repeated directions read the form once with O(1) memory.
  let lastSide: {
    readonly place: number;
    readonly point: AutoMovieVector3Tuple;
    readonly own: number;
    readonly spread: number;
    readonly high: number;
  } | undefined;
  const sideRow = (place: number) => {
    if (lastSide && lastSide.place === place) return lastSide;
    const point: AutoMovieVector3Tuple = place === jaw.place ? sideAnchor : skin(place, 0);
    const [aside, height]: AutoMovieVector3Tuple = point;
    // The first interior cheek query can need the border before
    // a row there is ever drawn. Its outline was measured above.
    const own: number = aside > 0 && height < up
      ? height === reached ? wide : sideAt(height)
      : 0;
    const high: number = aside > 0 && height >= up ? close(point)[0] : 0;
    const drop = Math.min(reach, reached - height);
    const spread = drop > 0
      ? wide - lean * drop * (1 - drop / (2 * reach)) - own
      : 0;
    lastSide = { place, point, own, spread, high };
    return lastSide;
  };
  /** How much farther aside the skin lies than the form so that the side has its breadth. */
  const widen = (place: number, direction: number): number => {
    const { point, own, spread, high } = sideRow(place);
    const [aside, height]: AutoMovieVector3Tuple = point;
    // The vault closes to a point, which has no breadth to share.
    if (aside <= 0) return 1;
    // Under the angle the side runs in to the neck, and the border of the jaw before it does not.
    const breadth: number = height >= up
      ? high
      : height >= reached
        ? own
        : own + spread * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, BESIDE, direction);
    const ratio: number = breadth / aside;
    // Up to where the floor has taken over from the side, the skin keeps the whole breadth. An own section of the face showing through
    // beside the ear would go in and out once more there.
    return 1 + (ratio - 1) * (1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(BESIDE, BEFORE, direction));
  };
  const belowHollow = (
    y: number,
    direction: number,
    own: IHeights,
    contact: AutoMovieVector3Tuple = neckAt(y, direction, own),
    widths?: readonly [side: number, neck: number],
  ): AutoMovieVector3Tuple => {
    const [x, height, ahead] = contact;
    if (y <= leave) return [x, height, ahead];
    return [
      direction === 0
        ? widths?.[0] ?? sideAt(y)
        : x * (widths?.[0] ?? sideAt(y)) / (widths?.[1] ?? neckWidth(y)),
      height,
      ahead,
    ];
  };
  const slopes = new Map<number, AutoMovieVector3Tuple>();
  const hollowNecks = new Map<number, AutoMovieVector3Tuple>();
  const leaveHeights = new Map<number, number>();
  // A measured hollow can be level with the tragion. Then the next
  // available section of the skull is the foot of the vault. The
  // posterior section and the displacement share this upper end.
  const finish = tragion[1] > hollow.up ? tragion[1] : up;
  // Every meridian meets the same three horizontal sections in the
  // tangent calculation. Only its own contact with the neck varies.
  const prepareTangent = (step: number) => {
    const at = sideAt(hollow.up);
    const below = hollow.up - step;
    return {
      here: [at, sideNeck[0]] as const,
      lower: below > leave ? [sideAt(below), neckWidth(below)] as const : undefined,
      side: sideAt(hollow.up + step) - at,
      depth: line(hollow.up + step) - line(hollow.up),
    };
  };
  let tangent: ReturnType<typeof prepareTangent> | undefined;
  const behind = (
    point: AutoMovieVector3Tuple,
    direction: number,
    own: IHeights,
    share: number,
  ): AutoMovieVector3Tuple => {
    const y = point[1];
    if (y >= up) return close(point);
    if (y <= hollow.up) return belowHollow(y, direction, own);
    const heart: number = middle +
      (sideNeck[2] -
      middle) * (1 -
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(hollow.up, up, y));
    const wide = sideAt(y);
    const deep = heart - line(y);
    const aside = point[0] / wide;
    const away = (heart - point[2]) / deep;
    const far: number = AutoMovieGeometryMath.hypot(aside, away);
    const cos = aside / far;
    const sin = away / far;
    // Introduce the fullness between the skull axes with zero
    // curvature at the hollow. Otherwise the diagonal can swell
    // while the neck still narrows. The cubic section share times
    // this factor gives t³(4 - 3t), tangent to the skull at the ear.
    const span: number = finish - hollow.up;
    const t: number = (y - hollow.up) / span;
    const fullness: number = share === 1 ? 1 : t * (4 - 3 * t) / (3 - 2 * t);
    const out: number = 1 + 4 * square * fullness * cos * cos * sin * sin;
    const skull: AutoMovieVector3Tuple = [
      wide * cos * out,
      y,
      heart - deep * sin * out,
    ];
    if (share === 1) return skull;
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
    // The section has the position of the neck at the hollow but its
    // slope follows only the side and the median. Continue the missing
    // slope with the cubic Hermite basis that vanishes at the end.
    let change = slopes.get(direction);
    if (!change) {
      // One-sided finite difference on coordinates near 1700 mm: a step of
      // `1e-4 * span` (~0.006 mm) keeps truncation error ~1e-4 while reducing
      // float64 cancellation by 10^4x relative to `sqrt(EPSILON) * span`.
      const step = 1e-4 * span;
      tangent ??= prepareTangent(step);
      const here = belowHollow(hollow.up, direction, own, neckAtHollow, tangent.here);
      const lower = AutoMovieGeometrySolidVector.sub(here, belowHollow(hollow.up - step, direction, own, undefined, tangent.lower));
      // The centre of the upper section leaves the neck with zero slope.
      const upper: AutoMovieVector3Tuple = [
        tangent.side * neckAside / sideNeck[0],
        step,
        tangent.depth * (sideNeck[2] - neckAhead) / deepNeck,
      ];
      change = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(lower, upper), span / step);
      if (Number.isInteger(4 * direction)) slopes.set(direction, change);
    }
    return AutoMovieGeometrySolidVector.combine([
      [1 - share, shaped],
      [share, skull],
      [t * (1 - t) * (1 - t), change],
    ]);
  };
  // Spacing usually hands the latest point on each drawing meridian
  // straight to the map. Keep only that reading on this head. A search
  // that ran ahead of the emitted row must read the earlier height again
  // because the neck blend can move its point vertically.
  const latest = new Map<number, { point: AutoMovieVector3Tuple; place: number; height: number }>();
  const left = (
    place: number,
    direction: number,
    carry: ICarry | undefined,
    cheek: ICheek,
    section: ISections,
    sample?: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple => {
    const own: IHeights = heightsAt(direction);
    const passed: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, BEHIND, -direction);
    // Under the hollow the section already lies on the neck and widens
    // to the jaw with the side. Only the shift of the map runs in from
    // where a rear section would leave the neck. Fading the section
    // itself back to the neck would lose the breadth and the slope of
    // the side wherever the hollow lies over the jaw.
    // In the transition both laws start on the same section.
    const rawPoint = passed > 0 && passed < 1 ? skin(place, direction) : undefined;
    // At the back of the ramus the two blends meet the very same
    // neck section. Retain both blend weights and their rounding.
    const sharedNeck = rawPoint && rawPoint[1] < up && rawPoint[1] <= hollow.up
      ? belowHollow(rawPoint[1], direction, own)
      : undefined;
    const ahead = passed >= 1 ? undefined : before(place, direction, own, cheek, section, rawPoint, sharedNeck);
    if (passed <= 0) return ahead!;
    const drawn = sample && passed === 1 ? sample : undefined;
    const saved = drawn && latest.get(direction);
    const height = saved && saved.point === drawn && Object.is(saved.place, place) ? saved.height : undefined;
    const point = height === undefined ? rawPoint ?? skin(place, direction) : drawn!;
    const y = height ?? point[1];
    // The fitted neck owns the lower end. Carrying it again
    // displaces the shared section and puts a roll below the ear.
    const rise = AutoMovieGeometryUnitStepOperations.smoothstepBetween(hollow.up, finish, y);
    // A wholly posterior sample already has the skull and neck blend.
    // Its original section height still sets the release of the map.
    const base = drawn ?? sharedNeck ?? behind(point, direction, own, rise);
    if (!carry && passed === 1 && !drawn && Number.isInteger(4 * direction)) {
      const row = latest.get(direction);
      if (row) {
        row.point = base;
        row.place = place;
        row.height = y;
      } else latest.set(direction, { point: base, place, height: y });
    }
    let rear = base;
    if (carry && rise === 1) rear = carry(base);
    else if (carry && rise !== 0) {
      let leaveHeight = leaveHeights.get(direction);
      if (leaveHeight === undefined) {
        leaveHeight = skin(LEAVE * jaw.place, direction)[1];
        if (Number.isInteger(4 * direction))
          leaveHeights.set(direction, leaveHeight);
      }
      // A higher mandibular departure delays the facial map.
      // Otherwise it shares the rise and tangent of the section.
      const share = leaveHeight > hollow.up && leaveHeight < finish
        ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(leaveHeight, finish, y)
        : rise;
      if (share !== 0) rear = AutoMovieGeometrySolidVector.add(base, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(carry(base), base), share));
    }
    return ahead ? AutoMovieGeometrySolidVector.combine([[1 - passed, ahead], [passed, rear]]) : rear;
  };
  return (carry) => {
    // The 0.75 degree drawing and 4 degree search net share a quarter-degree
    // lattice. Reuse exactly those meridians on this mapped head, without
    // retaining the intervening directions of individual search steps.
    const cheek: ICheek = carry
      ? prepareCheek(carry)
      : (place, direction, point) => point ?? faced(place, direction);
    const floors = new Map<number, ReturnType<ISections>>();
    const section: ISections = (direction, own) => {
      const found = floors.get(direction);
      if (found) return found;
      const floor = floorOf(direction, own, cheek);
      const read = { floor, at: prepareFloor(direction, own, cheek, floor) };
      if (Number.isInteger(4 * direction)) floors.set(direction, read);
      return read;
    };
    return (place, direction, sample) => {
      const turn: number = direction + 90 -
        360 * Math.floor((direction + 90) / 360) -
        90;
      // On this part of the face the entire deformation is the map.
      // The jaw, ramus, back and neck have their own release laws.
      if (turn >= 0 && turn <= 90 && aboveJaw(place, turn))
        return cheek(place, turn, sample);
      return turn > 90
        ? reflectHumanPoint(left(place, 180 - turn, carry, cheek, section))
        : left(place, turn, carry, cheek, section, sample);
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
