import type {
  IAutoMovieMesh,
  IAutoMovieMeshCrossing,
  IAutoMovieMeshCrossingOptions,
  IAutoMovieMeshSelfContact,
  IAutoMovieMeshSelfCrossingOptions,
} from "@automovie/interface";

import type { IMeshCrossingSnapshot } from "../../internal/mesh-crossing/IMeshCrossingSnapshot";
import { measureMeshCrossingCell } from "../../internal/mesh-crossing/measureMeshCrossingCell";
import { measureMeshCrossings } from "../../internal/mesh-crossing/measureMeshCrossings";
import { prepareMeshCrossingGeometry } from "../../internal/mesh-crossing/prepareMeshCrossingGeometry";
import { prepareMeshSelfContact } from "../../internal/mesh-crossing/prepareMeshSelfContact";
import { replaceMeshCrossingPositions } from "../../internal/mesh-crossing/replaceMeshCrossingPositions";

/**
 * Query strict triangle crossings against an immutable target mesh snapshot.
 *
 * Both meshes use the same metre frame. A strict crossing requires a triangle
 * edge passing through the interior of the other triangle or a strict coplanar
 * overlap. Touching at a corner or edge supplies no witness by itself. The
 * signs that decide a piercing are exact, and two triangles share a plane when
 * their distance is what rounding of the placed coordinates leaves, so a
 * surface gives the same answer at any size. The results describe surface intersections, with no
 * penetration depth, containment or swept-surface guarantee.
 */
export class AutoMovieGeometryMeshCrossingQuery {
  /**
   * Copy the target mesh's positions and source indices and build its search
   * hierarchy once for repeated queries. Empty surfaces are accepted.
   *
   * @param second Target mesh in the shared metre frame.
   * @returns An immutable snapshot independent of later target buffer edits.
   * @throws Error when triangle buffers are malformed.
   */
  public static prepare(
    second: IAutoMovieMesh,
  ): AutoMovieGeometryMeshCrossingQuery {
    return new AutoMovieGeometryMeshCrossingQuery(
      prepareMeshCrossingGeometry(second),
    );
  }

  /**
   * Bind one mesh to measurements of itself in poses of the same topology,
   * the query's self mode.
   *
   * The search hierarchy is built once over the mesh's own positions, and each
   * measurement refits it to the posed positions instead of building it again.
   * Successive complete measurements can retain pairs between unchanged
   * triangles when the margin, tolerance and rounding decisions agree. Each
   * result owns its witness records. Streaming and first-hit requests always
   * follow the original traversal.
   * Triangle pairs sharing a vertex, or a physical vertex as
   * `physicalVertices` declares or position welding identifies it, are
   * neighbours by construction and never reported, except when two faces list
   * the same three distinct physical vertices, which is reported as a coplanar
   * crossing. Every other pair is tested
   * by the strict crossing predicate `measure` uses; within `margin`, a pair
   * whose faces point against each other is reported as facing with its least
   * distance. Faces at a right angle within the rounding of their corners can be
   * reported or not.
   *
   * @param mesh Mesh whose topology, physical vertices and positions build the
   *   hierarchy.
   * @param onPhysical Optional synchronous observer of the resolved physical
   *   vertex IDs in render order. The values identify this rest mesh only.
   *   Retaining the array retains no query state. An observer exception propagates.
   * @returns The measurement of posed positions, with as many scalars as the
   *   mesh's positions. A true `stopAtFirst` ends it at the first crossing in
   *   traversal order and lists that one alone. Facing pairs met before it are
   *   still reported.
   * @throws Error when triangle buffers or physical vertices are malformed, and
   *   from the measurement for a different scalar count, an interior tolerance
   *   outside [0, 0.5) or a negative margin.
   */
  public static prepareSelf(
    mesh: IAutoMovieMesh,
    onPhysical?: (vertices: readonly number[]) => void,
  ): (
    positions: ArrayLike<number>,
    options?: IAutoMovieMeshSelfCrossingOptions,
    stopAtFirst?: boolean,
  ) => IAutoMovieMeshSelfContact {
    return prepareMeshSelfContact(mesh, onPhysical);
  }

  /**
   * Measure a single pair of meshes by preparing the target and querying it.
   *
   * @param first Mesh whose triangles are reported.
   * @param second Target mesh in the same metre frame.
   * @param options Pair population, contact tolerance and point classifier.
   * @returns Crossings in the order described by the instance `measure` method.
   * @throws Error for malformed mesh buffers or out-of-range tolerance.
   */
  public static measure(
    first: IAutoMovieMesh,
    second: IAutoMovieMesh,
    options?: IAutoMovieMeshCrossingOptions,
  ): IAutoMovieMeshCrossing[] {
    return AutoMovieGeometryMeshCrossingQuery.prepare(second).measure(
      first,
      options,
    );
  }

  /**
   * Report crossed subject triangles by source ordinal. By default each
   * triangle reports one witness, preferring a transverse crossing over a
   * coplanar overlap. Set `allPairs` to return every witness. Target candidates
   * are ordered by the first mean-extent grid cell the triangles share, in
   * X/Y/Z order, then by the source target triangle ordinal.
   *
   * @param first Current subject mesh, read without modifying its buffers, or a
   *   prepared snapshot, whose triangles are not indexed again.
   * @param options Pair population, contact tolerance and point classifier.
   * @returns A new crossing array, empty when no witnesses are found.
   * @throws Error for malformed subject buffers or out-of-range tolerance.
   */
  public measure(
    first: IAutoMovieMesh | AutoMovieGeometryMeshCrossingQuery,
    options?: IAutoMovieMeshCrossingOptions,
  ): IAutoMovieMeshCrossing[] {
    this.cell ??= measureMeshCrossingCell(this.snapshot.triangles);
    return first instanceof AutoMovieGeometryMeshCrossingQuery
      ? measureMeshCrossings(
          this.snapshot.hierarchy,
          this.cell,
          undefined,
          options,
          false,
          first.snapshot,
        )
      : measureMeshCrossings(
          this.snapshot.hierarchy,
          this.cell,
          first,
          options,
          false,
        );
  }

  /**
   * Stop at the first strict crossing witness. The contact tolerance, point
   * classifier and input admission follow `measure`. The `allPairs` setting
   * does not affect whether a crossing exists.
   *
   * @param first Current subject mesh or a prepared snapshot in the shared metre frame.
   * @param options Contact tolerance and transverse point classifier.
   * @returns Whether any strict crossing exists.
   * @throws Error for malformed subject buffers or out-of-range tolerance.
   */
  public crosses(
    first: IAutoMovieMesh | AutoMovieGeometryMeshCrossingQuery,
    options?: IAutoMovieMeshCrossingOptions,
  ): boolean {
    // Only a point classifier can observe the candidate order.
    const cell: number | undefined =
      options?.acceptTransversePoint === undefined
        ? undefined
        : (this.cell ??= measureMeshCrossingCell(this.snapshot.triangles));
    if (first instanceof AutoMovieGeometryMeshCrossingQuery)
      return measureMeshCrossings(
        this.snapshot.hierarchy,
        cell,
        undefined,
        options,
        true,
        first.snapshot,
      ).length > 0;
    return measureMeshCrossings(
      this.snapshot.hierarchy,
      cell,
      first,
      options,
      true,
    ).length > 0;
  }

  /**
   * Refit the target hierarchy to new positions with the original index layout.
   * The copied layout retains triangle ordinals, including triangles whose
   * areas become zero or nonzero after refitting. The previous snapshot is
   * still usable. Build a new query when changing the index layout.
   *
   * @param positions Finite XYZ coordinates in the shared metre frame, with the
   *   same scalar count as the original target.
   * @returns A separate snapshot with updated triangle bounds and cell size.
   * @throws Error for missing coordinates or a scalar count that differs from
   *   the original.
   */
  public withPositions(
    positions: ArrayLike<number>,
  ): AutoMovieGeometryMeshCrossingQuery {
    return new AutoMovieGeometryMeshCrossingQuery(
      replaceMeshCrossingPositions(this.snapshot, positions),
    );
  }

  /** Fixed target topology, current positions and hierarchy. */
  private readonly snapshot: IMeshCrossingSnapshot;

  /** Candidate ordering step, absent until the first ordered read. */
  private cell: number | undefined;

  /*
   * Retain the prepared state of one snapshot.
   */
  private constructor(snapshot: IMeshCrossingSnapshot) {
    this.snapshot = snapshot;
    // Keep an own writable property for the later assignment.
    this.cell = undefined;
    Object.defineProperties(this, {
      snapshot: { enumerable: false },
      cell: { enumerable: false },
    });
  }
}
