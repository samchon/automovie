/** What one mixed expression does to the paired edges and the skin of a face. */
export interface IHumanFaceMixReading {
  /** The lips' free edges. */
  lips: IHumanFaceMixReading.IEdges;

  /** The margins of each eye's lids. */
  lids: {
    left: IHumanFaceMixReading.IEdges;
    right: IHumanFaceMixReading.IEdges;
  };

  /** Triangles turned past the plane of rest that no single expression turns. */
  turned: {
    /** Triangle numbers of the skin. */
    triangles: number[];

    /** Their area at rest, square millimetres. */
    area: number;
  };
}
export namespace IHumanFaceMixReading {
  /** Two edges that meet when closed, in millimetres. */
  export interface IEdges {
    /** Greatest distance of the upper edge above the lower one. */
    open: number;

    /** Greatest distance of the upper edge below the lower one. */
    crossed: number;
  }
}
