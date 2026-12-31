import type { IAutoMovieModelDeclaration, IAutoMovieRigRange } from "@automovie/interface";

/**
 * What an animal of rounded bodies and jointed limbs is made of. Every length
 * is a share of the animal's stated size, and every place is one at rest in the
 * model's frame: `+X` left, `+Y` up, `+Z` ahead, the floor at `Y = 0`.
 */
export interface IJointedBuild<Colored extends string = string> {
  /**
   * The body whose frame the root link takes; the model's own frame when absent.
   */
  root?: string;

  /** The rounded bodies. */
  bodies: readonly IJointedBuild.IBody<Colored>[];

  /** The limbs. */
  limbs: readonly IJointedBuild.ILimb<Colored>[];
}
export namespace IJointedBuild {
  /** A place, a direction or three half sizes along `X`, `Y` and `Z`. */
  export type Point = readonly [x: number, y: number, z: number];

  /** What a body and a limb have in common. */
  export interface IPart<Colored extends string = string> {
    /**
     * Its name. One of a pair takes its side before the name, such as `leftEye`
     * and `rightEye` for `Eye`.
     */
    id: string;

    /** Whether a mirror image of it stands on the right, itself on the left. */
    paired?: boolean;

    /**
     * The joint that carries it, by its id; the root when absent. One of a pair
     * rides the joint of its own side, named without the side, such as
     * `ClawJoint2`, or a joint on the middle.
     */
    rides?: string;

    /** Which of the animal's colors it has, or one of its own as `#rrggbb`. */
    color: Colored | `#${string}`;
  }

  /** A rounded body. */
  export interface IBody<
    Colored extends string = string,
  > extends IPart<Colored> {
    /** An ellipsoid, a bar with round ends or a body turned about its length. */
    shape: IEllipsoid | IRod | ITurned;

    /** The joint it turns on; it is fixed to what carries it when absent. */
    joint?: IHinge | IBall;
  }

  /** An ellipsoid along the model's axes. */
  export interface IEllipsoid {
    type: "ellipsoid";

    /** Its half sizes. */
    radii: Point;

    /** Its centre. */
    at: Point;
  }

  /** A bar with hemispheres beyond its two ends. */
  export interface IRod {
    type: "rod";
    radius: number;
    from: Point;
    to: Point;
  }

  /** A round body of changing thickness along the model's `Z`. */
  export interface ITurned {
    type: "turned";

    /** The point of its axis that the profile counts from. */
    at: Point;

    /**
     * Its outline from back to front: the radius and the way ahead of `at`. The
     * first and the last radius are 0, which closes its ends.
     *
     * @minItems 3
     */
    profile: readonly (readonly [radius: number, along: number])[];
  }

  /** A joint that turns about one axis. */
  export interface IHinge {
    type: "hinge";
    id: string;
    at: Point;

    /** The axis; a positive turn is counterclockwise seen from its tip. */
    axis: Point;

    /** A direction square to the axis that turns with the body. */
    along: Point;

    /** The greatest turn from rest, degrees. */
    travel: number;

    /** The greatest turn from rest the other way, degrees. */
    reverse: number;
  }

  /** A joint that turns about three axes. */
  export interface IBall {
    type: "ball";
    id: string;
    at: Point;

    /** The direction it twists about, along the body. */
    bone: Point;

    /** The direction it flexes about. */
    lateral: Point;

    /** How far it turns. */
    limits: ILimits;
  }

  /**
   * The turns a ball joint allows from rest, degrees; any where one is absent.
   * Of a pair they are the left one's, and the right one turns as its mirror
   * image.
   */
  export interface ILimits {
    flexion?: IAutoMovieModelDeclaration.IBind<IAutoMovieRigRange, never>;
    abduction?: IAutoMovieModelDeclaration.IBind<IAutoMovieRigRange, never>;
    twist?: IAutoMovieModelDeclaration.IBind<IAutoMovieRigRange, never>;
  }

  /** Round bones from joint to joint. */
  export interface ILimb<
    Colored extends string = string,
  > extends IPart<Colored> {
    /**
     * Its joints from the body to the tip.
     *
     * @minItems 2
     */
    points: readonly Point[];

    /** The bones' radius. */
    radius: number;

    /**
     * How far the joint at the head of each bone turns, from the body on; a bone
     * beyond the list turns freely. A joint flexes about the level direction
     * square to the way from the limb's root to its tip, so flexion bends the
     * limb in its own upright plane. A limb whose tip stands straight under its
     * root bends in the plane of `Y` and `Z`.
     */
    joints: readonly ILimits[];

    /**
     * The bones' names after the limb's, from the body on; `Bone1`, `Bone2` and
     * so on where absent.
     */
    bones?: readonly string[];

    /** Whether its tip is a foot on the floor. */
    foot: boolean;
  }
}
