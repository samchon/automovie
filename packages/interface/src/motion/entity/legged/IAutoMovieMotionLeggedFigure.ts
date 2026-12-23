import type { IAutoMovieMotionLegged } from "./IAutoMovieMotionLegged";

/**
 * What a legged entity does over a stretch of its gait: travels on two tracks,
 * turns on a foot, leaps an obstacle, carries a limb high, slides, bounds or
 * swims.
 *
 * The gait and its trajectory stay the movement's own. Lengths are metres,
 * angles degrees and times film seconds.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export type IAutoMovieMotionLeggedFigure =
  | IAutoMovieMotionLeggedFigure.IFacing
  | IAutoMovieMotionLeggedFigure.ILeap
  | IAutoMovieMotionLeggedFigure.ISwing
  | IAutoMovieMotionLeggedFigure.ISlide
  | IAutoMovieMotionLeggedFigure.IBound
  | IAutoMovieMotionLeggedFigure.ISwim;

/** Figures of {@link IAutoMovieMotionLeggedFigure}. */
export namespace IAutoMovieMotionLeggedFigure {
  /** The stretch a figure holds over. */
  export interface IWindow {
    /** The film second it starts. */
    readonly start: number;

    /** The film second it ends, after `start`. */
    readonly end: number;

    /**
     * Seconds it takes to enter it from the plain gait.
     *
     * @exclusiveMinimum 0
     */
    readonly entry: number;

    /**
     * Seconds it takes to leave it for the plain gait.
     *
     * @exclusiveMinimum 0
     */
    readonly exit: number;
  }

  /** The body held turned away from the way it travels, the limbs crossing. */
  export interface IFacing extends IWindow {
    /** A body turned off its path. */
    readonly type: "facing";

    /**
     * How it is turned: degrees from the travel heading, positive to the left;
     * the angle at which one foot follows in another's track; or the angle that
     * makes one foot the pivot of the trajectory's turn.
     */
    readonly heading: number | ITrack | IPivot;
  }

  /** One foot stepping in the track of another. */
  export interface ITrack {
    /** The foot that follows. */
    readonly effector: string;

    /** The foot whose track it steps in. */
    readonly behind: string;
  }

  /** One foot marking time while the others turn round it. */
  export interface IPivot {
    /** The pivot foot. */
    readonly pivot: string;
  }

  /**
   * An obstacle leapt in stride. The hind feet push off together and the body
   * flies its ballistic arc to a landing on the fore feet.
   */
  export interface ILeap {
    /** A leap. */
    readonly type: "leap";

    /** Metres along the trajectory to the obstacle's near face. */
    readonly distance: number;

    /**
     * Its top above the ground; 0 for a ditch.
     *
     * @minimum 0
     */
    readonly height: number;

    /**
     * Its length along the trajectory.
     *
     * @minimum 0
     */
    readonly spread: number;

    /**
     * The least gap between the obstacle and the body.
     *
     * @minimum 0
     */
    readonly clearance: number;

    /** The share of a stride between the two hind landings before takeoff. */
    readonly gather: number;

    /** The share of a stride from takeoff to the first fore landing, the flight aside. */
    readonly landing: number;

    /** Links' turns at the height of the flight, on each link's own axes. */
    readonly turns: NonNullable<IAutoMovieMotionLegged.IPoseKey["turns"]>;

    /** How much nearer its hip each hind foot is drawn, a share of the withers. */
    readonly shortening: number;

    /** The trunk's pitch rate through the flight, degrees a second, nose down. */
    readonly pitchRate: number;
  }

  /** Limbs carried through their swings in a posture of their own. */
  export interface ISwing extends IWindow {
    /** Carried swings. */
    readonly type: "swing";

    /** The feet whose swings it shapes. */
    readonly effectors: readonly string[];

    /** Degrees each limb's first link turns at mid-swing, positive backward. */
    readonly turn: number;

    /** Whether the links below it stand in line at mid-swing. */
    readonly straight: boolean;
  }

  /** Feet kept down and sliding under the body while the others step on. */
  export interface ISlide extends Omit<IWindow, "exit"> {
    /** Sliding feet. */
    readonly type: "slide";

    /**
     * Seconds it takes to leave it for the plain gait. Absent, the feet slide to
     * a stop and stay.
     *
     * @exclusiveMinimum 0
     */
    readonly exit?: number;

    /** The feet that slide. */
    readonly effectors: readonly string[];

    /** How far they stand ahead of their places: metres, or a share of the limb. */
    readonly advance: number | { readonly share: number };

    /** The degrees their middle joints fold beyond a square stand; 0 when absent. */
    readonly fold?: number;

    /** The degrees the trunk is raised at the front; the ground's when absent. */
    readonly pitch?: number;

    /** How much higher the other feet step, a share of their gait; 0 when absent. */
    readonly lift?: number;
  }

  /** Bounds: the fore feet reach ahead together, then the hind feet follow. */
  export interface IBound extends IWindow {
    /** A run of bounds. */
    readonly type: "bound";

    /**
     * Metres of the trajectory each bound covers.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;

    /** Each foot's lift at mid-swing, a share of its limb. */
    readonly lifts: Readonly<Record<string, number>>;

    /** The degrees each limb's middle joint folds further at mid-swing. */
    readonly fold: number;
  }

  /** Swimming: the body afloat and its limbs stroking. */
  export interface ISwim extends IWindow {
    /** A swim. */
    readonly type: "swim";

    /** The water's surface, world metres. */
    readonly water: number;

    /** The back's depth below the surface, negative above it. */
    readonly immersion: number;

    /**
     * Seconds of one stroke.
     *
     * @exclusiveMinimum 0
     */
    readonly cycle: number;

    /** Each stroking limb. */
    readonly strokes: readonly IStroke[];

    /** Links' held turns, such as the raised neck; none when absent. */
    readonly turns?: IAutoMovieMotionLegged.IPoseKey["turns"];
  }

  /** One limb's stroke. */
  export interface IStroke {
    /** The share of the cycle its stroke starts at. */
    readonly phase: number;

    /** Its joints, from the shoulder or hip down. */
    readonly joints: readonly IStrokeJoint[];
  }

  /** One joint going between two angles once a stroke. */
  export interface IStrokeJoint {
    /** The link the joint turns. */
    readonly link: string;

    /**
     * What the angles are: the link's slope from the vertical, positive
     * forward, or the angle between it and the link above.
     */
    readonly angle: "slope" | "included";

    /** The least angle, degrees. */
    readonly flexion: number;

    /** The greatest angle, degrees. */
    readonly extension: number;

    /** The share of the stroke at which it is least. */
    readonly flexed: number;

    /** The share of the stroke at which it is greatest. */
    readonly extended: number;
  }
}
