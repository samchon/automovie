import type { IAutoMovieArchetypeError } from "../../../errors/IAutoMovieArchetypeError";
import type { IAutoMovieResult } from "../../../errors/IAutoMovieResult";
import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieAffordance } from "../../../model/IAutoMovieAffordance";
import type { IAutoMovieBody } from "../../../model/IAutoMovieBody";
import type { IAutoMoviePhysicalShape } from "../../../physics/IAutoMoviePhysicalShape";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanProp } from "../templates/interaction/IAutoMovieMotionHumanProp";
import type { IAutoMovieMotionHumanSoftCord } from "../templates/interaction/IAutoMovieMotionHumanSoftCord";
import type { IAutoMovieMotionHumanObjectLegacyPlacement } from "./IAutoMovieMotionHumanObjectLegacyPlacement";
import type { IAutoMovieMotionHumanObjectPlacementSelection } from "./IAutoMovieMotionHumanObjectPlacementSelection";

/**
 * Attach actions to an object: an object says where a person meets it through
 * its affordances (a seat, a handle, a surface), and this gives the actions
 * what they read of it, placed in the world.
 *
 * The object is any model that declares affordances in its own space, such as
 * an archetype; nothing here depends on how it was made. Its place is where the
 * scene puts it. A sitting action then sits on the seat the chair declares, at
 * the height and depth the chair has, and a grasp, a touch or a look goes to
 * the contact the object names instead of to coordinates written by hand.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export namespace IAutoMovieMotionHumanObject {
  /** Select the attachment frame for a held or worn prop. */
  export interface IGrip {
    /** Selects a grip socket when `bone` is omitted. */
    readonly side: AutoMovieHumanSide;

    /** Selects the worn bone's origin and axes, regardless of `side`. */
    readonly bone?: AutoMovieHumanoidBone;
  }

  /**
   * An object as a prop of a performance: actions aim at its contacts by their
   * ids, hands grasp its handles, and it rides the hand that holds it. What is
   * read of an object.
   */
  export interface IModel {
    /**
     * Whether the model declares internal articulation. Omission leaves the
     * adapter unable to certify that a model with a pose method is rigid.
     */
    readonly hasArticulations?: boolean;

    /** Its contacts, in its own space. */
    affordances?: readonly IAutoMovieAffordance[] | null;

    /** Its taut lines and their rest lengths; none when absent. */
    readonly spans?: readonly ISpan[];

    /** Endpoints of a declared span at this model's current articulation state. */
    span?: SpanReader;

    /** Its colliders in its own space, for a hand to close on. */
    shapes?(): IAutoMoviePhysicalShape[];

    /**
     * The object with its articulations at stated travels, for an object whose
     * parts move (an archetype's `articulate`). Providers may expose this
     * method on rigid models with `hasArticulations: false`.
     *
     * @param state Travel by articulation id.
     * @returns A total pose or the modeled result with its original findings.
     */
    articulate?(
      state: Readonly<Record<string, number>>,
    ): IModel | IAutoMovieResult<IModel, IAutoMovieArchetypeError>;

    /**
     * Prepare a single-contact projection of the same absolute articulation as
     * `articulate`, when the model supports selected reads.
     */
    prepareArticulateSite?(): IAutoMovieMotionHumanProp["articulateSite"];

    /** Its physical data (an archetype's model body); none when absent or null. */
    body?: IAutoMovieBody | null;
  }

  /** Two endpoints in the current model pose, in model-space metres. */
  export interface ISpanEnds {
    /** The first endpoint in the model's posed space, in metres. */
    from: IAutoMovieVector3;

    /** The second endpoint in the model's posed space, in metres. */
    to: IAutoMovieVector3;
  }

  /** Read a declared span's endpoints or the model's placement findings. */
  export type SpanReader = (
    id: string,
  ) => IAutoMovieResult<ISpanEnds, IAutoMovieArchetypeError, null>;

  /** A line that runs taut between two ends of a model. */
  export interface ISpan {
    /** The line's id in the model. */
    readonly id: string;

    /** Radius, metres. */
    readonly radius: number;

    /** Rest length, metres, or null for a rigid span. */
    readonly length: number | null;
  }

  /** A soft cord and the prop it hangs on. */
  export interface ICord
    extends Omit<IAutoMovieMotionHumanSoftCord, "type" | "owner" | "span"> {
    /** The cord's subject, unique in the performance. */
    readonly subject: string;

    /** The prop whose model declares the span, staged in the same performance. */
    readonly owner: Pick<IAutoMovieMotionHumanProp, "subject" | "frame">;
  }

  /**
   * Where the scene puts an object: a rigid world frame, or the floor point
   * under its origin and the heading its own `+Z` faces, degrees about +Y;
   * `fixed` sets it as a fixture, which hands grip and never carry
   * (`IAutoMovieMotionHumanProp.fixed`).
   */
  export type IPlacement =
    | IAutoMovieMotionHumanObjectPlacementSelection
    | IAutoMovieMotionHumanObjectLegacyPlacement;

  /** A placement given as a rigid transform, without the floor fields. */
  export interface IRigidPlacementFields
    extends IAutoMovieRigidTransform, IPlacementOptions {
    /** Absent from a rigid placement. */
    at?: never;
    /** Absent from a rigid placement. */
    yaw?: never;
  }

  /**
   * A placement given as a floor point and yaw, without the rigid fields.
   */
  export interface IFloorPlacementFields extends IPlacementOptions {
    /** Absent from a floor placement. */
    position?: never;
    /** Absent from a floor placement. */
    rotation?: never;

    /**
     * World floor point beneath the object's origin, metres; the object builder
     * places its origin above this floor point.
     */
    at: IAutoMovieVector3;

    /** Object yaw in degrees about world +Y. */
    yaw: number;
  }

  interface IPlacementOptions {
    /**
     * Whether the object is immovable; omitted leaves the normal movable
     * placement behavior.
     */
    fixed?: boolean;
  }
}
