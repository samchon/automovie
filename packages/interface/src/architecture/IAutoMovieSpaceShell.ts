import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * A closed triangulated boundary standing for one logical volume.
 *
 * The shell is a single triangle soup rather than a list of shells, because
 * "outer boundary plus voids" is a reading of one closed surface and not a
 * second kind of record: an atrium void is inner facets wound the other way in
 * the same list, so a point in the void is outside the volume by the same
 * arithmetic that puts a point in the room inside it. That is exactly how
 * `IfcFacetedBrepWithVoids` reads, and it is why the containment query needs no
 * case for holes.
 *
 * Nothing is inferred from the mesh. It must already be closed, with every
 * directed edge appearing once and its reverse once, and wound
 * counter-clockwise seen from outside the solid. `validateBuiltEnvironment`
 * checks closure edge by edge, but checks winding only through the sign of the
 * total enclosed volume, so a void wound the same way as the outer boundary
 * passes and is then read as solid. Self-intersection is not checked. A space
 * states its volume either with a shell or with convex cells, never both.
 */
export interface IAutoMovieSpaceShell {
  /**
   * Finite world-space vertices, in metres, the triangles index; at least four.
   *
   * @minItems 4
   */
  vertices: IAutoMovieVector3[];

  /**
   * Triangles as flat vertex-index triples, so `triangles[3i]`,
   * `triangles[3i+1]` and `triangles[3i+2]` are one face. Each index is a whole
   * number naming a vertex, and the length is a multiple of three with at least
   * four faces, because nothing fewer closes a solid.
   *
   * @minItems 12
   */
  triangles: number[];
}
