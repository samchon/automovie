import { revolveProfile as internalRevolveProfile } from "../internal/form-geometry/revolveProfile";
import { buildConvexHull as internalBuildConvexHull } from "../internal/mesh-building/buildConvexHull";
import { buildPolyhedron as internalBuildPolyhedron } from "../internal/mesh-building/buildPolyhedron";
import { displaceSurface as internalDisplaceSurface } from "../internal/mesh-building/displaceSurface";
import { emptyMeshTarget as internalEmptyMeshTarget } from "../internal/mesh-building/emptyMeshTarget";
import { mergeMeshParts as internalMergeMeshParts } from "../internal/mesh-building/mergeMeshParts";
import { mergeMeshes as internalMergeMeshes } from "../internal/mesh-building/mergeMeshes";
import { meshOf as internalMeshOf } from "../internal/mesh-building/meshOf";
import { pushFlatTriangle as internalPushFlatTriangle } from "../internal/mesh-building/pushFlatTriangle";
import { revolveMeridians as internalRevolveMeridians } from "../internal/mesh-building/revolveMeridians";
import { roundedRectangleProfile as internalRoundedRectangleProfile } from "../internal/mesh-building/roundedRectangleProfile";
import { transformMesh as internalTransformMesh } from "../internal/mesh-building/transformMesh";
import { extrudePlanarRegion as internalExtrudePlanarRegion } from "../internal/planar-region/extrudePlanarRegion";

/** Shared mesh building operations. */
export namespace AutoMovieGeometryMeshBuildingOperations {
  export const buildConvexHull = internalBuildConvexHull;
  export const buildPolyhedron = internalBuildPolyhedron;
  export const emptyMeshTarget = internalEmptyMeshTarget;
  export const meshOf = internalMeshOf;
  export const pushFlatTriangle = internalPushFlatTriangle;
  /** Keep every sector's complete meridian for registered corner correspondence. */
  export const revolveMeridians = internalRevolveMeridians;
  /** Revolve a meridian around Y in profile order with one vertex per pole. */
  export const revolveProfile = internalRevolveProfile;
  /**
   * Displace a subdivided surface along its normals by one height per vertex,
   * the relief that is finer than a cage can carry, such as an engraved groove
   * or a tendon's ridge.
   *
   * Each vertex moves by its height, metres, outward when positive, along its
   * limit normal, or the normalized mean of its distinct normals where a crease
   * or boundary gives it several; its limit position and its refined control
   * position move alike. Each normal then turns by the change the displacement
   * makes to the mesh's area-weighted normal there: `n + D / |D| - M / |M|`,
   * normalized, where `M` sums the area vectors of the quads that use the
   * normal before the displacement and `D` after it. This is a discrete form of
   * Blinn's (1978) perturbed normal: it adds the tilt the height's slope makes,
   * keeps the exact limit normal wherever every quad around a normal is
   * undisplaced, and agrees with the displaced shape to the mesh's resolution,
   * so relief narrower than about two faces of the subdivided mesh aliases and
   * belongs at a finer level. The orientation check is local to each normal
   * group's aggregate area; it does not certify every face orientation or
   * global absence of self-intersections. The heights usually come from a field
   * evaluated at each vertex's `locateSurfaceVertices` location, which depends
   * on no pose, so a posed surface takes the same heights.
   *
   * @param props.surface The subdivided surface, only read; the result shares
   *   its topology, UV and parameter arrays.
   * @param props.heights One height per vertex, metres, finite, positive
   *   outward.
   * @returns The displaced surface: new positions, limit positions and normals
   *   over the same topology. Errors beside it name a wrong count of heights,
   *   whose missing ones count as zero, vertices whose normals cancel out, which
   *   stay in place, and normals whose quads are turned over or pressed flat,
   *   which take the direction of the displaced quads.
   */
  export const displaceSurface = internalDisplaceSurface;

  /**
   * Extrude a planar region of any outline, with any holes, along local Z into a
   * closed triangle mesh from `-depth / 2` to `+depth / 2`.
   *
   * The outline may be concave and either ring may wind either way. Coordinates
   * are metres and the region is only read. Each cap and each side has its own
   * corners, so the edges are sharp, and the texture coordinates are metres: a
   * cap's are its own XY, a side's run along its ring and across the depth.
   *
   * A wall with doors and windows of any outline is this operation on each part
   * that {@link AutoMovieGeometryPlanarAreaOperations.subtractPlanarRegions}
   * leaves of the wall.
   *
   * @returns The closed mesh, or a finding that names the ring which crosses
   *   itself, has no area or leaves the outline, or a depth that is not positive.
   */
  export const extrudePlanarRegion = internalExtrudePlanarRegion;

  /**
   * Place rigid members, merge them, and report the index range each one owns.
   *
   * A group is what lets one merged draw call still say which triangles are the
   * tread and which the riser, so a finish, a budget or a quantity take-off can
   * address a member after the buffers are concatenated. Groups follow member
   * order; `start` and `count` address the merged index buffer, and an
   * unindexed member counts one index per vertex.
   *
   * Each member is placed through `transformMesh` and concatenated by
   * `mergeMeshes`, so both of their coordinate rules apply here. One member
   * without UVs costs the whole assembly its atlas, and a member placed with a
   * scale keeps coordinates that no longer measure its surface. Reuse is where
   * that bites: placing one built member at several sizes is the economy this
   * function exists for and the case that falsifies a metric atlas, so place a
   * reused atlas-bearing member by translation and rotation only and build a
   * second one where the size differs.
   *
   * Throws on a repeated part id and, naming the part, on a malformed index
   * buffer, before any member is placed. Parts are only read.
   *
   * @param parts Members in merge order.
   * @returns The merged mesh and one group per member.
   */
  export const mergeMeshParts = internalMergeMeshParts;

  /**
   * Concatenate rigid meshes into one, rebasing each member's indices in
   * declared order.
   *
   * This concatenates; it is not a boolean union, and the kernel has no solid
   * union, intersection or difference. Overlapping members come back with both
   * surfaces, including the parts now inside the other, and a contact edge
   * welded by position belongs to four triangles rather than two, which
   * `validateMeshTopology` reads as non-manifold. A subtraction along a direction the section
   * does not run in, such as a niche stopping partway into a wall, is not
   * offered at all.
   *
   * Normals and texture coordinates survive only when every member carries
   * them. A merged buffer is read by vertex index, so a member without
   * coordinates has no honest filler: zeros would pin its surface to one texel,
   * which reads as flat paint nothing traces back to the merge, while dropping
   * the attribute makes the loss visible at the binding. RGB multipliers and
   * relief weights have an honest identity, one: a member that lacks them
   * receives white or a full weight once any member carries them, and entirely
   * bare inputs acquire neither buffer. Explicit physical source pairs survive
   * every merge; equal pairs across members assert one point and must agree on
   * the current grid, and a member without them contributes `null` entries that
   * keep welding by position. The result owns all of its buffers and metadata.
   *
   * Every member is admitted before anything is appended: a skinned member, an
   * index buffer that is ragged or names a missing vertex, and a normal, UV,
   * colour or relief buffer not aligned to the member's vertices each throw,
   * naming the member's position in the list.
   *
   * @param meshes Rigid members in merge order, only read.
   * @returns One mesh with every member's triangles.
   */
  export const mergeMeshes = internalMergeMeshes;

  /** Dimensions of a centred XY profile in metres. */
  export interface IRoundedRectangleProfile {
    /**
     * X span.
     *
     * @exclusiveMinimum 0
     */
    width: number;
    /**
     * Y span.
     *
     * @exclusiveMinimum 0
     */
    height: number;
    /**
     * Corner radius through half the shorter span.
     *
     * @minimum 0
     */
    radius: number;
    /**
     * Equal angular intervals per quarter circle.
     *
     * @minimum 1
     * @multipleOf 1
     */
    segments: number;
  }

  /**
   * Sample a centred rounded rectangle counter-clockwise in XY metres.
   *
   * Each tangent point occurs once, including where a straight side vanishes.
   * Zero radius gives four corners. The ring omits its closing copy.
   * Pass it to {@link extrudePlanarRegion} or map XY to XZ for a support face.
   *
   * Chords cut inside each arc by at most
   * `radius * (1 - cos(pi / (4 * segments)))` metres. Keep the outer bounds
   * for clearance checks that must cover the analytic shape.
   *
   * @throws Error for invalid dimensions or segment counts, or when the
   *   sampled corners lose strict convexity at floating-point precision
   *   or lie within the distance a mesh of this size welds.
   */
  export const roundedRectangleProfile = internalRoundedRectangleProfile;

  /**
   * Place an unskinned mesh by per-axis scale, unit quaternion and metre
   * translation.
   *
   * Positions and normals must be finite triples. Scale is finite and nonzero
   * per axis, and rotation's norm may differ from one by at most 1e-6. Normals
   * take inverse scale and rotation before normalization. Reflection reverses
   * triangle winding, and finite zero normals remain zero. The result owns its
   * arrays and carries the supplied UVs, colours, relief weights and physical
   * correspondence. Aliases are checked before and after placement.
   *
   * UVs retain their original chart values. For finishes expressed in metres,
   * build at the intended size and use rigid translation and rotation for
   * placement.
   */
  export const transformMesh = internalTransformMesh;
}
