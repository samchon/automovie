import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareDoubleSwingPanelPart } from "../../../internal/part-templates/declareDoubleSwingPanelPart";
import { declarePanelLeafPart } from "../../../internal/part-templates/declarePanelLeafPart";
import { declarePivotPanelPart } from "../../../internal/part-templates/declarePivotPanelPart";
import { declareSlidePanelPart } from "../../../internal/part-templates/declareSlidePanelPart";
import { panelCutProfile } from "../../../internal/part-templates/panelCutProfile";

/**
 * Reusable architectural opening, pivoting leaf, frameless double-swing and
 * sliding panel templates (AC32).
 *
 * Every declaration exposes explicit installation frames, cut profiles,
 * independent leaf controls, push sites and passable regions without requiring
 * permanent visible frame geometry or computing clearances in declarations.
 */
export namespace AutoMovieArchetypePanel {
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Bound weight specification for a panel leaf. */
  export type Weight = IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartLeaf.Weight,
    string
  >;

  /** Spring and damping parameters for a self-returning opening leaf. */
  export interface IReturnSpring {
    /** Return stiffness in N*m/rad. */
    readonly stiffness: number;

    /** Angular damping in N*m*s/rad. */
    readonly damping: number;
  }

  /** Dimensions and options for a visible door or panel leaf solid. */
  export interface ILeafParams {
    /** Leaf width along local X in metres. Default `0.9`. */
    readonly width?: Measure;

    /** Leaf height along local Y in metres. Default `2.1`. */
    readonly height?: Measure;

    /** Leaf thickness along local Z in metres. Default `0.044`. */
    readonly thickness?: Measure;

    /** Hinge jamb side on this leaf (`"left"` puts hinge at `+X`, `"right"` at `-X`). Default `"left"`. */
    readonly hingeSide?: "left" | "right";

    /** Leaf material. Default `"wood"`. */
    readonly material?: string;

    /** Mass rule for the leaf solid. Default `{ type: "density", kgPerM3: 600 }`. */
    readonly weight?: Weight;

    /** Optional high-detail replacement form in the leaf's local frame. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Single pivoting panel mounting a visible leaf on an installation frame. */
  export interface IPivotParams {
    /** Clear opening width in metres. Default `0.9`. */
    readonly openingWidth?: Measure;

    /** Clear opening height in metres. Default `2.1`. */
    readonly openingHeight?: Measure;

    /** Floor clearance gap below the leaf in metres. Default `0.01`. */
    readonly bottomGap?: Measure;

    /** Leaf thickness along Z in metres. Default `0.044`. */
    readonly thickness?: Measure;

    /** Hinge side (`"left"` or `"right"`). Default `"left"`. */
    readonly hingeSide?: "left" | "right";

    /** Rotational travel `[min, max]` in degrees. Default `[0, 110]`. */
    readonly range?: readonly [Measure, Measure];

    /**
     * Replaceable mounting frame exposing `mount`, `jamb`, `passage` and optional `guide`.
     *
     * Its `passage` site states both `width` along `+X` and `height` from its origin up.
     */
    readonly frame?: IAutoMoviePart | IAutoMoviePartUse;

    /** Replaceable visible leaf exposing `hinge`, `push` and optional `guide`. */
    readonly leaf?: IAutoMoviePart | IAutoMoviePartUse;

    /** Maximum coaxial bearing guide gap in metres (`null` omits the coaxial guide check). Default `0.001`. */
    readonly guideGap?: Measure | null;

    /** Optional return spring keeping the leaf self-centering when released. */
    readonly spring?: IReturnSpring;
  }

  /** Frameless two-leaf opposite-signed swinging opening (such as saloon doors). */
  export interface IDoubleSwingParams {
    /** Total clear opening width in metres. Default `1.2`. */
    readonly openingWidth?: Measure;

    /** Leaf height in metres. Default `1.2`. */
    readonly leafHeight?: Measure;

    /** Clearance gap from floor sill to bottom of leaves in metres. Default `0.5`. */
    readonly bottomGap?: Measure;

    /** Leaf thickness in metres. Default `0.036`. */
    readonly thickness?: Measure;

    /** Side jamb allowance in metres per side. Default `0.004`. */
    readonly jambGap?: Measure;

    /** Center meeting clearance between the two closed leaves in metres. Default `0.006`. */
    readonly meetingGap?: Measure;

    /** Double-acting swing stop magnitude in degrees (`[-swing, swing]`). Default `90`. */
    readonly swing?: Measure;

    /** Replaceable left leaf exposing `hinge` and `push`. */
    readonly leftLeaf?: IAutoMoviePart | IAutoMoviePartUse;

    /** Replaceable right leaf exposing `hinge` and `push`. */
    readonly rightLeaf?: IAutoMoviePart | IAutoMoviePartUse;

    /** Optional return spring shared independently by both leaves. */
    readonly spring?: IReturnSpring;

    /** Leaf material when constructing default leaves. Default `"wood"`. */
    readonly material?: string;
  }

  /** Sliding leaf or gate along a fixed installation rail. */
  export interface ISlideParams {
    /** Clear opening width in metres. Default `1.0`. */
    readonly openingWidth?: Measure;

    /** Clear opening height in metres. Default `2.1`. */
    readonly openingHeight?: Measure;

    /** Leaf thickness in metres. Default `0.044`. */
    readonly thickness?: Measure;

    /** Maximum slide travel in metres along `+X`. Default `openingWidth`. */
    readonly travel?: Measure;

    /** Replaceable leaf exposing `carrier` (rail carrier mount) and `push`. */
    readonly leaf?: IAutoMoviePart | IAutoMoviePartUse;

    /** Leaf material when constructing the default leaf. Default `"wood"`. */
    readonly material?: string;
  }

  /** Declare a replaceable solid door or panel leaf with hinge port, coaxial guide port and push sites. */
  export function leaf(params: ILeafParams = {}): IAutoMoviePartLeaf {
    return declarePanelLeafPart(params);
  }

  /**
   * Declare a single pivoting panel over an installation frame (empty by default,
   * requiring no fixed drawn frame geometry) with optional coaxial guide and return spring.
   */
  export function pivot(params: IPivotParams = {}): IAutoMoviePartAssembly {
    return declarePivotPanelPart(params);
  }

  /**
   * Declare a frameless two-leaf opposite-signed swinging opening (such as saloon doors).
   *
   * Uses an empty installation frame at the cut bottom midpoint (`+Z` toward destination)
   * with opposite-signed leaf hinges (`leftSwing`, `rightSwing`), independent push sites
   * and an explicit `passage` site.
   */
  export function doubleSwing(
    params: IDoubleSwingParams = {},
  ): IAutoMoviePartAssembly {
    return declareDoubleSwingPanelPart(params);
  }

  /** Declare a sliding panel or gate along a fixed horizontal installation rail. */
  export function slide(params: ISlideParams = {}): IAutoMoviePartAssembly {
    return declareSlidePanelPart(params);
  }

  /**
   * Construct a rectangular wall-plane cut rim `[x, y]` in metres (`+X` across, `+Y` up)
   * centered horizontally on the wall-opening midpoint for `IAutoMoviePartOpening.cut`.
   */
  export function cutProfile(
    width: number,
    height: number,
    sill = 0,
  ): readonly (readonly [number, number])[] {
    return panelCutProfile(width, height, sill);
  }
}
