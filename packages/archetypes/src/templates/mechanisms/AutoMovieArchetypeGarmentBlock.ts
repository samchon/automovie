import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFabric,
  IAutoMovieVector2,
} from "@automovie/interface";

import { declareBodiceBlock } from "../../internal/templates/garment-block/declareBodiceBlock";
import { declareCollarBlock } from "../../internal/templates/garment-block/declareCollarBlock";
import { declareDigitStallBlock } from "../../internal/templates/garment-block/declareDigitStallBlock";
import { declareHoodBlock } from "../../internal/templates/garment-block/declareHoodBlock";
import { declareSkirtGoreBlock } from "../../internal/templates/garment-block/declareSkirtGoreBlock";
import { declareSleeveBlock } from "../../internal/templates/garment-block/declareSleeveBlock";
import { declareSockBlock } from "../../internal/templates/garment-block/declareSockBlock";
import { declareTrouserLegBlock } from "../../internal/templates/garment-block/declareTrouserLegBlock";
import type { AutoMovieArchetypeGarmentDraft } from "../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";

/** Reusable drafted garment blocks parameterized over wearer measures, namely sections, landmarks and ease. */
export namespace AutoMovieArchetypeGarmentBlock {
  /** One symbolic garment measure, section, landmark or ease expression. */
  export type Formula = IAutoMovieGarmentDeclaration.Formula;

  /** Fields common to every drafted block. */
  export interface IBlockBase {
    /** Block name used as the figure and piece prefix. */
    readonly id: string;
    /** Signed ease added symbolically to the measured arc. */
    readonly ease: Formula;
    /** Cut-line offset around every piece edge, metres. */
    readonly allowance: number;
    /** Warp direction in the piece axes. */
    readonly grain?: IAutoMovieVector2;
    /** Cloth cut for the block, where it differs from the garment cloth. */
    readonly fabric?: IAutoMovieGarmentFabric;
    /** Cloth plies joined across the piece. */
    readonly plies?: number;
    /** Piece mesh spacing override, metres. */
    readonly spacing?: number;
  }

  /** One trapezoid block from a measured arc and symbolic ease. */
  export interface ITrapezoidBlock extends IBlockBase {
    /** Wearer section, landmark or other symbolic arc measure. */
    readonly measure: Formula;
    /** Lower opening width, metres. */
    readonly hem: number;
    /** Height from hem to waist, metres. */
    readonly length: number;
    /** Optional retained waist dart. */
    readonly dart?: AutoMovieArchetypeGarmentPiece.ITrapezoidDart;
  }

  /** One rectangular strip block from a measured arc and symbolic ease. */
  export interface IStripBlock extends IBlockBase {
    /** Wearer section, landmark or other symbolic length measure. */
    readonly measure: Formula;
    /** Strip length, metres. */
    readonly length: number;
    /** Named edges left free. */
    readonly free?: AutoMovieArchetypeGarmentPiece.IStrip["free"];
  }

  /** A bodice with separate front and back arcs meeting at both side seams. */
  export interface IBodiceInput extends IBlockBase {
    readonly front: Formula;
    readonly back: Formula;
    readonly hem: number;
    readonly length: number;
    readonly dart?: AutoMovieArchetypeGarmentPiece.ITrapezoidDart;
  }

  /** A sleeve block around one arm measure. */
  export type ISleeveInput = ITrapezoidBlock;

  /** A trouser leg block around one leg measure. */
  export type ITrouserLegInput = ITrapezoidBlock;

  /** A skirt gore block around one gore measure. */
  export type ISkirtGoreInput = ITrapezoidBlock;

  /** A hood block around one head or neck measure. */
  export type IHoodInput = ITrapezoidBlock;

  /** A standing collar band from one neck measure. */
  export type ICollarInput = IStripBlock;

  /** A finger or digit stall tube from one digit measure. */
  export type IDigitStallInput = IStripBlock;

  /** A leg section above the ankle of a sock block. */
  export interface ISockLevel {
    /** Height of the section above the sole. */
    readonly height: Formula;
    /** Circumference of the leg at the section. */
    readonly girth: Formula;
  }

  /**
   * Two halves along the profile of a foot and leg. Every measure may be a number,
   * a section of the wearer or a distance between wearer joints.
   */
  export interface ISockInput {
    /** Prefix of the halves and figures. Absent names them `left` and `right`, for a sock alone. */
    readonly id?: string;
    /** Footless ends at the ankle. Open toe ends where the toe round begins. Defaults to closed. */
    readonly style?: "closed" | "openToe" | "footless";
    /** Circumference round the ball of the foot. */
    readonly foot: Formula;
    /** Smallest circumference above the ankle bones. */
    readonly ankle: Formula;
    /** Circumference of the cuff. */
    readonly cuff: Formula;
    /** Signed addition to every circumference. A knit is cut smaller than the leg. */
    readonly ease?: Formula;
    /** Heel to toe. */
    readonly length: Formula;
    /** Sole to the level of `ankle`. */
    readonly ankleHeight: Formula;
    /** Sole to the rim of the cuff. */
    readonly height: Formula;
    /** How far the heel's round reaches. Defaults to a quarter of `foot`. */
    readonly heel?: Formula;
    /** How far the toe's round reaches. Defaults to a quarter of `foot`. */
    readonly toe?: Formula;
    /** How far the back of the leg stands forward of the heel, metres. */
    readonly pouch?: number;
    /** Ordered upward from the ankle. */
    readonly profile?: readonly ISockLevel[];
    /** Height of a separate cuff that the caller sews above the block. */
    readonly band?: number;
    /** Cut-line offsets from the stitch line, the cuff offset at the rim. */
    readonly allowance: { readonly seam: number; readonly cuff: number };
    /** Straight pieces each curve is drawn with. */
    readonly segments: number;
    /** Warp direction in the piece axes. */
    readonly grain?: IAutoMovieVector2;
    /** Cloth cut for the block, where it differs from the garment cloth. */
    readonly fabric?: IAutoMovieGarmentFabric;
    /** Cloth plies joined across each half. */
    readonly plies?: number;
    /** Piece mesh spacing override, metres. */
    readonly spacing?: number;
  }

  /** Draft a front and back bodice block joined at both sides. */
  export function bodice(input: IBodiceInput): AutoMovieArchetypeGarmentDraft.IPart {
    return declareBodiceBlock(input);
  }

  /** Draft a sleeve trapezoid block around one arm measure. */
  export function sleeve(input: ISleeveInput): AutoMovieArchetypeGarmentDraft.IPart {
    return declareSleeveBlock(input);
  }

  /** Draft a trouser leg block around one leg measure. */
  export function trouserLeg(input: ITrouserLegInput): AutoMovieArchetypeGarmentDraft.IPart {
    return declareTrouserLegBlock(input);
  }

  /** Draft a skirt gore block around one gore measure. */
  export function skirtGore(input: ISkirtGoreInput): AutoMovieArchetypeGarmentDraft.IPart {
    return declareSkirtGoreBlock(input);
  }

  /** Draft a collar band strip from one neck measure. */
  export function collar(input: ICollarInput): AutoMovieArchetypeGarmentDraft.IPart {
    return declareCollarBlock(input);
  }

  /** Draft a hood block around one head or neck measure. */
  export function hood(input: IHoodInput): AutoMovieArchetypeGarmentDraft.IPart {
    return declareHoodBlock(input);
  }

  /** Draft a digit stall strip from one digit measure. */
  export function digitStall(input: IDigitStallInput): AutoMovieArchetypeGarmentDraft.IPart {
    return declareDigitStallBlock(input);
  }

  /** Draft the two halves of a sock, joined along the profile of the foot and leg. */
  export function sock(input: ISockInput): AutoMovieArchetypeGarmentDraft.IPart {
    return declareSockBlock(input);
  }
}
