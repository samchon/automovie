import { AutoMovieGeometryMath } from "@automovie/geometry";

/*
 * How far the head's lowest ring drops behind the pivot, so that head and neck
 * still overlap when the head nods. ESTIMATE: it was chosen for a nod of 25
 * degrees, and no other nod was measured.
 */
export const NECK_PITCH_TANGENT: number = AutoMovieGeometryMath.tan(
  (25 * Math.PI) / 180,
);
