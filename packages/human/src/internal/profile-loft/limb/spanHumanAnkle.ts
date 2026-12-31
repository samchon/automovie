import { HUMAN_LIMB_DIRECTIONS } from "./HUMAN_LIMB_DIRECTIONS";
import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";

/**
 * Least breadth across the ankle bones in millimetres, before adding the instep.
 *
 * The peaks are staggered, so jaws square to the leg can read too wide. The
 * free leg alone also admits a shorter oblique span through the space the
 * instep will fill. Keep both jaws beside the joint. ESTIMATE across builds
 * and ages, a bone reaches 14 mm fore and aft at 36 mm from the joint,
 * giving about 22 degrees either way. A step of at most six degrees leaves
 * the nearest jaw within three degrees (0.14% cosine loss on a fixed span).
 *
 * @param radii The fitted section at whole degrees from 0 through 359.
 */
export function spanHumanAnkle(radii: ArrayLike<number>): number {
  const high = new Float64Array(TURNS.length);
  const low = new Float64Array(TURNS.length);
  for (const { ray, weights } of PAIRS) {
    const first = radii[ray]!;
    const other = radii[ray + 180]!;
    for (let i = 0; i < weights.length; ++i) {
      const weight = weights[i]!;
      const scale = Math.abs(weight);
      high[i] = Math.max(high[i]!, scale * (weight < 0 ? other : first));
      low[i] = Math.max(low[i]!, scale * (weight < 0 ? first : other));
    }
  }
  let least = Infinity;
  for (let i = 0; i < TURNS.length; ++i) least = Math.min(least, high[i]! + low[i]!);
  return least;
}

const TURNS = [-22, -16, -11, -5, 0, 5, 11, 16, 22] as const;

// Use the nearest tape ray to each drawing column. Opposite rays have
// opposite projections and share the same weight in magnitude.
const PAIRS = HUMAN_LIMB_DIRECTIONS.slice(0, HUMAN_LIMB_DIRECTIONS.length / 2).map((direction) => {
  const ray = Math.round(direction);
  return { ray, weights: TURNS.map((turn) => HUMAN_TAPE_DIRECTIONS[(ray - turn + 360) % 360]!.cos) };
});
