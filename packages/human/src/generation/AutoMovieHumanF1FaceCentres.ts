import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanF1FaceCentresEye } from "../internal/native-body/f1-face-centres/humanF1FaceCentresEye";
import { humanF1FaceCentresMuzzle } from "../internal/native-body/f1-face-centres/humanF1FaceCentresMuzzle";
import { humanF1FaceCentresNasal } from "../internal/native-body/f1-face-centres/humanF1FaceCentresNasal";
import { humanF1FaceCentresOrbit } from "../internal/native-body/f1-face-centres/humanF1FaceCentresOrbit";
import { humanF1FaceCentresRing } from "../internal/native-body/f1-face-centres/humanF1FaceCentresRing";
import { humanF1FaceCentresWedge } from "../internal/native-body/f1-face-centres/humanF1FaceCentresWedge";

/**
 * The face's centres, frames and dividing surfaces as functions of landmarks: definitions only, with no coordinate of any person.
 *
 * Every point is given in one common frame, millimetres (the head's frame in the figure, with the median plane `z = 0`). A paired part
 * is defined on the +Z side and its twin is the reflection in the median plane. A dividing surface is returned as a signed measure in
 * millimetres, positive outside the part and zero on the surface; it is a distance for a plane and a first-order distance elsewhere, so
 * it orders points and places the surface but is no caliper. `packages/human/docs/techniques/face-one-shot.md` gives the reading behind
 * each definition.
 */
export namespace AutoMovieHumanF1FaceCentres {
  /** A plane: a point on it and its unit normal. */
  export interface IPlane {
    /** A point of the plane, mm. */
    point: AutoMovieVector3Tuple;

    /** The unit normal. */
    normal: AutoMovieVector3Tuple;

    /** The plane's station along the path it is square to, from the path's reference point, mm. */
    station: number;
  }

  /** The mouth's line with its frame. */
  export interface IMuzzle {
    /** Origin the incisors' front behind stomion; X forward, Y up, Z along the line toward +Z. */
    frame: IAutoMovieHumanSegmentFrame;

    /** The line's half length, mm: from the median plane to cheilion's station. */
    half: number;
  }

  /**
   * An eye's frame: origin the globe's centre, Z the canthal line from endocanthion to exocanthion, X the forward direction made square
   * to it, Y = Z x X. The lids' skin is star-shaped about the line through the origin along Z, and a lid's margin is a phase about it.
   */
  export function eye(globe: AutoMovieVector3Tuple, endocanthion: AutoMovieVector3Tuple, exocanthion: AutoMovieVector3Tuple, forward: AutoMovieVector3Tuple): IAutoMovieHumanSegmentFrame {
    return humanF1FaceCentresEye(globe, endocanthion, exocanthion, forward);
  }

  /**
   * The mouth's line: through the incisors' front, which stands the lips' margin tissue (`LIP_MARGIN_TISSUE_MM`) behind stomion along
   * the forward direction, parallel to the lateral direction; it reaches each side to cheilion's station, where the lips' family closes.
   * A groove of a section layout cannot end between two stations (it may only narrow to a remainder), so the lips' line, which ends at
   * the mouth's corner, must end with its family: carried on to the modiolus, 14.4 mm farther, its remainder would be drawn across the
   * cheek.
   */
  export function muzzle(stomion: AutoMovieVector3Tuple, cheilion: AutoMovieVector3Tuple, forward: AutoMovieVector3Tuple, lateral: AutoMovieVector3Tuple): IMuzzle {
    return humanF1FaceCentresMuzzle(stomion, cheilion, forward, lateral);
  }

  /**
   * The ring between the neck and the head: the plane square to the path from the neck's base centre through the head's origin, through
   * the cervical point, the corner between the floor under the jaw and the neck's front. Its station is counted from the head's origin
   * along the path, negative below it.
   */
  export function ring(neckBase: AutoMovieVector3Tuple, headOrigin: AutoMovieVector3Tuple, cervical: AutoMovieVector3Tuple): IPlane {
    return humanF1FaceCentresRing(neckBase, headOrigin, cervical);
  }

  /**
   * The orbit's dividing surface: the elliptic cylinder about an eye's forward axis with semi-axes half the orbit's breadth along Z and
   * half its height along Y, ahead of the globe's centre only: the cylinder runs on through the head, and the skin behind the centre's
   * plane is never the eye's. The measure is the greater of `(rho - 1) sqrt(a b)`, `rho` the point's elliptic radius, and the distance
   * behind that plane: negative inside, where the skin is the eye's.
   */
  export function orbit(frame: IAutoMovieHumanSegmentFrame, breadth: number | undefined = undefined, height?: number): (p: AutoMovieVector3Tuple) => number {
    return humanF1FaceCentresOrbit(frame, breadth, height);
  }

  /**
   * The lips' dividing surface: the wedge about the mouth's line between the half plane through sublabiale and the one through subnasale,
   * closed by the planes at the line's two ends. The measure is the greatest of the arc past either half plane at the point's own radius
   * and the distance past an end: negative inside, where the skin is the lips'.
   */
  export function wedge(mouth: IMuzzle, sublabiale: AutoMovieVector3Tuple, subnasale: AutoMovieVector3Tuple): (p: AutoMovieVector3Tuple) => number {
    return humanF1FaceCentresWedge(mouth, sublabiale, subnasale);
  }

  /**
   * The nose's dividing surface: the plane through both alar bases (the +Z one given, its twin its reflection in `z = 0`) parallel to the
   * line from subnasale to nasion, between the levels of subnasale and nasion along that line. The measure is the greatest of the
   * distance behind the plane and the distance past either level: negative inside, where the skin is the nose's. Two planes through
   * nasion and subnasale, one through each alar base, were read on a reference first and kept the cheek and the lower lid in front of
   * them, 578 vertices of the eye's own.
   */
  export function nasal(nasion: AutoMovieVector3Tuple, subnasale: AutoMovieVector3Tuple, alarBase: AutoMovieVector3Tuple): (p: AutoMovieVector3Tuple) => number {
    return humanF1FaceCentresNasal(nasion, subnasale, alarBase);
  }
}
