import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionStride,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineMotionFoothold } from "../../motion/AutoMovieEngineMotionFoothold";
import type { IContact } from "./IContact";
import { MAX_CANDIDATES } from "./MAX_CANDIDATES";
import { contact } from "./contact";
import { offsets } from "./offsets";
import { prepareFootholdAtPoint } from "./prepareFootholdAtPoint";

/**
 * Find the nearest sampled holding contact within the stance's range.
 *
 * Fankhauser, Perceptive Locomotion for Legged Robots in Rough Terrain
 * (2018), section 5.4.2, Algorithm 1, visits map sites by planar distance
 * from the nominal plant and tests terrain before reachability. The motion
 * ground exposes point queries, so stride samples a disk and admits each
 * patch with the prepared sole fit.
 */
export function findStrideFoothold(
  search: IAutoMovieMotionStride.IFootholdSearch,
  spacing: number,
  ground: IAutoMovieMotionGround,
  near: IAutoMovieVector3,
  heading: number,
  contains?: (position: IAutoMovieVector3) => boolean,
):
  | IAutoMovieMotionPreparationSuccess<IContact>
  | { success: false; reason: string } {
  const { radius }: IAutoMovieMotionStride.IFootholdSearch = search;
  const prepared: ReturnType<typeof prepareFootholdAtPoint> =
    prepareFootholdAtPoint({ ...search, ground, heading });
  if (!prepared.success) return { success: false, reason: prepared.fix };
  const fitAt: typeof prepared.value = prepared.value;
  const nominal: ReturnType<typeof fitAt> = fitAt(near.x, near.z);
  if (nominal.success && holds(nominal.value)) return contact(nominal.value);
  if (radius > 0) {
    const rings: number = Math.max(1, Math.floor(radius / spacing));
    // The nearest rings still use the requested spacing if the count overflows.
    const step: number = rings === Infinity ? spacing : radius / rings;
    let tried: number = 1;
    for (const offset of offsets(rings)) {
      if (tried === MAX_CANDIDATES)
        return {
          success: false,
          reason: `foothold search unresolved after ${MAX_CANDIDATES} site trials within ${radius} m; increase foothold spacing or reduce the radius`,
        };
      ++tried;
      const fit: ReturnType<typeof fitAt> = fitAt(
        near.x + offset.x * step,
        near.z + offset.z * step,
      );
      if (fit.success && holds(fit.value)) return contact(fit.value);
    }
  }
  const reason: string = !nominal.success
    ? nominal.fix
    : nominal.value.slips
      ? "the nominal sole slips"
      : "the grounded nominal sole lies outside the stance range";
  return {
    success: false,
    reason: `no holding foothold found at the sampled sites within ${radius} m (${reason})`,
  };

  function holds(foothold: AutoMovieEngineMotionFoothold.IFoothold): boolean {
    return !foothold.slips && (contains?.(foothold.position) ?? true);
  }
}
