import { AutoMovieGeometryMath, AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanMouth,
} from "@automovie/interface";

import type { IHumanHead } from "./IHumanHead";
import type { IHumanMouth } from "./IHumanMouth";
import { archHumanLip } from "./archHumanLip";

/**
 * Courses of both borders: `(1 - side ^ power) ^ fullness` of the height at the midline.
 * Finite slope at the corners avoids an elliptical lozenge while preserving lateral vermilion fullness.
 * Broader/flatter mouths (`broad`) keep a slightly fuller lateral bar; fuller/taller mouths (`full`)
 * arch more gracefully toward the commissures by one continuous aspect law.
 * ESTIMATE: dimensionless exponents holding across child and adult mouths of both sexes.
 */
const UPPER = { broad: 2.6, full: 2.35, fullness: 1 } as const;
const LOWER = { broad: 2.8, full: 2.55, fullness: 1 } as const;
/**
 * Total vermilion height divided by mouth width (`(above - below) / width`) bounds over which
 * lip arch and Cupid's bow modulation smoothly interpolate from broader male-like lips (`broad`)
 * to fuller female-like lips (`full`), dimensionless.
 * ESTIMATE: adult means span ~0.28–0.36 (Farkas 1994); smoothstep saturates cleanly outside `[0.26, 0.38]`.
 */
const ASPECT = { broad: 0.26, full: 0.38 } as const;
/**
 * Cupid's bow: where its two peaks lie and how wide each is, as shares of half
 * the mouth, and how far the border rises to them as a share of upper vermilion height where
 * the person states no height (`riseBroad` on broader/flatter lips to `riseFull` on fuller arched lips).
 * ESTIMATE: dimensionless shares scaled by upper vermilion height and mouth width across both sexes.
 */
const BOW = { riseBroad: 0.19, riseFull: 0.25, side: 0.2, wide: 0.13 } as const;
/**
 * The corners lie this share of the mouth's width below stomion where the
 * person states no drop (~0.4 mm relaxed neutral commissure on a 50 mm mouth,
 * avoiding downward-hooked commissure tips; Farkas 1994).
 */
const FALL: number = 0.008;
/**
 * Depth of the hollow into which the corners of the mouth sink, as a share of the combined red height. ESTIMATE: ~0.6 mm soft
 * modiolus recess on 18 mm of red, avoiding a deep pinched corner notch. The measured central offset gives way to it with this power of the side.
 */
const DIMPLE: number = 0.032;
const NARROW: number = 3.563;
/**
 * The tubercle of the upper lip pushes the line down at the midline: a share of the mouth's width where the person states no height, and its
 * width as a share of half the mouth. ESTIMATE: ~0.7 mm on a 50 mm mouth, subtle natural contour without steep lateral droop.
 */
const TUBERCLE = { low: 0.014, wide: 0.237 } as const;
/** Share of the tubercle contour echoed by the lower vermilion border so its central pillow yields subtly beneath the upper tubercle without forming a dip. ESTIMATE. */
const LOWER_TUBERCLE: number = 0.25;
const TUBERCLE_TAIL: number = AutoMovieGeometryMath.exp(
  -1 / (TUBERCLE.wide * TUBERCLE.wide),
);

/**
 * Half the height at which the slit between the closed lips is cut, as a share
 * of mouth width (0.9 mm on a 50 mm mouth), bounded in millimetres (`CUT_BOUNDS`)
 * to hold at least two cells of the lips across every admitted child and adult mouth size.
 * ESTIMATE: holds across deciduous and adult mouths when scaled by mouth width.
 */
const CUT_SHARE: number = 0.9 / 50;
const CUT_BOUNDS: readonly [min: number, max: number] = [0.65, 1.15];
/** Depth of the slit behind the contact, as a share of the mouth's width. */
const BEHIND: number = 0.21;
/** Share of that depth in the corners, where the cheeks lie behind the lips. */
const CHEEK: number = 0.45;
/** The lips are closed over the first share of that depth and have parted at the second. */
const OPEN = { from: 0.4, to: 0.7 } as const;

/**
 * Lay the lips of one person on the skin of the head by the height of their red,
 * the width of the mouth and the height of the line between them.
 *
 * ESTIMATE: the courses were read on one woman. The bow is that of an average
 * upper lip, which hers lacks.
 */
export function closeHumanLips(
  head: Pick<IHumanHead, "front" | "stomion" | "landmarks">,
  { face: { mouth } }: IAutoMovieHumanHeadIdentity,
): IHumanMouth {
  const half: number = mouth.width / 2;
  const { stomion, landmarks } = head;
  const { labraleSuperius, labraleInferius } = landmarks;
  const above: number = labraleSuperius[1] - stomion;
  const below: number = labraleInferius[1] - stomion;
  // Both vermilion chords meet at the same measured point. Carry its
  // displacement from the dental arch to the sides, leaving the dimple
  // at the commissure independent of that displacement.
  const depth: number = (labraleSuperius[2] + labraleInferius[2]) / 2
    - landmarks.stomion[2];
  const dimple: number = DIMPLE * (above - below);
  const { commissureDrop = FALL *
    mouth.width, tubercleHeight = TUBERCLE.low *
    mouth.width }: IAutoMovieHumanMouth = mouth;
  const tubercleWave = (side: number): number => {
    const tubercle: number = side / TUBERCLE.wide;
    return (1 - AutoMovieGeometryMath.exp(-(tubercle * tubercle))) /
      (1 - TUBERCLE_TAIL) -
      side * side;
  };
  // On [0, 1] the squared side lies in [0, 1] and the exponential
  // numerator in [0, 1]. Bound both signs of the two authored terms.
  // The bound belongs to this curve alone. An authored replacement
  // must never inherit it by copying the rest of the profile.
  const wave = Math.abs(tubercleHeight) / (1 - TUBERCLE_TAIL);
  const middle = Object.assign(
    (side: number): number =>
      stomion - commissureDrop * side * side + tubercleHeight * tubercleWave(side),
    { range: [stomion - Math.max(0, commissureDrop) - wave,
      stomion - Math.min(0, commissureDrop) + wave] as const },
  );
  const course = (
    side: number,
    { power, fullness }: { readonly power: number; readonly fullness: number },
  ): number =>
    AutoMovieGeometryMath.pow(
      Math.max(0, 1 - AutoMovieGeometryMath.pow(Math.min(1, side), power)),
      fullness,
    );
  const aspect: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(
    ASPECT.broad,
    ASPECT.full,
    (above - below) / mouth.width,
  );
  const upperCourse = {
    power: UPPER.broad + aspect * (UPPER.full - UPPER.broad),
    fullness: UPPER.fullness,
  } as const;
  const lowerCourse = {
    power: LOWER.broad + aspect * (LOWER.full - LOWER.broad),
    fullness: LOWER.fullness,
  } as const;
  const bowRise: number = BOW.riseBroad + aspect * (BOW.riseFull - BOW.riseBroad);
  const bow: number = mouth.cupidsBowHeight ?? bowRise * above;
  const corner: number = middle(1);
  const borderHeight = (side: number, lip: "upper" | "lower"): number => {
    // The lower border echoes only a gentle share of the tubercle wave so its central pillow
    // yields beneath the upper tubercle while meeting the exact commissure height at side = 1.
    if (lip === "lower")
      return stomion - commissureDrop * side * side
        + LOWER_TUBERCLE * tubercleHeight * tubercleWave(side)
        + below * course(side, lowerCourse);
    // Of the upper border it leaves the measured peaks. Leave
    // the midline and each peak horizontally, then return to the
    // course of the upper border exactly at the commissure.
    if (side <= BOW.side)
      return labraleSuperius[1] + bow * AutoMovieGeometryUnitStepOperations.smoothstep(side / BOW.side);
    const base: number = corner + (labraleSuperius[1] - corner) * course(side, upperCourse);
    const shift: number = side - BOW.side;
    const past: number = shift / (1 - BOW.side);
    const away: number = shift / BOW.wide;
    const weight: number = (1 - past * past) * AutoMovieGeometryMath.exp(-away * away);
    return base + (labraleSuperius[1] + bow - base) * weight;
  };
  // The red, the contact and the slit ask about both lips at the
  // same station. Keep just this pair, sampling each only on demand.
  let station: number | undefined;
  let upperBorder: ReturnType<IHumanMouth["border"]> | undefined;
  let lowerBorder: ReturnType<IHumanMouth["border"]> | undefined;
  const border: IHumanMouth["border"] = (side, lip) => {
    if (side === 0) {
      const [, up, ahead] = lip === "upper" ? labraleSuperius : labraleInferius;
      return [up, ahead];
    }
    if (station === side) {
      const cached = lip === "upper" ? upperBorder : lowerBorder;
      if (cached) return cached;
    }
    const height: number = borderHeight(side, lip);
    const point = [height, head.front(side * half, height)] as const;
    if (station !== side) {
      station = side;
      upperBorder = undefined;
      lowerBorder = undefined;
    }
    if (lip === "upper") upperBorder = point;
    else lowerBorder = point;
    return point;
  };
  // Registration and contact need no distance polyline. Both rims use
  // the same lateral spacing, but only build the requested heights.
  let stations: number[] | undefined;
  function rim(lip: "upper" | "lower"): readonly (readonly [number, number])[] {
    stations ??= Array.from({ length: POINTS + 1 }, (_, i) =>
      AutoMovieGeometryMath.sin(Math.PI / 2 * i / POINTS));
    return stations.map((side) => [side * half, borderHeight(side, lip)] as const);
  }
  let upperRim: ReturnType<typeof rim> | undefined;
  let lowerRim: ReturnType<typeof rim> | undefined;
  const cut: number = Math.max(
    CUT_BOUNDS[0],
    Math.min(CUT_BOUNDS[1], CUT_SHARE * mouth.width),
  );
  // Lazily cache the invariant lateral anchor `border(0.45, "upper")[1]` used by `archHumanLip`
  // so repeated `contact(side)` queries (including per-vertex in `sealHumanLips`) do not re-sample
  // `head.front`, while keeping zero `head.front` calls when only `middle` is queried.
  let upperAnchor: number | undefined;
  const upperAhead = (at: number): number => {
    if (at !== 0.45) return border(at, "upper")[1];
    upperAnchor ??= border(0.45, "upper")[1];
    return upperAnchor;
  };
  return {
    half, middle, border, breadth: BREADTH * mouth.width, lap: LAP * mouth.width, under: UNDER * mouth.width,
    slit: {
      cut, open: OPEN,
      front: (side) => Math.max(border(side, "upper")[1], border(side, "lower")[1]),
      behind: (side) => BEHIND * mouth.width * (1 - (1 - CHEEK) * AutoMovieGeometryMath.pow(Math.min(1, side), 4)),
    },
    beside: (left, height) => {
      const line: number = middle(Math.min(1, left / half));
      if (height > line) upperRim ??= rim("upper");
      else lowerRim ??= rim("lower");
      const rims = height > line ? upperRim! : lowerRim!;
      return distanceToLip(rims, left, height, line);
    },
    contact: (side) => {
      if (side === 0) return [stomion, landmarks.stomion[2]];
      const [upper, lower]: [number, number] = [archHumanLip(upperAhead, side), border(side, "lower")[1]];
      const deep: number = depth + (dimple - depth) *
        AutoMovieGeometryMath.pow(Math.min(1, side), NARROW);
      return [middle(side), (upper + lower) / 2 - deep];
    },
  };
}
/**
 * Breadth of the skin of the lips round their red, where it starts to go under the skin of the head and that one under it, and where
 * the head begins its steep way down behind the lips, as shares of the mouth's width. Each of the two leaves the other over 3.5 mm at
 * least on a mouth of 50 mm. The head is a quarter of a millimetre under the lips where its steep way begins, because its spline swings
 * outwards before that by as much. ESTIMATE.
 */
const BREADTH: number = 0.185;
const LAP: number = 0.115;
const UNDER: number = 0.07;

/** Points of a border at which the distance to it is looked for. */
const POINTS: number = 24;

/** The red is bounded by the seal and a polyline ordered from midline to corner. */
function distanceToLip(
  rim: readonly (readonly [number, number])[], left: number, height: number, line: number,
): number {
  let low = 0, high = rim.length - 1;
  while (low + 1 < high) {
    const mid = (low + high) >>> 1;
    if (rim[mid]![0] <= left) low = mid;
    else high = mid;
  }
  const [x, y] = rim[low]!;
  const [to, end] = rim[high]!;
  if (left >= x && left < to) {
    const rise = y + (end - y) * (left - x) / (to - x);
    if (Math.abs(height - line) <= Math.abs(rise - line)) return 0;
  }
  let least = distance(low);
  // The bow need not be convex. Stop only when the horizontal
  // separation alone rules out every remaining chord on this side.
  for (let i = low - 1; i >= 0 && left - rim[i + 1]![0] <= least; --i)
    least = Math.min(least, distance(i));
  for (let i = high; i + 1 < rim.length && rim[i]![0] - left <= least; ++i)
    least = Math.min(least, distance(i));
  return least;

  function distance(i: number): number {
    const [a, b] = rim[i]!;
    const dx = rim[i + 1]![0] - a;
    const dy = rim[i + 1]![1] - b;
    const h = left - a, k = height - b;
    const t = Math.min(1, Math.max(0, (h * dx + k * dy) / (dx * dx + dy * dy)));
    return AutoMovieGeometryMath.hypot(h - t * dx, k - t * dy);
  }
}
