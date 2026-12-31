import type { IAutoMovieModelElement } from "../model/declaration/IAutoMovieModelElement";

/**
 * A Catmull-Clark control surface fixed in the assembly's root frame. The
 * surface may have boundaries and handles. It adds no mass or collider.
 *
 * Vertex, face and sharp-edge keys are literal names in separate local maps.
 * Keys determine identity across edits and survive a change of entry order.
 */
export interface IAutoMoviePartCage
  extends Readonly<Pick<IAutoMovieModelElement, "material" | "color" | "opacity" | "roughness">> {
  /** Finite local [X, Y, Z] coordinates in metres. Every vertex belongs to one connected fan of faces. */
  readonly vertices: Readonly<Record<string, readonly [number, number, number]>>;

  /**
   * At least one polygon. Each lists three or more distinct vertex keys in
   * counterclockwise order from outside, without repeating the first key.
   * Adjacent faces traverse their shared edge in opposite directions. Each
   * edge belongs to one or two faces. Descendant triangles keep the face key.
   */
  readonly faces: Readonly<Record<string, readonly string[]>>;

  /**
   * Permanently sharp edges, each named once by its two endpoint keys in
   * either order. Boundary edges are always sharp. Omit or leave empty for
   * smooth interior edges throughout.
   */
  readonly sharp?: Readonly<Record<string, readonly [string, string]>>;

  /**
   * Greatest allowed distance from the refined drawing to the limit surface
   * in local metres. A stricter limit on a feature still applies.
   *
   * @exclusiveMinimum 0
   */
  readonly deviation: number;
}
