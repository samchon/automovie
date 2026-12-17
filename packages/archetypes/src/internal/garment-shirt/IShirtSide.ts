/** Finished widths of one side, each measured from its centre line. */
export interface IShirtSide {
  readonly chest: IShirtSide.IFaces;
  /** Hem widths after the side seam shift. */
  readonly hem: IShirtSide.IFaces;
  /** Widths at the measured levels after the side seam shift, upward from the hem. */
  readonly levels: readonly IShirtSide.ILevel[];
  /** Half sleeve widths at the underarm. */
  readonly sleeve: IShirtSide.IFaces;
  /** Half cuff widths. */
  readonly cuff: IShirtSide.IFaces;
  /** Height of both caps above the underarm seam. */
  readonly rise: number;
}
export namespace IShirtSide {
  export interface IFaces {
    readonly front: number;
    readonly back: number;
  }
  export interface ILevel extends IFaces {
    /** Height above the hem. */
    readonly height: number;
  }
}
