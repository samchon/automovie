import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { range } from "./range";

/*
 * The thumb's carpometacarpal joint, a saddle, gated by swing and twist.
 * Cooney, Lucca, Chao and Linscheid 1981 (J Bone Joint Surg Am 63:1371-1381)
 * measured total arcs of 53 degrees of flexion-extension, 42 of
 * abduction-adduction and 17 of axial rotation on biplane radiographs of 19
 * subjects. The rig reads the thumb on the hand's basis (`AutoMovieGeometryHumanoidJointAxes`,
 * "as an approximation"), so its flexion, about the axis across the hand, moves
 * the thumb out of the palm's plane toward the palm: anatomical palmar
 * abduction, the 42-degree arc, from the rest (0) to 42. The rig's rest thumb
 * does not lie in the palm's plane: its neutral stops where its skin clears the
 * hand's (`AutoMovieHumanNeutralThumbCmc`), which leaves its tip about 20
 * degrees palmar of the knuckles' plane, so a palm laid flat on a floor would
 * sink the thumb. The joint's retroposition, the thumb carried back behind the
 * palm's plane (25 to 38 degrees, 31 ± 4, in 100 asymptomatic adults: Barakat,
 * Field and Taylor 2013, Hand 8(2):179-182), is admitted to -25, the low end of
 * that normal range, which brings the thumb into the palm's plane and some way
 * past it. Its abduction, about the palm's normal, swings the thumb within the
 * palm's plane: anatomical flexion-extension, the 53-degree arc, split evenly
 * about the rest (provisional: the rest's place in Cooney's arc is not stated).
 * Its twist, about the metacarpal's own axis, is the joint's pronation, which
 * carries the thumb's pad round to face the fingers in opposition. Cooney's
 * 17 degrees of axial rotation are too little for that: within them no
 * body's thumb tip reaches the pad of an index flexed 60, 70 and 40 degrees,
 * though the pad lies well within the thumb's length, and the tip stops at
 * the ends of both the twist and the in-plane swing. A three-dimensional CT
 * study of the first metacarpal on
 * the trapezium in active motion measured 57 degrees of pronation-supination
 * (with 44 of radial and 48 of palmar abduction-adduction; "Motion Analysis
 * of the Trapeziometacarpal Joint Using Three-dimensional Computed
 * Tomography", J Hand Surg Asian Pac Vol 2016, doi:10.1142/S2424835516500120,
 * as the publisher's excerpt relays). The twist takes that arc, split evenly about the
 * rest (provisional, as above).
 */
export const THUMB_BASE: IAutoMovieJointConstraint = {
  flexion: range(-25, 42),
  abduction: range(-26.5, 26.5),
  twist: range(-28.5, 28.5),
  swingTwist: { twist: range(-28.5, 28.5) },
};
