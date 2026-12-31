import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartOpening,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declarePanelCutProfile } from "../../internal/templates/AutoMovieArchetypePanel/declarePanelCutProfile";
import { declarePanelDoubleSwing } from "../../internal/templates/AutoMovieArchetypePanel/declarePanelDoubleSwing";
import { declarePanelLeaf } from "../../internal/templates/AutoMovieArchetypePanel/declarePanelLeaf";
import { declarePanelPivot } from "../../internal/templates/AutoMovieArchetypePanel/declarePanelPivot";
import { declarePanelSlide } from "../../internal/templates/AutoMovieArchetypePanel/declarePanelSlide";

/** Reusable architectural panel leaves, pivoting openings, double-swing pairs and sliding panels. */
export namespace AutoMovieArchetypePanel {
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Bound weight specification for a panel leaf. */
  export type Weight = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string>;

  /** Spring and damping parameters for a self-returning opening leaf. */
  export interface IReturnSpring {
    readonly stiffness: number;
    readonly damping: number;
  }

  /** Dimensions and options for a visible door or panel leaf solid. */
  export interface ILeafParams {
    readonly width?: Measure;
    readonly height?: Measure;
    readonly thickness?: Measure;
    readonly hingeSide?: "left" | "right";
    readonly material?: string;
    readonly weight?: Weight;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Inputs of one pivoting panel assembly. */
  export interface IPivotParams {
    readonly openingWidth?: Measure;
    readonly openingHeight?: Measure;
    readonly bottomGap?: Measure;
    readonly thickness?: Measure;
    readonly hingeSide?: "left" | "right";
    readonly range?: readonly [Measure, Measure];
    readonly frame?: IAutoMoviePart | IAutoMoviePartUse;
    readonly leaf?: IAutoMoviePart | IAutoMoviePartUse;
    readonly guideGap?: Measure | null;
    readonly spring?: IReturnSpring;
  }

  /** Inputs of one frameless double-swing opening. */
  export interface IDoubleSwingParams {
    readonly openingWidth?: Measure;
    readonly leafHeight?: Measure;
    readonly bottomGap?: Measure;
    readonly thickness?: Measure;
    readonly jambGap?: Measure;
    readonly meetingGap?: Measure;
    readonly swing?: Measure;
    readonly leftLeaf?: IAutoMoviePart | IAutoMoviePartUse;
    readonly rightLeaf?: IAutoMoviePart | IAutoMoviePartUse;
    readonly spring?: IReturnSpring;
    readonly material?: string;
  }

  /** Inputs of one sliding panel on a fixed rail. */
  export interface ISlideParams {
    readonly openingWidth?: Measure;
    readonly openingHeight?: Measure;
    readonly thickness?: Measure;
    readonly travel?: Measure;
    readonly leaf?: IAutoMoviePart | IAutoMoviePartUse;
    readonly material?: string;
  }

  /** Declare a replaceable solid door or panel leaf with hinge, guide, carrier and push declarations. */
  export function leaf(params: ILeafParams = {}): IAutoMoviePartLeaf {
    return declarePanelLeaf(params);
  }

  /** Declare a single pivoting panel over an installation frame. */
  export function pivot(params: IPivotParams = {}): IAutoMoviePartAssembly {
    return declarePanelPivot(params);
  }

  /** Declare a frameless two-leaf opposite-signed swinging opening. */
  export function doubleSwing(params: IDoubleSwingParams = {}): IAutoMoviePartAssembly {
    return declarePanelDoubleSwing(params);
  }

  /** Declare a sliding panel or gate along a fixed horizontal installation rail. */
  export function slide(params: ISlideParams = {}): IAutoMoviePartAssembly {
    return declarePanelSlide(params);
  }

  /** Declare a rectangular wall cut centred on the mount with its bottom at `sill`. */
  export function cutProfile(
    width: Measure,
    height: Measure,
    sill?: Measure,
  ): IAutoMoviePartOpening["cut"] {
    return declarePanelCutProfile(width, height, sill);
  }
}
