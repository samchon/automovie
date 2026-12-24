import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A point of the displayed film, named by what it is attached to. */
export type IMotionFeaturePoint =
  | IMotionFeaturePoint.IRegion
  | IMotionFeaturePoint.ISocket
  | IMotionFeaturePoint.IJoint
  | IMotionFeaturePoint.IRoot
  | IMotionFeaturePoint.IMass
  | IMotionFeaturePoint.ISite
  | IMotionFeaturePoint.IWorld;

/** The variants of {@link IMotionFeaturePoint}. */
export namespace IMotionFeaturePoint {
  /** A person's centre of mass. */
  export interface IMass {
    /** A centre of mass. */
    type: "mass";

    /** Whose; the first performer when absent. */
    subject?: string;
  }

  /** A place on a person's skin, such as `mouth` or `indexPadRight`. */
  export interface IRegion {
    /** A body region. */
    type: "region";

    /** Whose; the first performer when absent. */
    subject?: string;

    /** The region. */
    region: AutoMovieHumanoidRegion;
  }

  /** A contact place of a person, such as `gripLeft` or `soleRight`. */
  export interface ISocket {
    /** A contact place. */
    type: "socket";

    /** Whose; the first performer when absent. */
    subject?: string;

    /** The contact place. */
    socket: AutoMovieHumanoidSocket;
  }

  /** The centre of a person's joint. It has no surface, so it faces nothing. */
  export interface IJoint {
    /** A joint centre. */
    type: "joint";

    /** Whose; the first performer when absent. */
    subject?: string;

    /** The bone that starts at the joint, such as `hips`. */
    bone: AutoMovieHumanoidBone;
  }

  /**
   * The rig origin of a person's posture, which a destination such as a jump's
   * `to` places, or the frame of a prop, which a stated prop pose places. It
   * faces nothing.
   */
  export interface IRoot {
    /** A posture root or a prop's frame. */
    type: "root";

    /** Whose, a performer or a prop; the first performer when absent. */
    subject?: string;
  }

  /** A named site of a prop or entity, such as a cup's rim. */
  export interface ISite {
    /** A site. */
    type: "site";

    /** The prop's subject. */
    prop: string;

    /** The site. */
    site: string;
  }

  /** A fixed world point, such as the mark the action was given. */
  export interface IWorld {
    /** A world point. */
    type: "world";

    /** World metres. */
    point: IAutoMovieVector3;

    /** The way its surface faces, a unit vector; none when absent. */
    normal?: IAutoMovieVector3;
  }
}
