import type {
  IAutoMovieRigCouplingSum,
  IAutoMovieRigCouplingSwing,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
} from "@automovie/interface";

/** The part between the chest and an upper arm, which rises with the arm. */
export interface IFigureGirdle {
  /** The upper arm that it carries. */
  readonly carries: string;

  /** The part itself. Its solids and its mass are those of the chest. */
  readonly link: IAutoMovieRigLink;

  /** The joint at the breastbone. Its first axis is the one that follows. */
  readonly joint: IAutoMovieRigJoint;

  /** What it follows. */
  readonly coupling: IAutoMovieRigCouplingSwing;

  /** What the raise that follows and the free one keep together. */
  readonly whole: IAutoMovieRigCouplingSum;
}
