/**
 * A legged species' gait data: each gait's clock by speed, its footfall table,
 * how it is changed into, and the trunk, head and limb ranges it moves
 * through.
 *
 * Use it to give an animal, or any entity that walks on planted feet, the gaits
 * a legged locomotion law times its footfalls from: the stride's duration and
 * each foot's stance at a speed, which gait a speed calls for, and how far the
 * trunk, head and limbs move. A wheeled or floating entity is driven by its
 * vehicle parameters (`IAutoMovieMotionVehicle`) instead, and a person walks on
 * the human step and base laws, not on a gait table. Species producers own the
 * values and record whether each is observed, derived or authored. Each
 * effector's swing and plant are planned from these values by the stride kernel
 * (`IAutoMovieMotionStride`). A gait is described by each foot's touchdown
 * phase and duty factor, Hildebrand's two variables (M. Hildebrand,
 * "Symmetrical gaits of horses", Science 150:701-708, 1965; "Analysis of
 * asymmetrical gaits", J. Mammal. 58:131-156, 1977). A gait is symmetrical when
 * each pair's two feet land half a stride apart; it then has no lead, and its
 * trunk rises and falls twice a stride. An asymmetrical gait (a canter, a
 * gallop) is leaded: its right lead mirrors the left phases, and its trunk
 * oscillates once a stride. Both follow from `phases`, so a gait's name never
 * changes how it is read.
 *
 * Speeds are metres per second and times seconds at the `reference` height.
 * Unless `scaling` is `absolute`, a body of another height reads the table at
 * equal Froude number: speeds scale by `sqrt(h / reference)` and times by the
 * same factor (R. M. Alexander and A. S. Jayes, "A dynamic similarity
 * hypothesis for the gaits of quadrupedal mammals", J. Zool. 201:135-152,
 * 1983). The scaling is provisional for species whose rows were measured on one
 * height.
 *
 * @template Gait The species' closed gait vocabulary.
 * @template Effector The planting effectors' ids, as the entity declares them.
 */
export interface IAutoMovieGaitTable<
  Gait extends string = string,
  Effector extends string = string,
> {
  /**
   * The planting effectors, each with its pair and side: one fore and one hind
   * on each side. The first is the reference foot, whose phase is 0 in every
   * gait. A mirrored lead swaps each limb with the one of its pair on the other
   * side, and a fore and a hind landing together form a diagonal pair when
   * their sides differ and a lateral pair when they match.
   */
  limbs: readonly IAutoMovieGaitTable.ILimb<Effector>[];

  /**
   * The gaits the speed chooses between, by increasing least speed. Adjacent
   * ranges may overlap; each gait after the first states its `change`.
   */
  order: readonly Gait[];

  /** Gaits taken only when named, with no `change`. Absent, none. */
  explicit?: readonly Gait[];

  /**
   * The explicit gait taken where the trajectory drives the entity backward, its
   * facing kept: a horse's rein-back, a rearward diagonal two-beat without
   * suspension (FEI Dressage Judging Manual 2024). Absent, the species does not
   * back, and a legged law refuses a trajectory leg driven in reverse.
   */
  backward?: Gait;

  /**
   * Collected gaits by the ordered gait each is collected out of. Above the
   * collected gait's range but within its parent's, the collected gait keeps
   * its fastest row. Absent, none.
   */
  collected?: Readonly<Partial<Record<Gait, Gait>>>;

  /** One definition for each ordered or explicit gait. */
  gaits: Readonly<Partial<Record<Gait, IAutoMovieGaitTable.IGait<Effector>>>>;

  /**
   * The withers height the rows were measured at, metres; positive. An absolute
   * table reads it as the default body height.
   */
  reference: number;

  /**
   * `absolute` keeps the rows' speeds and times at every height; absent, they
   * scale.
   */
  scaling?: "absolute";

  /**
   * The speed band each side of a change point that a gait holds before it
   * changes, metres per second at the reference height; nonnegative. It keeps a
   * speed hovering at a boundary from changing the gait every stride.
   */
  hysteresis: number;

  /** The share of the foot's travel each pair's top joint follows. */
  follow: IAutoMovieGaitTable.IPair;
}

/** Companion types of {@link IAutoMovieGaitTable}. */
export namespace IAutoMovieGaitTable {
  /** One planting effector of the table. */
  export interface ILimb<Effector extends string = string> {
    /** The effector's id. */
    effector: Effector;

    /** Its pair: the fore limbs or the hind. */
    pair: "fore" | "hind";

    /** Its side of the body. */
    side: "left" | "right";
  }

  /** One gait. */
  export interface IGait<Effector extends string = string> {
    /**
     * The clock at measured speeds: nonempty, speeds strictly increasing. One
     * row admits one speed.
     */
    rows: readonly IAutoMovieGaitTable.IRow[];

    /**
     * Each planting effector's touchdown as a share of the stride, in `[0, 1)`,
     * from the reference foot's touchdown: a Hildebrand footfall table. A
     * leaded gait gives its left lead.
     */
    phases: Readonly<Record<Effector, number>>;

    /**
     * How the gait is changed into from the one below it in `order`. Absent on
     * the slowest ordered gait and on explicit gaits.
     */
    change?: IAutoMovieGaitTable.Change;

    /** The trunk's rise and fall in a stride, a share of the withers height. */
    bob: number;

    /** The head's pitch in a stride. */
    nod: IAutoMovieGaitTable.INod;

    /** The peak carpus and hock fold in the fore and hind swings, degrees. */
    fold: IAutoMovieGaitTable.IPair;

    /** Each pair's mid-swing clearance, a share of the withers height. */
    lift: IAutoMovieGaitTable.IPair;

    /**
     * Each pair's swing height as a point on the supporting cannon: 0 at the
     * fetlock, 1 at the carpus or hock. Present, it replaces `lift`.
     */
    elevation?: IAutoMovieGaitTable.IPair;
  }

  /** The clock at one speed. */
  export interface IRow {
    /** Speed, metres per second; positive. */
    speed: number;

    /** One stride's duration, seconds; positive. */
    stride: number;

    /**
     * The stride time's spread, seconds; nonnegative and below `stride`. 0
     * gives one timing; a body's tempo moves the stride through it.
     */
    deviation: number;

    /** A fore foot's ground contact, seconds; positive and below `stride`. */
    stance: number;

    /**
     * A hind foot's ground contact, seconds; positive and below `stride`.
     * Absent, the hind feet stand as long as the fore.
     */
    hindStance?: number;
  }

  /** A value for each pair of limbs. */
  export interface IPair {
    /** The fore pair's value. */
    fore: number;

    /** The hind pair's value. */
    hind: number;
  }

  /** The head's nod in a stride. */
  export interface INod {
    /** The pitch range, degrees; nonnegative. */
    range: number;

    /**
     * When it peaks: `support` highest at fore lift-off, `bob` with the trunk's
     * cycle, `lead` lowest at the leading fore foot's touchdown.
     */
    timing: "support" | "bob" | "lead";
  }

  /** How a gait is changed into from the one below. */
  export type Change =
    | IAutoMovieGaitTable.IFroude
    | IAutoMovieGaitTable.IMass
    | IAutoMovieGaitTable.ISpeed
    | IAutoMovieGaitTable.IOverlap;

  /**
   * A change at a Froude number on the hip height, `v = sqrt(Fr g h)`: about
   * 0.5 from walk to trot and 2 to 3 from trot to gallop across mammals
   * (Alexander and Jayes 1983).
   */
  export interface IFroude {
    /** The discriminator. */
    type: "froude";

    /** The Froude number; positive. */
    froude: number;
  }

  /** A change at a reference animal's speed, scaled by mass to a power. */
  export interface IMass {
    /** The discriminator. */
    type: "mass";

    /** The reference animal's change speed, metres per second; positive. */
    speed: number;

    /** The reference animal's mass, kilograms; positive. */
    mass: number;

    /** The scaling exponent on the mass ratio. */
    exponent: number;
  }

  /**
   * A change at a stated speed at the reference height, inclusive. The data
   * owner says whether it is measured or authored.
   */
  export interface ISpeed {
    /** The discriminator. */
    type: "speed";

    /** The change speed at the reference height, metres per second; positive. */
    speed: number;
  }

  /** A change at the middle of the two gaits' common speed range. */
  export interface IOverlap {
    /** The discriminator. */
    type: "overlap";
  }
}
