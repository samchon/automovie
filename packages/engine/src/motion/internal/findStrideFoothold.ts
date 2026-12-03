import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionStride,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import type { AutoMovieEngineMotionFoothold } from "../AutoMovieEngineMotionFoothold";
import { prepareFootholdAtPoint } from "./prepareFootholdAtPoint";

/** The resolved world contact that the stride retains. */
interface IContact {
  position: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}

/** One trial at its integer offset from the nominal plant. */
interface IOffset {
  x: number;
  z: number;
  squared: number;
}

/** The most site trials one stance may perform, including its nominal plant. */
const MAX_CANDIDATES: number = 4_096;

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
  ground: IAutoMovieMotionGround,
  near: IAutoMovieVector3,
  heading: number,
  contains?: (position: IAutoMovieVector3) => boolean,
):
  | IAutoMovieMotionPreparationSuccess<IContact>
  | IAutoMovieMotionStride.IFailure {
  const { radius }: IAutoMovieMotionStride.IFootholdSearch = search;
  const minimum: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  const spacing: number = search.spacing ?? minimum;
  if (spacing < minimum || spacing === Infinity)
    return {
      success: false,
      reason: `the foothold spacing ${spacing} m must be finite and at least ${minimum} m`,
    };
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

/** Return the accepted position and normal that stride reads. */
function contact(
  foothold: AutoMovieEngineMotionFoothold.IFoothold,
): IAutoMovieMotionPreparationSuccess<IContact> {
  return {
    success: true,
    value: { position: foothold.position, normal: foothold.normal },
  };
}

/** Iterate annuli by distance, then by world x and z for equal distances. */
function* offsets(rings: number): Generator<IOffset> {
  const limit: number = rings * rings;
  for (let ring: number = 1; ring <= rings; ++ring) {
    const inner: number = ring * ring;
    const outer: number = Math.min(limit, (ring + 1) ** 2 - 1);
    const band: IOffset[] = [];
    for (let x: number = -ring; x <= ring; ++x) {
      const x2: number = x * x;
      const first: number = Math.ceil(Math.sqrt(Math.max(0, inner - x2)));
      const last: number = Math.floor(Math.sqrt(outer - x2));
      for (let z: number = first; z <= last; ++z) {
        const squared: number = x2 + z * z;
        band.push({ x, z, squared });
        if (z > 0) band.push({ x, z: -z, squared });
      }
    }
    band.sort(
      (a: IOffset, b: IOffset): number =>
        a.squared - b.squared || a.x - b.x || a.z - b.z,
    );
    yield* band;
  }
}
