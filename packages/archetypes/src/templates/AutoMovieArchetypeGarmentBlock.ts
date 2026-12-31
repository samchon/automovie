import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFabric,
  IAutoMovieVector2,
} from "@automovie/interface";

import { declareBodiceBlock } from "../internal/templates/garment-block/declareBodiceBlock";
import { declareCollarBlock } from "../internal/templates/garment-block/declareCollarBlock";
import { declareDigitStallBlock } from "../internal/templates/garment-block/declareDigitStallBlock";
import { declareHoodBlock } from "../internal/templates/garment-block/declareHoodBlock";
import { declareSkirtGoreBlock } from "../internal/templates/garment-block/declareSkirtGoreBlock";
import { declareSleeveBlock } from "../internal/templates/garment-block/declareSleeveBlock";
import { declareTrouserLegBlock } from "../internal/templates/garment-block/declareTrouserLegBlock";
import type { AutoMovieArchetypeGarmentDraft } from "../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { AutoMovieArchetypeGarmentPiece } from "../primitives/garment/AutoMovieArchetypeGarmentPiece";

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
}
