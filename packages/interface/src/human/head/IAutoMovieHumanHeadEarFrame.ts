/**
 * Own-side auricle directions, public dimensions and fold dimensions in
 * calibration millimetres.
 *
 * The interface package owns these declarations; AutoMovieHumanHeadEarFrame in
 * Human supplies their runtime values.
 */
export namespace IAutoMovieHumanHeadEarFrame {
  /** Own-side dimensions and orientation in calibration mm. */
  export interface IFrame {
    /** Outward side-outline normal at the selected tragion height. */
    n: [number, number, number];
    /** Unit sa-sba chord direction, upward. */
    a: [number, number, number];
    /** Forward unit direction perpendicular to a and n. */
    b: [number, number, number];
    /** Selected highest superaurale height. */
    top: number;
    /** Lowest subaurale height, top - length*a.y. */
    bottom: number;
    /** Public sa-sba chord length. */
    length: number;
    /** Public c-j chord length. */
    breadth: number;
    /** Public scalp-to-rim distance at the tragal level. */
    protrusion: number;
    /** Subaurale to intertragic notch along the ear axis, calibration mm. */
    lobuleLength: number;
    /** Concha superior to intertragic notch (Cho g-h), calibration mm. */
    conchaLength: number;
    /** Porion to maximal antihelical curvature (Cho b-k), calibration mm. */
    conchaBreadth: number;
    /** Floor depth from the conchal rim plane (Zhu P6 to P1-P3-P5), calibration mm. */
    conchaDepth: number;
    /** Rolled helix width in the auricular plane, calibration mm. */
    helixWidth: number;
    /** Open scapha between helix and antihelix, calibration mm. */
    scaphaWidth: number;
    /** Antihelix width in the auricular plane, calibration mm. */
    antihelixWidth: number;
    /** Distance down the ear axis from superaurale to otobasion superius, calibration mm. */
    attachmentDrop: number;
    /** Total thickness of the auricular sheet including both skin layers, calibration mm. */
    plateThickness: number;
    /** Own side, positive left and negative right. */
    sign: 1 | -1;
  }
}
