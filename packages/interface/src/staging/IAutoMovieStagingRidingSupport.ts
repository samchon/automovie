import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieInstantReference } from "./term/IAutoMovieInstantReference";

/**
 * Compiler-bound default riding support pairing a non-fixed staged body that replaces
 * an occurrence inside a riding child space with the staged body carrying that space (#8811).
 *
 * Compiler resolves occurrence paths, carrier ports, and repeated spaces once across both
 * direct `installStaging` and `partSpace.play`, and passes these bindings to Kinematics.
 * Kinematics applies each default support after choices and clocks, clipped to existence and
 * {@link from} until an actual authored support relation takes over (with no auto-return on
 * release), rebasing local pose and rates cleanly at transitions.
 */
export interface IAutoMovieStagingRidingSupport {
  /** Stable deterministic identifier for the default riding support relation. */
  readonly id: string;

  /** Staged body id of the riding passenger or cargo (non-fixed). */
  readonly rider: string;

  /** Staged body id of the carrying body (vehicle or moving platform). */
  readonly carrier: string;

  /**
   * Link id on {@link carrier} carrying the rider (the port's owning link when a riding
   * port is declared and differs from the carrier root link; absent uses the carrier root).
   */
  readonly carrierLink?: string;

  /**
   * Rest rigid transform of {@link rider}'s root frame expressed in {@link carrierLink}'s
   * local frame, with any carrier port rest/local frame already folded.
   */
  readonly localOffset: IAutoMovieRigidTransform;

  /**
   * Optional instant from `body.replaces.from` at which {@link rider} replaces its static
   * placement. Absent starts from the beginning of {@link rider}'s existence.
   */
  readonly from?: IAutoMovieInstantReference;

  /** Optional rest world frame of {@link rider}'s replaced occurrence for diagnostics. */
  readonly restWorld?: IAutoMovieRigidTransform;
}
