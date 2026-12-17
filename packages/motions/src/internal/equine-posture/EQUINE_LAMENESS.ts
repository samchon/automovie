import type {
  IAutoMovieMotionEquine,
  IAutoMovieMotionLeggedLameness,
} from "@automovie/interface";

/**
 * Metres of asymmetry of a lame horse's head and pelvis, by degree.
 *
 * `subtle` is the thresholds of 6 mm and 3 mm of Rhodin et al. 2018, Equine Vet
 * J 50:818, https://pmc.ncbi.nlm.nih.gov/articles/PMC6175082/. `mild` and
 * `moderate` are authored at two and four times them, provisional.
 */
export const EQUINE_LAMENESS: Readonly<
  Record<
    IAutoMovieMotionEquine.ILame["degree"],
    Pick<IAutoMovieMotionLeggedLameness, "head" | "pelvis">
  >
> = {
  subtle: { head: 0.006, pelvis: 0.003 },
  mild: { head: 0.012, pelvis: 0.006 },
  moderate: { head: 0.024, pelvis: 0.012 },
};
