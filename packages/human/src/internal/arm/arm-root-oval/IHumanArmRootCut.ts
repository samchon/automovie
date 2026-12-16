/** Horizontal section of a descending unit-radius cylinder. */
export interface IHumanArmRootCut {
  /** Forward displacement per unit of descent. */
  readonly forward: number;
  /** Outward displacement per unit of descent. */
  readonly lateral: number;
  /** Lateral half span per unit of radius. */
  readonly stretch: number;
  /** Forward offset at the lateral extreme per unit of radius. */
  readonly skew: number;
  /** Forward half chord at the lateral centre per unit of radius. */
  readonly halfChord: number;
  /** Forward half span per unit of radius. */
  readonly breadth: number;
}
