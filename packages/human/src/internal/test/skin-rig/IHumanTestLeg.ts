/** The left leg of a drawn body as a tape, a calliper and the eye read it, in millimetres. */
export interface IHumanTestLeg {
  /** Level sections from the ankle to above the fold of the buttock, a millimetre apart. */
  readonly sections: readonly IHumanTestLeg.ISection[];

  /** Every stated size at its own landmark. */
  readonly sizes: readonly IHumanTestLeg.ISize[];

  /** The sharpest turns of each outline between the ankle and the fold of the buttock. */
  readonly turns: Readonly<Record<IHumanTestLeg.Line, readonly IHumanTestLeg.ITurn[]>>;
}
export namespace IHumanTestLeg {
  /** An outline of the leg. */
  export type Line = "outside" | "inside" | "front" | "back";

  export interface ISection extends Readonly<Record<Line, number>> {
    readonly level: number;
    readonly girth: number;
  }

  export interface ISize {
    readonly name: string;
    readonly asked: number;
    readonly drawn: number;
  }

  export interface ITurn {
    readonly level: number;

    /** Change of the slope over 10 mm. */
    readonly change: number;
  }
}
