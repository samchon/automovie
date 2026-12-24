import type { IAutoMovieHumanoidSurfaces } from "../../../pose/IAutoMovieHumanoidSurfaces";
import type { AutoMovieHumanoidSocket } from "../../../skeleton/AutoMovieHumanoidSocket";
import type { IAutoMovieRetargetHandContact } from "../../retarget/IAutoMovieRetargetHandContact";
import type { IAutoMovieRetargetPlant } from "../../retarget/IAutoMovieRetargetPlant";
import type { IAutoMovieRetargetSiteContact } from "../../retarget/IAutoMovieRetargetSiteContact";

/**
 * Configure source-contact preservation during humanoid retargeting; omitted
 * fields enable the pass with source-rest-floor stance detection and no
 * declared hand contacts.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export interface IAutoMovieRetargetContactProps {
  /**
   * Run contact correction. Defaults to true; false keeps copied clinical
   * angles and scaled root motion.
   */
  enabled?: boolean;

  /**
   * Ground height for source stance detection: a plane scalar or an `(x, z) →
   * y` source. Defaults to the **source rig's own rest floor** (the lowest
   * world Y of its zero pose), so a rig authored with its feet above the origin
   * still detects stance instead of never touching down.
   */
  groundY?: number | ((x: number, z: number) => number);

  /**
   * Contact tolerance above the ground counted as stance, in source model
   * units. Defaults to `0.02`, the same band
   * {@link AutoMovieCoreMotionPlanting.preparePlantStanceFeet} and
   * {@link validateGroundContact} use. It doubles as the residual budget: a
   * pinned effector that ends further than `tolerance * rootScale` from its
   * contact is reported as a plausibility warning.
   */
  tolerance?: number;

  /**
   * Maximum source foot speed in metres per second for inferred stance.
   * Both ends of each interval must be grounded. Consecutive qualifying
   * intervals hold the first point. Defaults to 0.15. Use zero to preserve
   * even slow slides, or supply plants to bypass inference.
   *
   * @minimum 0
   */
  plantSpeed?: number;

  /**
   * Explicit foot holds replace ground detection for both legs. List each
   * foot's holds in time order without overlap. An empty list frees both feet.
   * Only authored keys are corrected. Between keys the clip keeps its easing.
   */
  plants?: readonly IAutoMovieRetargetPlant[];

  /** Hand contacts to preserve. Defaults to none. */
  hands?: readonly IAutoMovieRetargetHandContact[];

  /**
   * Contacts of a sole or hand point with a floor, a moving support or a grip.
   * A foot or hand listed here leaves `plants`, `hands` and ground detection.
   * List each limb's contacts without overlap.
   */
  sites?: readonly IAutoMovieRetargetSiteContact[];

  /**
   * The target body's contact points, which `sites` needs: the `sockets` of
   * its resolved surfaces. The other sole sockets given for a foot are watched
   * for sinking below the support.
   */
  sockets?: Partial<
    Record<AutoMovieHumanoidSocket, IAutoMovieHumanoidSurfaces.IFrame>
  >;

  /**
   * Output frames per second at which `sites` are measured and solved.
   * Defaults to 24.
   *
   * @exclusiveMinimum 0
   */
  sampleRate?: number;
}
