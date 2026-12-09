/**
 * Longitudinal midsagittal perineal crotch seam arch profile shared between
 * opposing leg bands in a pelvic-to-thigh saddle split.
 *
 * Basis (`Source`: HM08 midsagittal perineal strip topology): knots record
 * longitudinal distance along the anteroposterior fork chord (`alongM`) and
 * vertical recess below the trunk end ring (`depthM`), in metres, while
 * `corner` specifies the angular fork-rounding span in radians.
 */
export interface IHumanCrotchProfile {
  /** Strictly increasing longitudinal arch knots in metres. */
  knots: {
    /** Distance from the anterior fork along the midsagittal chord, metres. */
    alongM: number;
    /** Vertical recess below the trunk end ring, metres. */
    depthM: number;
  }[];
  /** Angular clock span over which each thigh band rounds the fork, radians. */
  corner: number;
}
