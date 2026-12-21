import type { IAutoMovieHumanBodyIdentity } from "../parameters/IAutoMovieHumanBodyIdentity";

/**
 * Independent joint-centre lengths and material calipers for a measured bind.
 * The provider supplies matching local frames, station definitions and paths.
 * Wall calipers alone do not determine clinical tapes or joint centres.
 */
export interface IAutoMovieHumanNativeFields extends Required<
  Pick<IAutoMovieHumanBodyIdentity, "hipJointCentreBreadth">
> {
  /** Full skin calipers at the declared stations on the trunk path. */
  wall: Record<
    | "hipSkin"
    | "omphalionWall"
    | "underbustWall"
    | "bustWall"
    | "neckSkin"
    | "headSkin",
    IAutoMovieHumanNativeFields.ISize
  >;

  /** Material calipers at the provider's nominal root sites, independent of the phase-varying seam. */
  roots: Record<"arm" | "leg" | "breast" | "nose", IAutoMovieHumanNativeFields.ISize>;

  /** World chord from the breast rail to its pole, in millimetres. Bust girth is a derived check. */
  breastProjection: number;

  /** Full arm calipers at the registered material stations. */
  arm: Record<"upperArm" | "elbow" | "forearm" | "wrist", IAutoMovieHumanNativeFields.ISize>;

  /** Optional bilateral section overrides. Omission uses the measured sites alone. */
  armSections?: readonly IAutoMovieHumanNativeFields.IArmSection[];

  /** Full leg calipers. The root has its own rail measurement. */
  leg: Record<"knee" | "calf" | "ankle", IAutoMovieHumanNativeFields.ISize>;

  /** Additional bilateral leg and toe sections. Omit to keep the existing sites. */
  legSections?: readonly IAutoMovieHumanNativeFields.ILegSection[];

  /** Hand and foot calipers, with a representative finger and toe at their own joint sites. */
  extremities: Record<"hand" | "foot" | "finger" | "toe", IAutoMovieHumanNativeFields.ISize>;

  /** Rigid skeletal distances, separate from soft-tissue observations. */
  lengths: IAutoMovieHumanNativeFields.ILengths;

  /** Additional transverse wall sections ordered from chin to crown. */
  head?: readonly IAutoMovieHumanNativeFields.IHeadSection[];
}

export namespace IAutoMovieHumanNativeFields {
  /** Full calipers in the material plane nearest a point on the reference bone. */
  export interface ILegSection extends ISize {
    /** Foot runs from ankle to ball. A toe runs from its base through its hinge to its tip. */
    bone: "femur" | "tibia" | "foot"
      | `${"big" | "index" | "middle" | "ring" | "little"}toe.${"proximal" | "distal"}`;
    /**
     * Fraction from the proximal centre to the next centre or toe tip.
     * Sections must lie on the exposed limb beyond the root join.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    fraction: number;
  }

  /** Full calipers in the reference path plane nearest the specified bone point. */
  export interface IArmSection extends ISize {
    /** Anatomical segment, independent of the mirrored side. */
    bone: "humerus" | "forearm" | "hand"
      | `${"index" | "middle" | "ring" | "pinky"}.${"proximal" | "middle" | "distal"}`
      | `thumb.${"metacarpal" | "proximal" | "distal"}`;
    /**
     * Fraction along the rest chord from proximal to distal joint or fingertip.
     * The hand ends at the middle metacarpal head.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    fraction: number;
  }

  /** Full skin supports on the head before attaching the nose and ears. */
  export interface IHeadSection extends ISize {
    /** Signed material height above the bitragion in the reference head frame, mm. */
    height: number;
  }

  /** The trunk and breast material inputs consumed by tape inversion. */
  export interface ITapeFields {
    /** Full wall measurements on the original trunk path. */
    wall: IAutoMovieHumanNativeFields["wall"];
    /** Shoulder and breast root sites used by the wall profile. */
    roots: Pick<IAutoMovieHumanNativeFields["roots"], "arm" | "breast">;
    /** Breast rail-to-pole chord in millimetres. */
    breastProjection: number;
  }

  /** Complete calipers in a declared material plane, millimetres. */
  export interface ISize {
    /** Distance from the negative to the positive u support. */
    depth: number;

    /** Distance from the negative to the positive v support. */
    breadth: number;
  }

  /** Three bone lengths beyond a hand digit's first joint, in millimetres. */
  export type IBones = [number, number, number];

  /** Segment lengths and extremity breadths in millimetres. */
  export interface ILengths {
    /**
     * The upper arm: glenohumeral centre to elbow centre (the forearm's offset
     * in the humerus).
     */
    upperArm: number;
    /**
     * The forearm: elbow centre to wrist centre (the hand's offset in the
     * forearm).
     */
    forearm: number;
    /**
     * The thigh: hip joint centre to knee centre (the tibia's offset in the
     * femur).
     */
    thigh: number;
    /** The shank: knee centre to ankle centre (the foot's offset in the tibia). */
    shank: number;
    /**
     * The lower trunk run: the hip centres' midpoint to suprasternale (the
     * thorax's offset in the pelvis).
     */
    pelvisToThorax: number;
    /**
     * The upper trunk run: suprasternale to the bitragion midpoint (the head's
     * offset in the thorax).
     */
    thoraxToHead: number;
    /**
     * The head above the bitragion midpoint: its height to the vertex along
     * the trunk's path (the crown datum's offset in the head), the stature's
     * part ANSUR II reads as tragion to top of head.
     */
    headHeight: number;
    /**
     * The hand along its axis: wrist centre to the third metacarpal head (the
     * middle finger's first joint).
     */
    handLength: number;
    /**
     * The hand across: the second to the fifth metacarpal head, square to the
     * hand's axis.
     */
    handBreadth: number;
    /**
     * The foot along its axis: ankle centre to the foot's path end, square to
     * the sole's normal.
     */
    footLength: number;
    /**
     * The foot across: the first to the fifth metatarsophalangeal joint, square
     * to the foot's axis and the sole's normal.
     */
    footBreadth: number;
    /**
     * Each finger's and the thumb's bones past its first joint, by digit name
     * (index, middle, ring, pinky, thumb).
     */
    phalanges: Record<string, IBones>;
  }
}
