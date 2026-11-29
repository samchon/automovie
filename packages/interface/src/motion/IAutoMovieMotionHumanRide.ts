/**
 * Riding a vehicle or travelling by one: a car, its exit and a leaf, a bicycle,
 * a wheelchair and a spacecraft's handrails. The moving prop owns the course
 * and the contacts, and every method here reads them at the film second it
 * acts.
 *
 * A method here is a method of `AutoMovieMotionHumanChain` when its name is in
 * `AutoMovieMotionHumanActionName`. Any other member is a registered law or
 * row: pass it in `laws: [...]` to the performance, taking it from
 * `AutoMovieMotionHumanRide` or from the row namespace of the family, and
 * append it with `chain.registered("<name>", params)`. A member that is a
 * function, a reader or a layer says so in its own comment.
 *
 * @template Chain The chain every method returns; the chain implements this
 *   interface.
 */

/**
 * Riding: a seated person carried by a support that moves by itself, such as a
 * car, a bicycle or a horse given to the performance as a moving prop
 * (`AutoMovieMotionHumanObject.prop` with a motion).
 *
 * The rider sits down on the support first (`sit` on its seat where it stands
 * at that second; `AutoMovieMotionHumanObject.seat` reads a saddle with its
 * pedals or stirrups) and then rides it: the seated posture is carried rigidly
 * with the support, turning, leaning and pitching as it does, the seat and each
 * foot that rested on it bearing on it, so nothing slides in the support's
 * frame. The arms, the hands, the head and the trunk's turn are yielded, so
 * steering, holding on, waving, looking and aiming from the saddle are actions
 * performed over the ride. Register `HumanRide.ride` to use it.
 *
 * With `rising` the rider posts to a trot, by a stride time or on the strides
 * of a cue track; with `feet` each foot stays on a part that moves within the
 * support, a pedal on its crank or a stirrup; with `hands` each hand holds a
 * grip, a rein or a wheel's rim and follows it the same way, the trunk leaning
 * forward at each instant as far as the hands need to reach what they hold
 * (`HumanMountReach.reach`), as a fixed-seat rower leans to the catch the oar's
 * handle comes to. First pass: the rider leans exactly as the support does and
 * absorbs no bump, a pedalling foot keeps its pitch to the frame except where
 * the leg would run short and it points down about its ball
 * (`HumanMountRider`), and mounting and dismounting are the sitting actions.
 * The ride passes on the seat it was entered on as its base, so `rise` after it
 * gets off a saddle to the left unasked.
 */
export namespace IAutoMovieMotionHumanRide {
  /** Parameters of a ride. */
  export interface IParams {
    /** The moving prop ridden: its subject id in the performance. */
    on: string;

    /** Seconds ridden, more than none. */
    duration: number;

    /**
     * A rising trot: the mount's stride time, seconds, positive, or the cue
     * track of the performance that holds its strides (the footfalls of one
     * diagonal, as the mount's own ride publishes them; a trot's stride time is
     * on `IAutoMovieMotionHumanMounted.stride`). The rider stands in the
     * stirrups and sits again once a stride, the seat rising `POST` thigh
     * lengths (`HumanRide.POST`, 0.25, provisional) off the saddle, so both
     * feet must rest on the support. On a cue track the seat is down at each of
     * its instants and seated before the first and after the last. Seated
     * throughout when absent.
     */
    rising?: Posting;

    /**
     * The support's point each foot stays on, by its id, for a part that moves
     * within the support: a pedal on its turning crank, a stirrup on a trotting
     * horse (`IAutoMovieMotionHumanProp.point`). The foot keeps the place it
     * had on that point when the ride began. A foot not named, or a point that
     * only moves with the support, is carried rigidly.
     */
    feet?: Partial<Record<"left" | "right", string>>;

    /**
     * Acquire each named foot support over the first 0.6 seconds of the ride,
     * then follow its actual material point. By default the feet keep the
     * offset they had on the named rests when the ride began.
     */
    placeFeet?: boolean;

    /**
     * The support's point the seat stays on, by its id, where the seat itself
     * moves within the support: a saddle on a horse's trunk, which rises and
     * falls with the stride over the course its root follows. The body is
     * carried with the support alone when absent.
     */
    seat?: string;

    /**
     * The support's point each hand holds, by its id: a handlebar grip, a rein,
     * a wheel's rim. Both hands hold by `TAKE` seconds (0.6) from the ride's
     * start and stay on their points, following a part that moves within the
     * support. Within that window each hand reaches on its own course: a
     * skilled rider's are quicker and set off together, a novice's take the
     * left grip and then the right, and the seed varies each reach's time. The
     * arms are still yielded, so an arm action over the ride takes a hand off
     * for as long as it lasts. The hand turns to the point and closes on it
     * (`HumanMountRider.hold`).
     */
    hands?: Partial<Record<"left" | "right", string>>;

    /**
     * Optional saddle-relative movement on the named seat point. Cue ids refer
     * to tracks in the performance and their instants are film seconds. At
     * least one of stride, jump and lookBack must be set.
     */
    equestrian?: IParamsEquestrian;
  }

  /** The stride clock of a rising trot: a fixed period or a cue track. */
  export type Posting = IPostingPeriod | IPostingCue;

  /** A rising trot paced by a fixed stride time. */
  export interface IPostingPeriod {
    /** Discriminant of the fixed stride period. */
    type: "period";

    /** The mount's stride time, seconds, positive. */
    seconds: number;

    /** Never present: a fixed period reads no cue track. */
    cue?: never;
  }

  /** A rising trot paced by the strides on a cue track. */
  export interface IPostingCue {
    /** Discriminant of the cue-track stride clock. */
    type: "cue";

    /**
     * The performance's cue track holding the footfalls of one diagonal; the
     * seat is down at each of its instants.
     */
    cue: string;

    /** Never present: a cue track states no fixed period. */
    seconds?: never;
  }

  /** The equestrian object of {@link IParams}. */
  export type IParamsEquestrian = {
    /**
     * One touchdown track, or ordered nonoverlapping tracks that change gait or
     * lead where one track ends and the next begins.
     */
    stride?: EquestrianStrides;

    /**
     * Follow an authored jumping support from approach through recovery. Each
     * track must publish exactly one instant within the ride, in the order
     * below. Both feet must enter on their named stirrups. Compose a jump in a
     * ride without rising trot.
     */
    jump?: IParamsEquestrianJump;

    /**
     * An over-shoulder film pose centred on a single cue. The pelvis remains
     * with the saddle.
     */
    lookBack?: IParamsEquestrianLookBack;
  };

  /** One saddle-relative response over consecutive real carrier touchdowns. */
  export interface IEquestrianStride {
    /**
     * Performance cue-track id holding consecutive landings, in film seconds,
     * of one hind hoof for walk, one diagonal for trot or the leading fore hoof
     * for canter and gallop.
     */
    cue: string;

    /** The carrier's gait over this track. */
    gait: EquestrianGait;

    /**
     * Canter or gallop lead, which sets the sign of the pelvic roll. Left when
     * absent; not read for walk or trot.
     */
    lead?: EquestrianLead;
  }

  /**
   * The stride clock of a ride: one touchdown track, or an ordered list whose
   * tracks do not overlap in time.
   */
  export type EquestrianStrides =
    | IEquestrianSingleStride
    | IEquestrianStrideSequence;

  /** A stride clock of one touchdown track. */
  export interface IEquestrianSingleStride extends IEquestrianStride {
    /** Discriminant of the single track. */
    type: "track";

    /** Never present: a single track lists no further tracks. */
    tracks?: never;
  }

  /**
   * A stride clock of ordered tracks that change gait or lead where one ends
   * and the next begins.
   */
  export interface IEquestrianStrideSequence {
    /** Discriminant of the track sequence. */
    type: "sequence";

    /** The tracks in time order; they do not overlap. */
    tracks: readonly IEquestrianStride[];

    /** Never present: each track names its own cue. */
    cue?: never;

    /** Never present: each track names its own gait. */
    gait?: never;

    /** Never present: each track names its own lead. */
    lead?: never;
  }

  /** A mounted gait the rider's saddle response distinguishes. */
  export type EquestrianGait = "walk" | "trot" | "canter" | "gallop";

  /**
   * A canter or gallop lead: the side whose fore hoof lands last and reaches
   * farthest.
   */
  export type EquestrianLead = "left" | "right";

  /** The `jump` of `IParamsEquestrian`. */
  export interface IParamsEquestrianJump {
    /** The beginning of the rider's approach posture. */
    approach: string;
    /** The horse's last hind-hoof liftoff. */
    takeoff: string;
    /** The horse's first forehoof landing. */
    landing: string;
    /** The end of the rider's recovery. */
    recovery: string;
  }

  /** The `lookBack` of `IParamsEquestrian`. */
  export interface IParamsEquestrianLookBack {
    /** The track with one instant inside the ride, at the fullest turn. */
    cue: string;
    /** Which shoulder the rider looks over. */
    side: "left" | "right";
    /** Total seconds of the turn and return, within the ride. Greater than zero. */
    duration: number;
  }
}
