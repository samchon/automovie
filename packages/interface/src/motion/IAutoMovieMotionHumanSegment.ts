import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieMotionHumanActionKey } from "./AutoMovieMotionHumanActionKey";
import type { AutoMovieMotionHumanChannelClaim } from "./AutoMovieMotionHumanChannelClaim";
import type { IAutoMovieIntent } from "./IAutoMovieIntent";
import type { IAutoMovieMotionHumanActionContext } from "./IAutoMovieMotionHumanActionContext";
import type { IAutoMovieMotionHumanComposed } from "./IAutoMovieMotionHumanComposed";
import type { IAutoMovieMotionHumanGraspUse } from "./IAutoMovieMotionHumanGraspUse";
import type { IAutoMovieMotionHumanInterruptRow } from "./IAutoMovieMotionHumanInterruptRow";
import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";
import type { IAutoMovieMotionHumanPerformer } from "./IAutoMovieMotionHumanPerformer";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanPrepared } from "./IAutoMovieMotionHumanPrepared";
import type { IAutoMovieMotionHumanPreparedJoint } from "./IAutoMovieMotionHumanPreparedJoint";
import type { IAutoMovieMotionHumanPreparedPart } from "./IAutoMovieMotionHumanPreparedPart";
import type { IAutoMovieMotionHumanSkill } from "./IAutoMovieMotionHumanSkill";
import type { IAutoMovieMotionPropLaunch } from "./IAutoMovieMotionPropLaunch";

/**
 * One scheduled and planned human action with its law, context, film placement
 * and optional transition from another segment. Performance evaluation and
 * motion audits share this identity.
 */
export interface IAutoMovieMotionHumanSegment {
  /** Order within the person's actions. */
  index: number;

  /** The schedule entry's walk-order index. */
  entry: number;

  /** The action's stable id: its anchor or its name. */
  id: string;

  /** The action. */
  name: AutoMovieMotionHumanActionKey;

  /** Its parameters. */
  params: object;

  /** The context it was prepared in. */
  context: IAutoMovieMotionHumanActionContext;

  /** Its prepared motion, on its own seconds. */
  motion: IAutoMovieMotionHumanPrepared;

  /** Film second of its time zero. */
  start: number;

  /** Film second it becomes active. */
  entryTime: number;

  /** Film second it stops: its cut or its end. */
  end: number;

  /** The transition that entered it, when it follows another action. */
  transition?: IAutoMovieMotionHumanSegment.ITransition;

  /** The contacts that arrested its striking limbs, in time order. */
  stops: readonly IAutoMovieMotionHumanSegment.IStop[];

  /**
   * What its film span shows, on film seconds: its own tracks with its
   * transition, carries, overlays, layers and stops composed as one motion's.
   */
  composed: IAutoMovieMotionHumanComposed;
}

/** Operation-local contracts supporting IAutoMovieMotionHumanSegment. */
export namespace IAutoMovieMotionHumanSegment {
  /** A striking limb's arrest by a contact, as data. */
  export interface IStop {
    /** The weapon that met the contact. */
    weapon: string;

    /** The performer it met. */
    against: string;

    /** The film second of the contact. */
    seconds: number;

    /** The striking limb's joints there, clinical degrees by bone. */
    joints: IAutoMovieMotionHumanPosture["joints"];
  }

  /** One action placed over a carrier. */
  export interface IOverlay extends IAutoMovieMotionHumanSegment {
    /** The channels, or single digits, it takes from the carrier. */
    channels: readonly AutoMovieMotionHumanChannelClaim[];
  }

  /** One person's state in a performance. */
  export interface IPerson {
    /** The performer. */
    performer: IAutoMovieMotionHumanPerformer;

    /** The resolved skill. */
    skill: IAutoMovieMotionHumanSkill;

    /**
     * The actions that carry the body the composition gives the person, overlays
     * aside, in walk order: the placed ones are its first as many as have been
     * placed, and the rest are still to come.
     */
    intended: IAutoMovieIntent[];

    /** Placed actions, in film order. */
    segments: IAutoMovieMotionHumanSegment[];

    /**
     * Actions placed over those, in placement order: each takes its claimed
     * channels from the carrier while it runs.
     */
    overlays: IAutoMovieMotionHumanSegment.IOverlay[];

    /** The standing posture before the first action. */
    initial: IAutoMovieMotionHumanPosture;

    /**
     * Additive layers over the person's actions, in order, each inside its
     * window.
     */
    layers: IAutoMovieMotionHumanSegment.ILayered[];

    /** What a layer can read. */
    layer: IAutoMovieMotionHumanLayer.IContext;

    /** Props this person's actions left held, in placement order. */
    holds: IAutoMovieMotionHumanSegment.IHeld[];

    /**
     * Prepare the person's actions shown at a film second before it is read;
     * set only while the performance prepares its actions.
     */
    ready?: ((seconds: number) => void) | undefined;

    /**
     * Whether the performance still prepares the person, whose acts may hold no
     * fits yet; a display reads it only after.
     */
    resolving?: boolean;
  }

  /** A layer and the film seconds it runs in. */
  export interface ILayered {
    /** The layer. */
    layer: IAutoMovieMotionHumanLayer;

    /** The second it starts; minus infinity for the whole film. */
    from: number;

    /** The second it ends; infinity for the whole film. */
    to: number;

    /** Seconds over which it comes in and goes out. */
    fade: number;

    /** Its prepared tracks, on film seconds, under its window's mask. */
    part: IAutoMovieMotionHumanPreparedPart;
  }

  /** A prop held across actions. */
  export interface IHeld {
    /** The holding hand. */
    side: "left" | "right";

    /** The prop's subject. */
    prop: string;

    /** The holding fingers' clinical angles. */
    fingers: Readonly<
      Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>>
    >;

    /**
     * The action that took hold; absent for a prop held from the film's start
     * (`IAutoMovieMotionHumanProp.held`).
     */
    source?: IAutoMovieMotionHumanSegment;

    /**
     * The prop's frame in the hand's grip frame, for a prop held from the
     * film's start, resolved from its grasp; absent for a hold an action took,
     * which the performance seats where the hand closed on it.
     */
    offset?: IAutoMovieRigidTransform;

    /**
     * The use the grip was chosen for (`IAutoMovieMotionPropHold.use`); absent
     * when it was chosen for its reach alone.
     */
    use?: IAutoMovieMotionHumanGraspUse.IUse;

    /** Film second the hold starts. */
    from: number;

    /** The flight the prop was caught from; taken at rest when absent. */
    caught?: IAutoMovieMotionPropLaunch;

    /** Film second a later action takes the hand over; infinite while none has. */
    until: number;

    /**
     * The order, within the person's actions, of the action that took the hand
     * over at `until`; absent while none has.
     */
    takenBy?: number | undefined;

    /**
     * Whether the action that took the hand over rides a carrier. The carrier
     * is still running then, so the hold ends for it at `until` too, where a
     * hold taken over by the next action still rides every action entered
     * before the takeover.
     */
    riding?: boolean | undefined;

    /**
     * The holding arm and hand as the action that took hold left them,
     * clinical degrees by bone, which later actions carry; absent until that
     * action's end is placed.
     */
    carry?: IAutoMovieMotionHumanPosture["joints"];
  }

  /** The `transition` of `IAutoMovieMotionHumanSegment`. */
  export interface ITransition {
    /** Transition kind. */
    kind: IAutoMovieMotionHumanInterruptRow["kind"];
    /** Offset decay time, seconds. */
    blend: number;
    /** The action it follows. */
    source: IAutoMovieMotionHumanSegment;
    /** Film second of the cut. */
    cut: number;
    /** The joints' differences at the cut, decaying, on film seconds. */
    offsets: readonly IAutoMovieMotionHumanPreparedJoint[];
  }
}
