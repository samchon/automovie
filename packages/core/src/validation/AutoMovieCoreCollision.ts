import type {
  IAutoMovieBodyCollisionResult,
  IAutoMovieDetectBodyCollision,
  IAutoMoviePlacedContact,
  IAutoMoviePlacedContinuity,
  IAutoMovieSceneCollision,
  IAutoMovieSweptCapsuleCollision,
} from "@automovie/interface";

import { activeAllowances as indexAllowances } from "../internal/collision-validation/activeAllowances";
import { classifySceneContact as gradeContact } from "../internal/collision-validation/classifySceneContact";
import { detectBodyCollision as detectBodyCollisionImplementation } from "../internal/collision-validation/detectBodyCollision";
import { measurePlacedContact as measurePlacedContactImplementation } from "../internal/collision-validation/measurePlacedContact";
import { measurePlacedContinuity as measurePlacedContinuityImplementation } from "../internal/collision-validation/measurePlacedContinuity";
import { measureSceneCollision as measureSceneCollisionImplementation } from "../internal/collision-validation/measureSceneCollision";
import { measureSweptCapsuleCollision as measureSweptCapsuleCollisionImplementation } from "../internal/collision-validation/measureSweptCapsuleCollision";

/** Detect and measure collisions and contact between placed bodies. */
export namespace AutoMovieCoreCollision {
  /** Validate every window and index whole-part depths by ordered pair at a local second. */
  export function activeAllowances(
    entries: readonly IAutoMovieSceneCollision.IAllowance[],
    seconds: number,
  ): ReadonlyMap<string, ReadonlyMap<string, number>> {
    return indexAllowances(entries, seconds);
  }

  /** Regrade a cached contact against the current depth limit. All distances are metres. */
  export function classifySceneContact(
    basis: "displayed" | "proxy",
    penetration: number,
    margin: number,
    allowance: number | null,
  ): IAutoMovieSceneCollision.IFinding["status"] {
    return gradeContact(basis, penetration, margin, allowance);
  }

  /**
   * Sample two capsule-proxy actors and return overlap advice, contact events
   * and an optional response.
   */
  export function detectBodyCollision(
    props: IAutoMovieDetectBodyCollision.IProps,
  ): IAutoMovieBodyCollisionResult {
    return detectBodyCollisionImplementation(props);
  }

  /**
   * Measure external interpenetration from the film owner's evaluated parts.
   *
   * Same-layer paths, explicit group ownership and exact pair exclusions govern
   * comparisons. The widest candidate search sorts world group bounds on X and
   * stops at a separating frontier. An excluded pair still spends the visit
   * that identifies it. Optional region bounds are built and compared only for
   * groups that overlap another group. The initialized convex query measures
   * surviving supported pairs without resampling the film. Tangency,
   * native-precision uncertainty and any overlap involving an enclosing or
   * proxy solid are candidates; separation of an enclosing solid proves
   * clearance.
   *
   * @param props Current world parts, local time, supplied convex query and
   *   work budget.
   * @param exclusions Declared part path pairs, indexed in both directions.
   * @returns Stable measured findings, comparison counts and remaining
   *   coverage.
   */
  export function measureSceneCollision(
    props: IAutoMovieSceneCollision.IProps,
    exclusions?: ReadonlyMap<string, ReadonlySet<string>>,
  ): IAutoMovieSceneCollision.IResult {
    return measureSceneCollisionImplementation(props, exclusions);
  }

  /**
   * Find a sampled depth violation or prove clearance for a certified affine
   * capsule pair, with explicit work and numerical limits.
   *
   * The swept centreline bounds use both endpoints at each end of a cell. Every
   * point of an affine moving segment is a convex combination of those four
   * inputs. Separation of the resulting axis-aligned boxes supplies a lower
   * distance bound. Each ambiguous cell can contribute a sampled witness and
   * split into two cells. The existing segment query only chooses points to
   * verify. Its rounded distance cannot certify a clear interval.
   *
   * @param props A single admitted source interval with no interior trajectory
   *   or allowance knot.
   * @returns Clearance, one sampled violation with its local bracket, or
   *   explicitly incomplete coverage.
   */
  export function measureSweptCapsuleCollision(
    props: IAutoMovieSweptCapsuleCollision.IProps,
  ): IAutoMovieSweptCapsuleCollision.IResult {
    return measureSweptCapsuleCollisionImplementation(props);
  }

  /**
   * Measure a support or grip using already placed observations at one film
   * instant. Support gives signed normal gap and tangential slip in metres.
   * Grip gives position separation in metres and the shortest orientation
   * separation in radians. An absent sample leaves the check unsupported.
   * Invalid observations or limits produce findings without measurements.
   */
  export function measurePlacedContact(
    props: IAutoMoviePlacedContact.IProps,
  ): IAutoMoviePlacedContact.IResult {
    return measurePlacedContactImplementation(props);
  }

  /**
   * Check one raw placed transform, a declared continuous pair, or a custody
   * rule. The timeline owner supplies actual endpoints in film presentation
   * seconds. Equal times are allowed for a required seam. A known cut or
   * declared discontinuity excludes only the pair comparison. Unavailable
   * observations leave coverage unsupported.
   */
  export function measurePlacedContinuity(
    props: IAutoMoviePlacedContinuity.IProps,
  ): IAutoMoviePlacedContinuity.IResult {
    return measurePlacedContinuityImplementation(props);
  }
}
