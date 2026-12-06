/** One triangle of a growing quickhull. */
export interface IPhysicalHullTriangle {
  /** Point indices, counter clockwise seen from outside. */
  corners: [number, number, number];

  /** Outward normal, unit length unless the corners are collinear. */
  normal: [number, number, number];

  /** The plane's distance from the origin along the normal. */
  offset: number;

  /** The triangle across the edge leaving each corner. */
  neighbours: [
    IPhysicalHullTriangle | null,
    IPhysicalHullTriangle | null,
    IPhysicalHullTriangle | null,
  ];

  /** Which edge of that triangle each of those edges is. */
  sides: [number, number, number];

  /** Points filed in front of this triangle. */
  outside: number[];

  /** Whether the triangle is still on the hull. */
  alive: boolean;
}
