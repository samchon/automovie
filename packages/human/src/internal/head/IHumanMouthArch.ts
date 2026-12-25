/** The curve along which the teeth of a jaw stand, and the edge it is placed at. */
export namespace IHumanMouthArch {
  /** A beta arch fitted to one quadrant's teeth. */
  export interface IArch {
    /** Full width between the arch's ends, mm. */
    width: number;

    /** Depth from the ends' line to the front, mm. */
    depth: number;
  }

  /** Place of the upper incisal edge in the midsagittal plane, forward and up, mm. */
  export type PlaceEdge = [number, number];
}
