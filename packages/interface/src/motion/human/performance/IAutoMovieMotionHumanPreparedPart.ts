import type { IAutoMovieMotionPropLaunch } from "../../entity/prop/IAutoMovieMotionPropLaunch";
import type { IAutoMovieMotionPropMount } from "../../entity/prop/IAutoMovieMotionPropMount";
import type { IAutoMovieMotionPropWear } from "../../entity/prop/IAutoMovieMotionPropWear";
import type { IAutoMovieMotionWieldedTool } from "../../entity/prop/IAutoMovieMotionWieldedTool";
import type { IAutoMovieMotionEvent } from "../../schedule/IAutoMovieMotionEvent";
import type { IAutoMovieMotionSlot } from "../../schedule/IAutoMovieMotionSlot";
import type { IAutoMovieMotionHumanAuthoring } from "../authoring/IAutoMovieMotionHumanAuthoring";
import type { IAutoMovieMotionHumanBase } from "../authoring/IAutoMovieMotionHumanBase";
import type { IAutoMovieMotionHumanDefault } from "../authoring/IAutoMovieMotionHumanDefault";
import type { IAutoMovieMotionHumanVariation } from "../authoring/IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionHumanForceSustainedInput } from "../contact/IAutoMovieMotionHumanForceSustainedInput";
import type { IAutoMovieMotionHumanPreparedContact } from "./IAutoMovieMotionHumanPreparedContact";
import type { IAutoMovieMotionHumanPreparedDrive } from "./IAutoMovieMotionHumanPreparedDrive";
import type { IAutoMovieMotionHumanPreparedHold } from "./IAutoMovieMotionHumanPreparedHold";
import type { IAutoMovieMotionHumanPreparedInput } from "./IAutoMovieMotionHumanPreparedInput";
import type { IAutoMovieMotionHumanPreparedTrack } from "./IAutoMovieMotionHumanPreparedTrack";
import type { IAutoMovieMotionHumanPreparedWeapon } from "./IAutoMovieMotionHumanPreparedWeapon";

/**
 * What a command returns: its share of a prepared motion. Pass it to
 * `AutoMovieMotionHumanAuthoring.prepareResult`; never edit or sample it.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPreparedPart {
  /** Its tracks, later ones over earlier ones. */
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[];

  /** The inputs its tracks read live. */
  inputs: readonly IAutoMovieMotionHumanPreparedInput[];

  /** Its named instants. */
  events: readonly IAutoMovieMotionEvent[];

  /** Its contact windows. */
  contacts: readonly IAutoMovieMotionHumanPreparedContact[];

  /**
   * Whether its contacts state everything that bears the body, so the base
   * it layers over keeps only its grips and strikes. When absent, the base
   * gives way over the limbs its tracks close.
   */
  bears?: true;

  /** Its claims on props' sites. */
  claims: readonly IAutoMovieMotionSlot.IClaim[];

  /** The defaults it read. */
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[];

  /** The measured quantities it drew. */
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];

  /** Props taken in hand. */
  holds: readonly IAutoMovieMotionHumanPreparedHold[];

  /** Props worn. */
  wears: readonly IAutoMovieMotionPropWear[];

  /** Props set onto others. */
  mounts: readonly IAutoMovieMotionPropMount[];

  /** Articulations moved. */
  drives: readonly IAutoMovieMotionHumanPreparedDrive[];

  /** Props let go into flight. */
  launches: readonly IAutoMovieMotionPropLaunch[];

  /** Cues sent to other entities. */
  cues: readonly IAutoMovieMotionHumanAuthoring.ICue[];

  /** Capsules that strike. */
  weapons: readonly IAutoMovieMotionHumanPreparedWeapon[];

  /**
   * The names of the layers it adds that a weapon may ride, each unique in the
   * motion. None when absent.
   */
  modifiers?: readonly string[];

  /** Joint ranges narrowed over windows; overlapping ones intersect. */
  limits: readonly IAutoMovieMotionHumanAuthoring.ILimit[];

  /** How many ballistic flights it plans that hand on their momentum. */
  flights: number;

  /** The tool the performer wields, one at most; none when absent. */
  wields?: IAutoMovieMotionWieldedTool;

  /** Forces put on other performers. */
  forces: readonly IAutoMovieMotionHumanForceSustainedInput[];

  /** The base the body ends on; unchanged when absent. */
  ends?: IAutoMovieMotionHumanBase;
}
