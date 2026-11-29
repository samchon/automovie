import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";

/**
 * Where an entity lets another occupy it, and the claims that occupy it: the
 * one occupancy ledger for grips, seats, stirrups, pedals, reins, handles,
 * hitches and sockets, after the slots of Unreal's Smart Objects (claim,
 * occupy, release).
 *
 * An entity declares its slots (`ISlot`). A law writes its claims (`IClaim`) in
 * seconds since its action's start; the performance shifts them by the action's
 * start and the ledger (`AutoMovieEngineMotionSlot.admit`) admits them in film
 * seconds. A claim is admitted when its slot lists its role, the claims
 * overlapping it stay within the slot's capacity, and the weight they bear
 * stays within the slot's load; a failed admission becomes an `affordance`
 * refusal.
 */
export namespace IAutoMovieMotionSlot {
  /** A site that admits occupants, declared on its entity. */
  export interface ISlot<Site extends string = string> {
    /** The site occupied. */
    site: Site;

    /** The roles that may occupy it, at least one. */
    roles: Role[];

    /**
     * How many claims it admits at once, a positive integer: a saddle 1, a
     * bench's seat 3.
     */
    capacity: number;

    /** The most weight it bears, newtons; `Infinity` bears any load. */
    load: number;
  }

  /**
   * What an occupant uses a slot for: a hand's `grip`, a foot's `foot` (a
   * pedal, a stirrup, a footrest), a pelvis's `seat`, standing feet's `stand`
   * (a tread, a deck), a borne `back` or `knee`, a forearm, an elbow or a head
   * resting (`lean`), a carried `load`, a towing `hitch`, a held `lead` (a
   * rein, a leash) and a plugged `socket`.
   */
  export type Role =
    | "grip"
    | "foot"
    | "seat"
    | "stand"
    | "back"
    | "knee"
    | "lean"
    | "load"
    | "hitch"
    | "lead"
    | "socket";

  /** One occupancy of a site over a window. */
  export interface IClaim {
    /** The entity that owns the site. */
    entity: string;

    /** The site occupied. */
    site: string;

    /** The use the occupancy serves. */
    role: Role;

    /** Who occupies it. */
    holder: IHolder;

    /** Seconds since the action's start at which the occupancy opens. */
    from: number;

    /**
     * Seconds since the action's start at which it closes, after `from`;
     * `Infinity` when it outlasts the action.
     */
    to: number;

    /**
     * Which side follows the other while claimed: `holder` keeps the holder on
     * the site (a rider on a saddle, a hand on a moving rim), `entity` carries
     * the site's entity with the holder (a cup in a hand, a pram under its
     * handles). `holder` when absent.
     */
    custody?: "holder" | "entity";

    /**
     * The holder effector's frame in the site's frame while claimed; the
     * effector's contact frame meets the site's when absent.
     */
    offset?: IAutoMovieRigidTransform;

    /** The weight borne on the site, newtons; none when absent. */
    weight?: number;
  }

  /** The occupant of a claim. */
  export interface IHolder {
    /** The occupying entity. */
    entity: string;

    /**
     * The holder's effector or link that bears on the site (`rightHand`,
     * `pelvis`, `leftFoot`); the whole entity when absent.
     */
    effector?: string;
  }

  /** What the ledger admits: the slots entities declare and the claims on them. */
  export interface IAdmit {
    /** Every declared slot, with its entity. */
    slots: IOwned[];

    /**
     * The claims to admit, their windows in film seconds and half-open: a claim
     * closing at a second and another opening then do not overlap.
     */
    claims: IClaim[];
  }

  /** A slot with the entity that declares it. */
  export interface IOwned {
    /** The declaring entity. */
    entity: string;

    /** The slot. */
    slot: ISlot;
  }

  /** The ledger's verdict on a set of claims. */
  export type IAdmission = ISuccess | ICapacity | IRole | ILoad;

  /** Every claim admitted. */
  export interface ISuccess {
    /** Admitted. */
    success: true;
  }

  /** More claims overlap on a slot than its capacity admits. */
  export interface ICapacity {
    /** Refused. */
    success: false;

    /** The variant. */
    type: "capacity";

    /** The overlapping claims, the first beyond capacity last. */
    conflicts: IClaim[];
  }

  /** A claim's role is not one its slot admits, or it names no slot. */
  export interface IRole {
    /** Refused. */
    success: false;

    /** The variant. */
    type: "role";

    /** The refused claim. */
    claim: IClaim;
  }

  /** The weight overlapping claims bear exceeds the slot's load. */
  export interface ILoad {
    /** Refused. */
    success: false;

    /** The variant. */
    type: "load";

    /** The overlapping claims whose weights sum past the load. */
    conflicts: IClaim[];
  }
}
