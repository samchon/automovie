import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieSubjectBox } from "../production/subject/IAutoMovieSubjectBox";

/**
 * One required interior viewpoint of one logical space.
 *
 * Produced by `IAutoMovieCompilerEnvironment.stations`. The
 * population is closed and derived: four outward views from the interior
 * centre, four inward views from the corners of the space's own extent, and one
 * threshold view for every opening on one of its boundaries, in that order with
 * thresholds sorted by opening id. A space that states no volume owes no
 * station. A station whose point cannot be placed inside the space, clear of
 * its boundary and of the stated obstacles, keeps its identity and reports a
 * null pose, because a station that disappeared would shrink the denominator
 * exactly where the topology is hardest to read.
 *
 * @todo Waits for the compiler to publish the surfaces of a space as one mesh.
 *   Then `AutoMovieGeometryObservationOperations.chooseViewpoints` finds the views
 *   of a space of any plan and size, and these three roles go.
 */
export interface IAutoMovieSpaceObservationStation {
  /**
   * Stable station identity inside its space: `center-x-minus` and its three
   * siblings, `corner-x-minus-z-minus` and its three siblings, or
   * `threshold-<opening id>`.
   */
  id: string;

  /** Which of the three interior roles this station answers. */
  role: "center" | "corner" | "threshold";

  /** Opening this threshold station reads, or null for the other roles. */
  opening: string | null;

  /**
   * Where the eye stands and what it looks at, or null when no interior point
   * could be placed for it or the eye would coincide with its target.
   */
  pose: IAutoMovieSpaceObservationStation.IPose | null;
}

/** The pose and options of the space observation stations. */
export namespace IAutoMovieSpaceObservationStation {
  /** Where one station's eye stands and what it looks at. */
  export interface IPose {
    /**
     * World eye position in metres, accepted by the space's numerical
     * containment predicate, at least 0.25 m in plan from the boundary of the
     * space's section at its height, and at least 0.3 m in plan from every
     * stated obstacle standing through that height.
     */
    position: IAutoMovieVector3;

    /** Unit world direction from `position` toward `target`. */
    direction: IAutoMovieVector3;

    /** World point the eye is aimed at, in metres. */
    target: IAutoMovieVector3;
  }

  /** What the stations must keep their eyes clear of. */
  export interface IOptions {
    /**
     * World boxes of the staged pieces furnishing the space, in metres.
     *
     * An eye is refused when an obstacle stands through its height (the box's
     * bottom at or below the eye and its top at or above it) and the eye lies
     * inside the box's plan rectangle or less than 0.3 m from it in plan, the
     * clearance Pascal Editor keeps an interior eye from a floor piece. A
     * corner or threshold eye then stands at the nearest point of its walk
     * toward the anchor that is clear, exactly 0.3 m past the obstacle; a
     * refused centre eye leaves its stations unplaced. Omitted or empty, no eye
     * is refused for furniture.
     */
    obstacles?: readonly IAutoMovieSubjectBox[];
  }
}
