/** Data and callback contracts shared by the LoftParameter operations. */
export namespace IAutoMovieLoftParameter {
  /**
   * Polygon correspondence for phase interpolation. Polar measures the angle
   * about the area centroid. Halves assigns one half-turn to each perimeter
   * arc between the extreme `+X` and `-X` crossings of the axis plane
   * `z = axis z`. Arclength maps the full perimeter from the `+X` crossing to
   * one turn. Use simple oriented sections with the crossings or star geometry
   * required by the selected rule.
   */
  export type Rule = "polar" | "halves" | "arclength";
}
