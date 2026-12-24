import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieHumanoidRegion } from "../../../../skeleton/AutoMovieHumanoidRegion";

/**
 * A hostage hold from behind: the holder's free arm lies across the hostage's
 * chest or neck, the other hand presents a held weapon at the hostage's head or
 * throat, and the pair walks backward together. The hostage performs
 * `held`, which reads the hold by its anchor and steps with the holder.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanHostageHold {
  /** Where the holding arm lies across the hostage. */
  export type Arm = "chest" | "neck";

  /** The holder's parameters. */
  export interface IParams {
    /** The hostage. */
    partner: string;

    /** Where the free arm lies; `chest` when absent. */
    arm?: Arm;

    /** The held weapon presented at the hostage; none when absent. */
    weapon?: IWeapon;

    /**
     * How far the pair walks backward, metres; 0 when absent, the pair standing
     * still.
     */
    back?: number;

    /** The walk's metres per second; a comfortable backpedal when absent. */
    speed?: number;

    /** How long the hold lasts, seconds; 3 when absent (authored). */
    duration?: number;
  }

  /** A weapon presented at the hostage. */
  export interface IWeapon {
    /** The weapon's scene subject id. */
    prop: string;

    /** The weapon's point brought to the region, one of its affordance ids. */
    point: string;

    /**
     * The hand that holds it; the performer's dominant hand when absent
     * (`IAutoMovieMotionHumanDominance`). The other arm holds the hostage.
     */
    hand?: AutoMovieHumanSide;

    /** The hostage's region it is presented at; `templeRight` when absent. */
    region?: AutoMovieHumanoidRegion;
  }

  /** The hostage's parameters. */
  export interface IHeld {
    /** The holder. */
    partner: string;

    /** The anchor of the holder's hold, whose instants the hostage follows. */
    of: string;
  }
}
