import type { IAutoMovieMotionLeggedFigure } from "@automovie/interface";

/** What one joint of a stroke turns between. */
type Angles = Omit<IAutoMovieMotionLeggedFigure.IStrokeJoint, "link" | "angle">;

/**
 * A swimming horse's limbs: the shoulder or hip slope, then the elbow or stifle,
 * the carpus or tarsus and the fetlock.
 *
 * The included angles are the swimming means of Table 2 of two studies of free
 * swimming horses: the forelimb's (Santosuosso et al. 2021, Front Vet Sci
 * 8:752375) and the hindlimb's (Santosuosso et al. 2022, Front Vet Sci 8:761500). The fetlock's extension at the start of the stroke and the
 * protraction spans, 13.5 to 73 % for the forelimb (Table 2, footnote) and 0.8 s
 * of 1.2 s for the hindlimb (Table 1), are measured. Phases the studies name
 * only as early, middle or late stand at a quarter, a half and the end of their
 * phase. The slopes of the humerus and the femur are authored.
 */
export const EQUINE_STROKES: Readonly<
  Record<"fore" | "hind", readonly [Angles, Angles, Angles, Angles]>
> = {
  fore: [
    { flexion: -55, extension: -25, flexed: 0.135, extended: 0.73 },
    {
      flexion: 52.8,
      extension: 125.9,
      flexed: 0.135 + (0.73 - 0.135) / 2,
      extended: 0.135,
    },
    {
      flexion: 60.9,
      extension: 156.7,
      flexed: 0.135 + (0.73 - 0.135) / 4,
      extended: 0.135,
    },
    { flexion: 111.4, extension: 188.3, flexed: 0.73, extended: 0 },
  ],
  hind: [
    { flexion: 5, extension: 35, flexed: 0, extended: 0.8 / 1.2 },
    { flexion: 60.5, extension: 111.5, flexed: 0.3, extended: 0.86 },
    { flexion: 43.7, extension: 154.7, flexed: 0.58, extended: 0.8 },
    { flexion: 76.8, extension: 188.9, flexed: 0.36, extended: 0.86 },
  ],
};
