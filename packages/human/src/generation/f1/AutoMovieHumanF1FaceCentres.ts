import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { IHumanFaceMuzzle } from "../../internal/head/face-centres/IHumanFaceMuzzle";
import type { IHumanFacePlane } from "../../internal/head/face-centres/IHumanFacePlane";
import { humanFaceCentresEye } from "../../internal/head/face-centres/humanFaceCentresEye";
import { humanFaceCentresMuzzle } from "../../internal/head/face-centres/humanFaceCentresMuzzle";
import { humanFaceCentresNasal } from "../../internal/head/face-centres/humanFaceCentresNasal";
import { humanFaceCentresOrbit } from "../../internal/head/face-centres/humanFaceCentresOrbit";
import { humanFaceCentresRing } from "../../internal/head/face-centres/humanFaceCentresRing";
import { humanFaceCentresWedge } from "../../internal/head/face-centres/humanFaceCentresWedge";

/**
 * Facial anatomical centres, orthonormal landmark frames, and signed dividing
 * surfaces delegating to the specimen-agnostic builders under
 * `internal/head/face-centres`.
 */
export namespace AutoMovieHumanF1FaceCentres {
  /** An oriented anatomical plane: a point on it, its unit normal, and its station, mm. */
  export type IPlane = IHumanFacePlane;

  /** The transverse mouth line with its orthonormal frame and half-width, mm. */
  export type IMuzzle = IHumanFaceMuzzle;

  /** Construct the canthal eye frame centred on the eyeball. */
  export function eye(
    globe: AutoMovieVector3Tuple,
    endocanthion: AutoMovieVector3Tuple,
    exocanthion: AutoMovieVector3Tuple,
    forward: AutoMovieVector3Tuple,
  ): IAutoMovieHumanSegmentFrame {
    return humanFaceCentresEye(globe, endocanthion, exocanthion, forward);
  }

  /** Construct the oral muzzle line and frame behind stomion by injectable `lipMarginTissueMm`. */
  export function muzzle(
    stomion: AutoMovieVector3Tuple,
    cheilion: AutoMovieVector3Tuple,
    forward: AutoMovieVector3Tuple,
    lateral: AutoMovieVector3Tuple,
    lipMarginTissueMm?: number,
  ): IMuzzle {
    return humanFaceCentresMuzzle(
      stomion,
      cheilion,
      forward,
      lateral,
      lipMarginTissueMm,
    );
  }

  /** Construct the cervical dividing plane orthogonal to the neck-to-head axis. */
  export function ring(
    neckBase: AutoMovieVector3Tuple,
    headOrigin: AutoMovieVector3Tuple,
    cervical: AutoMovieVector3Tuple,
  ): IPlane {
    return humanFaceCentresRing(neckBase, headOrigin, cervical);
  }

  /** Signed dividing surface of the anterior orbital elliptic cylinder. */
  export function orbit(
    frame: IAutoMovieHumanSegmentFrame,
    breadth?: number,
    height?: number,
  ): (p: AutoMovieVector3Tuple) => number {
    return humanFaceCentresOrbit(frame, breadth, height);
  }

  /** Signed dividing surface of the labial angular wedge about the muzzle line. */
  export function wedge(
    mouth: IMuzzle,
    sublabiale: AutoMovieVector3Tuple,
    subnasale: AutoMovieVector3Tuple,
  ): (p: AutoMovieVector3Tuple) => number {
    return humanFaceCentresWedge(mouth, sublabiale, subnasale);
  }

  /** Signed dividing surface of the nasal alar-base plane between subnasale and nasion. */
  export function nasal(
    nasion: AutoMovieVector3Tuple,
    subnasale: AutoMovieVector3Tuple,
    alarBase: AutoMovieVector3Tuple,
  ): (p: AutoMovieVector3Tuple) => number {
    return humanFaceCentresNasal(nasion, subnasale, alarBase);
  }
}
