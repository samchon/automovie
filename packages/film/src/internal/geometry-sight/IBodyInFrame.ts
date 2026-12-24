/** Where one whole body stands against the picture. */
export interface IBodyInFrame {
  /** Wholly inside the view, across an edge of it, or wholly outside. */
  frame: "inside" | "across" | "outside";

  /**
   * Least distance of a vertex in front of the camera from the edge of the
   * picture, in halves of the picture; negative outside, infinite when no
   * vertex is in front.
   */
  margin: number;
}
