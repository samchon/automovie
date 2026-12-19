import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionMovement } from "../../command/movement/IAutoMovieMotionMovement";
import type { IAutoMovieMotionMovementDrawn } from "../../command/movement/IAutoMovieMotionMovementDrawn";
import type { IAutoMovieMotionMovementHitch } from "../../command/movement/IAutoMovieMotionMovementHitch";
import type { IAutoMovieMotionMovementLegged } from "../../command/movement/IAutoMovieMotionMovementLegged";
import type { IAutoMovieMotionMovementRecurring } from "../../command/movement/IAutoMovieMotionMovementRecurring";
import type { IAutoMovieMotionTrajectoryBeside } from "../../command/movement/IAutoMovieMotionTrajectoryBeside";
import type { IAutoMovieMotionTrajectory } from "../../trajectory/IAutoMovieMotionTrajectory";
import type { AutoMovieQuadrupedLimb } from "./AutoMovieQuadrupedLimb";
import type { IAutoMovieMotionLegged } from "./IAutoMovieMotionLegged";
import type { IAutoMovieMotionLeggedAttention } from "./IAutoMovieMotionLeggedAttention";
import type { IAutoMovieMotionLeggedFigure } from "./IAutoMovieMotionLeggedFigure";
import type { IAutoMovieMotionLeggedLameness } from "./IAutoMovieMotionLeggedLameness";
import type { IAutoMovieMotionLeggedTwitch } from "./IAutoMovieMotionLeggedTwitch";

/**
 * Parameters of a horse's acts: halted (`AutoMovieMotionEquine`), of its face
 * (`AutoMovieMotionEquineFace`) and in its gaits (`AutoMovieMotionEquineRide`).
 *
 * Lengths are metres, angles degrees and times film seconds.
 */
export namespace IAutoMovieMotionEquine {
  /** Compile a stand-to-stand act into timed posture keys before playback. */
  export type PoseProgram =
    | {
        type: "keyed";
        /** Poses at fractions of the hold, in authored order. */
        keys: readonly (Omit<IAutoMovieMotionLegged.IPoseKey, "time"> & { share: number })[];
        /** Optional gathering posture halfway through entry. */
        gather?: Omit<IAutoMovieMotionLegged.IPoseKey, "time">;
        /** Optional reaches retained in the final stand. */
        end?: Pick<IAutoMovieMotionLegged.IPoseKey, "reaches">;
        /** Oscillations over the hold or over the entire act. */
        shakes?: readonly (Omit<IAutoMovieMotionLegged.IPoseShake, "start" | "end"> & {
          window: "hold" | "act";
        })[];
      }
    | {
        type: "alternating";
        /** Number of pairs and whether the sequence ends on the first pose. */
        count: number;
        finish: "first" | "second" | "nextFirst";
        pair: readonly [
          Omit<IAutoMovieMotionLegged.IPoseKey, "time">,
          Omit<IAutoMovieMotionLegged.IPoseKey, "time">,
        ];
        /** Optional positive nose-down angle in degrees on the first pose. */
        downward?: number;
        /** Optional forward reach from rest, in metres per completed pair. */
        advance?: { length: number; landing: readonly string[]; end: readonly string[] };
        /** Optional preparation halfway through entry. */
        gather?: Omit<IAutoMovieMotionLegged.IPoseKey, "time">;
      }
    | {
        type: "steps";
        /** Hooves in support order, excluding none. */
        limbs: readonly AutoMovieQuadrupedLimb[];
        /** Metres above each landing at mid-swing. */
        lift: number;
        /** Steps sharing entry equally, repeated in order. */
        sequence: readonly {
          limbs: readonly AutoMovieQuadrupedLimb[];
          /** Optional trunk pitch in degrees at mid-swing. */
          pitch?: number;
        }[];
        /** Number of complete sequences. */
        count: number;
        /** Metres per sequence in the standing frame, left and forward positive. */
        stride: { side: "left" | "right"; width: number } | { length: number };
      };

  /**
   * An act laid out over consecutive spans instead of an entry, a hold and an
   * exit, for an act whose span ends at a reference, such as where a slide
   * stops.
   */
  export interface ISpans extends ISubject {
    /** Film second the first span starts. */
    start: number;

    /** The path the body travels during the act; it stays in place when absent. */
    trajectory?: IAutoMovieMotionTrajectory.IPlan;

    /**
     * The spans in order, each starting where the one before it ends.
     *
     * @minItems 1
     */
    spans: readonly Span[];

    /** Poses at shares of their spans, in time order. */
    keys: readonly (Omit<IAutoMovieMotionLegged.IPoseKey, "time"> & {
      /**
       * Index of the pose's span in `spans`.
       *
       * @minimum 0
       * @multipleOf 1
       */
      span: number;

      /**
       * Share of the span: 0 at its start and 1 at its end.
       *
       * @minimum 0
       * @maximum 1
       */
      share: number;
    })[];
  }

  /** One span of {@link ISpans}: authored seconds, or a wait after a film second. */
  export type Span =
    | {
        /** A span of its own length. */
        type: "length";

        /**
         * Seconds the span lasts.
         *
         * @exclusiveMinimum 0
         */
        seconds: number;
      }
    | {
        /** A span that ends a wait after a film second. */
        type: "after";

        /** The film second it waits after, such as where a slide stops. */
        at: number;

        /**
         * Seconds it lasts after `at`.
         *
         * @minimum 0
         */
        wait: number;
      };

  /** The horse, its gait table, its body and its ground. */
  export type ISubject = Omit<
    IAutoMovieMotionLegged.IPose,
    "keys" | "shakes" | "trajectory"
  >;

  /** The phases every act shares: it starts and ends standing square. */
  export interface IPhases extends ISubject {
    /** Film second the act starts. */
    start: number;

    /**
     * Seconds of entry.
     *
     * @exclusiveMinimum 0
     */
    entry: number;

    /**
     * Seconds held.
     *
     * @exclusiveMinimum 0
     */
    hold: number;

    /**
     * Seconds of exit.
     *
     * @exclusiveMinimum 0
     */
    exit: number;
  }

  /** An act of one side. */
  export interface ISided extends IPhases {
    /** The side, as the horse has it. */
    side: "left" | "right";
  }

  /** An act of one limb. */
  export interface ILimbed extends IPhases {
    /** The limb. */
    limb: AutoMovieQuadrupedLimb;
  }

  /** The trunk pitched about two planted hooves. */
  export interface IPitched extends IPhases {
    /**
     * Degrees the raised end of the trunk stands above level.
     *
     * @exclusiveMinimum 0
     */
    pitch: number;
  }

  /** A set back against a rope. */
  export interface ISetBack extends IPhases {
    /**
     * Degrees the trunk slopes as the hindquarters drop.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 45
     */
    pitch: number;
  }

  /** The body moved over its planted hooves. */
  export interface IShift extends IPhases {
    /** Metres, +X to its left, +Y up and +Z forward. */
    shift: IAutoMovieVector3;
  }

  /** A held school air. */
  export interface IAir extends IPhases {
    /** The pesade or the lower levade. */
    air: "pesade" | "levade";
  }

  /** Leaps forward on the hind legs. */
  export interface ICourbette extends IPhases {
    /**
     * The leaps that share the hold.
     *
     * @minimum 1
     * @multipleOf 1
     */
    leaps: number;
  }

  /** A bow. The side is the stretched foreleg's. */
  export interface IBow extends ISided {
    /**
     * Metres the stretched fore hoof stands ahead of its place.
     *
     * @exclusiveMinimum 0
     */
    stretch: number;
  }

  /** A step sideways to one side, ending where it steps. */
  export interface IStepAside extends ISided {
    /**
     * Metres stepped.
     *
     * @exclusiveMinimum 0
     */
    width: number;
  }

  /** Hops in a fore hobble, ending where the last one lands. */
  export interface IHops extends IPhases {
    /**
     * How many hops share the entry.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /**
     * Metres each hop carries the hooves forward.
     *
     * @exclusiveMinimum 0
     */
    length: number;
  }

  /** A turn in place, ending at its new heading. */
  export interface ISpin extends IPhases {
    /**
     * Degrees turned, positive to the left.
     *
     * @minimum -360
     * @maximum 360
     */
    degrees: number;

    /**
     * Whether it turns about the hind hooves, or about all four as a lunged
     * horse turns in to face its handler.
     */
    about: "haunches" | "centre";
  }

  /** A foreleg strike. The side is the striking foreleg's. */
  export interface IStrike extends ISided {
    /** Where the hoof lands, in the world. */
    point: IAutoMovieMotionLegged.IPoseReach["point"];
  }

  /** A kick with both hind hooves. */
  export interface IKick extends IPhases {
    /** Where each hoof lands, in the world. */
    points: Readonly<
      Record<"left" | "right", IAutoMovieMotionLegged.IPoseReach["point"]>
    >;
  }

  /** A trained fall onto prepared ground. */
  export interface IFall extends ISubject {
    /**
     * The slide from the second and place the horse goes down at to its stop,
     * starting no faster than 7 m/s.
     */
    trajectory: IAutoMovieMotionTrajectory.IPlan;

    /** The side it lands on. */
    side: "left" | "right";

    /** The film second the slide starts. */
    start: number;

    /**
     * Seconds from the stride to lying on its side, within the slide.
     *
     * @exclusiveMinimum 0
     */
    drop: number;

    /**
     * Seconds it lies still after the slide stops.
     *
     * @exclusiveMinimum 0
     */
    still: number;

    /**
     * Seconds it takes to roll onto its chest and stand.
     *
     * @exclusiveMinimum 0
     */
    rise: number;
  }

  /** A rise from lying. */
  export interface IRise extends ISubject {
    /** The film second it lies. */
    start: number;

    /** The film second it stands, after `start`. */
    end: number;

    /** The side it lies on; its chest when absent. */
    side?: "left" | "right";
  }

  /** The carriage of one or both ears. */
  export interface IEars extends IPhases {
    /** Each ear carried; an ear left out keeps its rest. */
    ears: Readonly<Partial<Record<"left" | "right", Ear>>>;
  }

  /**
   * An ear pricked forward, turned out to the side or back, drooped as in a
   * doze, or pinned flat.
   */
  export type Ear = "forward" | "lateral" | "droop" | "back" | "pinned";

  /** A movement of the jaw. */
  export interface IJaw extends IPhases {
    /** Chewing, held open, or open wide in a yawn. */
    action: "chew" | "open" | "yawn";
  }

  /** A movement of the lips. */
  export interface ILip extends IPhases {
    /** The upper lip curled up, or the lower lip hanging slack. */
    action: "curl" | "slack";
  }

  /** The muzzle brought to a point. */
  export interface IMuzzle extends IPhases {
    /** Where the muzzle is brought, in the world. */
    point: IAutoMovieMotionLegged.IPoseReach["point"];
  }

  /** The head and ears turned on another horse. */
  export interface IThreat extends IPhases {
    /** Turns of the neck and head that face the other horse. */
    turns: NonNullable<IAutoMovieMotionLegged.IPoseKey["turns"]>;
  }

  /** Two tracks on a straight stretch. */
  export interface ITwoTrack extends IAutoMovieMotionLeggedFigure.IWindow {
    /** The side of its body the horse moves toward. */
    toward: "left" | "right";

    /**
     * Degrees between its body and its path.
     *
     * @exclusiveMinimum 0
     * @maximum 35
     */
    angle: number;
  }

  /** A figure of one side. */
  export interface ISidedFigure extends IAutoMovieMotionLeggedFigure.IWindow {
    /** The side, as the horse has it. */
    side: "left" | "right";
  }

  /** An obstacle jumped. */
  export interface IJump {
    /** Metres along the trajectory to its near face. */
    distance: number;

    /**
     * Metres to its top; 0 for a ditch.
     *
     * @minimum 0
     * @maximum 1.7
     */
    height: number;

    /**
     * Metres over it, at most 2 over rails and 4 over a ditch.
     *
     * @minimum 0
     * @maximum 4
     */
    spread: number;

    /**
     * Metres the body keeps from it.
     *
     * @minimum 0
     */
    clearance: number;
  }

  /** A scramble up a bank. */
  export interface IScramble extends IAutoMovieMotionLeggedFigure.IWindow {
    /**
     * Metres of the trajectory each bound covers, climbing at most half a
     * foreleg's length.
     *
     * @exclusiveMinimum 0
     */
    bound: number;
  }

  /** A sliding stop. */
  export interface ISlideStop extends Omit<
    IAutoMovieMotionLeggedFigure.IWindow,
    "exit"
  > {
    /** Metres the hind hooves slide ahead of their places. */
    advance: number;
  }

  /** A swim across deep water. */
  export interface ISwim extends IAutoMovieMotionLeggedFigure.IWindow {
    /** The water's surface, world metres. */
    water: number;

    /** Metres the back lies below the surface, negative above it. */
    immersion: number;

    /** Degrees the neck is raised. */
    neck: number;

    /**
     * Seconds of one stroke; 1.1 for the forelimbs and 1.2 for the hindlimbs of
     * the horses measured at 1.1 m/s.
     *
     * @exclusiveMinimum 0
     */
    cycle: number;
  }

  /** A foal at its mare's flank. */
  export interface IFollow extends Omit<
    IAutoMovieMotionMovementLegged,
    "type" | "trajectory"
  > {
    /** The mare. */
    mare: IAutoMovieMotionMovement;

    /** The mare's side it keeps to. */
    side: "left" | "right";

    /** Metres out from her centre line. */
    out: number;

    /** Metres back from her centre. */
    back: number;
  }

  /** Horses put to one pole vehicle. */
  export interface ITeam {
    /** The pole's head along the team's path. */
    pole: IAutoMovieMotionMovement;

    /**
     * A pair abreast, two in file, two pairs, three pairs, or four abreast with
     * the inner pair on the pole.
     */
    hitch: "pair" | "tandem" | "fourInHand" | "sixUp" | "quadriga";

    /** Metres between the centres of horses abreast. */
    spacing: number;

    /** Metres between ranks. */
    length: number;

    /**
     * The horses, the wheelers first, left before right, then each rank forward.
     * Each keeps its root `ahead` metres before its rank's line.
     */
    horses: readonly (Omit<
      IAutoMovieMotionMovementLegged,
      "type" | "trajectory"
    > & { ahead: number })[];
  }

  /** Bucks one after another, the fore hooves planted. */
  export interface IBuck extends IPitched {
    /**
     * How many bucks share the hold; 1 when absent.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count?: number;
  }

  /** A fore hoof pawing. */
  export interface IPaw extends ISided {
    /**
     * The scraping strokes that share the hold.
     *
     * @minimum 1
     * @multipleOf 1
     */
    strokes: number;
  }

  /** A held carriage of the neck and head. */
  export interface ICarry extends IPhases {
    /**
     * Lowered toward horizontal in a doze, raised with the muzzle up for the
     * flehmen, or stretched forward in a yawn.
     */
    carriage: Carriage;
  }

  /** A held carriage's name. */
  export type Carriage = "doze" | "flehmen" | "yawn";

  /** The tail carried, or swished over the hold. */
  export interface ITail extends IPhases {
    /** Raised, clamped down, or swishing from side to side. */
    carriage: "raised" | "clamped" | "swish";
  }

  /** The horse lying on its chest or a side. */
  export interface ILie extends IPhases {
    /** The side it rolls onto; it stays on its chest when absent. */
    side?: "left" | "right";
  }

  /** A twitch of the skin under a touch. */
  export interface ITwitch
    extends ISubject, Omit<IAutoMovieMotionLeggedTwitch, "offset" | "rise"> {
    /** From the touch to the twitch's middle; the measured middle when absent. */
    offset?: IAutoMovieMotionLeggedTwitch["offset"];

    /**
     * Seconds from the touch to the furthest slide; 0.15 when absent.
     *
     * @exclusiveMinimum 0
     */
    rise?: number;
  }

  /** A lead tied to a ring or rail with a halter hitch. */
  export interface ITie extends Omit<
    IAutoMovieMotionMovementHitch,
    "type" | "passes" | "between"
  > {
    /**
     * Metres of lead from the halter to the knot: 0.61 to 0.91 for a horse, less
     * for a pony, with the ring at the withers or a little above.
     *
     * @exclusiveMinimum 0
     */
    between: number;

    /** The film second the end goes through the ring. */
    start: number;

    /**
     * Seconds each pass takes; a practised handler's when absent.
     *
     * @exclusiveMinimum 0
     */
    pass?: number;

    /** Whether the end is passed through the bight so that no tug frees it. */
    locked: boolean;
  }

  /** What a standing horse does by habit. */
  export interface IIdle extends Omit<
    IAutoMovieMotionMovementRecurring,
    "type" | "acts" | "chain"
  > {
    /** The forms of each habit it has; a habit left out does not come. */
    acts: Readonly<
      Partial<Record<Habit, IAutoMovieMotionMovementRecurring.IAct["forms"]>>
    >;

    /**
     * The forms of a step and of a shift of weight; the feet stay where they are
     * between habits when absent.
     */
    feet?: Readonly<
      Record<
        "step" | "shift",
        IAutoMovieMotionMovementRecurring.IState["forms"]
      >
    >;
  }

  /** A habit whose frequency has been observed. */
  export type Habit =
    | "rest"
    | "swish"
    | "twitch"
    | "ear"
    | "headShake"
    | "stampFore"
    | "stampHind"
    | "kick"
    | "nibble"
    | "paw"
    | "yawn";

  /** A horse cutting one cow from a herd. */
  export interface ICut extends Omit<
    IAutoMovieMotionMovementLegged,
    "type" | "trajectory" | "attention"
  > {
    /** The cow. */
    cow: IAutoMovieMotionMovement;

    /**
     * World metres from the cow to the horse, toward the herd. Elite horses kept
     * the nose within 1.47 m of the flag through a run and average ones within
     * 2.18 m.
     */
    offset: IAutoMovieMotionTrajectoryBeside["offset"];

    /**
     * Seconds it answers the cow late.
     *
     * @minimum 0
     */
    delay: number;

    /** The cow as the horse watches it, through the whole work. */
    watch: Omit<IAutoMovieMotionLeggedAttention, "links">;
  }

  /** A limp sparing one limb. */
  export interface ILame extends Pick<IAutoMovieMotionLeggedLameness, "limb"> {
    /** How plainly it shows. */
    degree: "subtle" | "mild" | "moderate";

    /**
     * Whether the head nods with a lame hind, as if the fore on the same side
     * were lame. It stays level when absent; a lame fore always nods.
     */
    nod?: boolean;
  }

  /** A walking plough drawn over a field. */
  export interface IPlough extends Omit<
    IAutoMovieMotionMovementDrawn,
    "type" | "coupling" | "rests" | "works"
  > {
    /** The furrows, in film order. */
    furrows: readonly Pick<
      IAutoMovieMotionMovementDrawn.IWork,
      "start" | "end" | "depth"
    >[];
  }
}
