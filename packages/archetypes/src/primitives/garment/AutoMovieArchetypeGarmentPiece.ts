import type {
  IAutoMovieGarmentCoverage,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFold,
  IAutoMovieGarmentOverlay,
  IAutoMovieGarmentSite,
  IAutoMovieGarmentSolid,
  IAutoMovieVector2,
} from "@automovie/interface";

import { declareBlock } from "../../internal/primitives/garment-piece/declareBlock";
import { declareDart } from "../../internal/primitives/garment-piece/declareDart";
import { declareInnerDart } from "../../internal/primitives/garment-piece/declareInnerDart";
import { declareOpening } from "../../internal/primitives/garment-piece/declareOpening";
import { declarePanel } from "../../internal/primitives/garment-piece/declarePanel";
import { declarePatch } from "../../internal/primitives/garment-piece/declarePatch";
import { declarePleat } from "../../internal/primitives/garment-piece/declarePleat";
import { declarePocket } from "../../internal/primitives/garment-piece/declarePocket";
import { declareSling } from "../../internal/primitives/garment-piece/declareSling";
import { declareStrap } from "../../internal/primitives/garment-piece/declareStrap";
import { declareStrip } from "../../internal/primitives/garment-piece/declareStrip";
import { declareTrapezoid } from "../../internal/primitives/garment-piece/declareTrapezoid";
import { declareTube } from "../../internal/primitives/garment-piece/declareTube";
import { declareWrap } from "../../internal/primitives/garment-piece/declareWrap";

/** Compose garment declarations in metres. A port follows its stitch loop. */
export namespace AutoMovieArchetypeGarmentPiece {
  /** Raw contributions use the garment's namespace. */
  export interface IPart
    extends Partial<
      Omit<IAutoMovieGarmentDeclaration, "type" | "id" | "location" | "name" | "density" | "fabric" | "spacing">
    > {
    /** Public ports carried by a scoped block. */
    readonly ports?: Readonly<Record<string, IPort>>;
  }

  /** Directed intervals for sewing and whole run names for length constraints. */
  export type IPort = IAutoMovieGarmentDeclaration.IPort;

  /** A scoped block with public ports. */
  export interface IBlock extends IPart {
    readonly pieces: readonly IAutoMovieGarmentDeclaration.IPiece[];
    readonly ports: Readonly<Record<string, IPort>>;
  }

  /** One named component scoped as `id.name`. */
  export interface IComponent {
    readonly id: string;
    readonly part: IPart;
    readonly ports?: IBlock["ports"];
  }

  /** Width along X and length along Y. Name only the edges to leave free. */
  export interface IStrip
    extends Pick<
      IAutoMovieGarmentDeclaration.IPiece,
      "id" | "fabric" | "plies" | "placement" | "spacing" | "mirror"
    > {
    /** Metres or the name of a width figure in the assembly. */
    readonly width: IAutoMovieGarmentDeclaration.Amount;
    readonly length: number;
    readonly allowance: number;
    readonly grain?: IAutoMovieGarmentDeclaration.IPiece["grain"];
    readonly free?: Partial<Record<"bottom" | "right" | "top" | "left", string>>;
  }

  /** Two equal charts joined at both sides. The width is the full girth. */
  export interface ITube
    extends Omit<IStrip, "free" | "placement" | "mirror" | "width"> {
    readonly width: number;
    readonly top?: string;
    readonly bottom?: string;
    readonly front?: IAutoMovieGarmentDeclaration.IPlacement;
    readonly back?: IAutoMovieGarmentDeclaration.IPlacement;
  }

  /** A strip that attaches either short end to a line on another panel. */
  export interface IStrap extends IStrip {
    readonly start?: IAutoMovieGarmentOverlay.ILine;
    readonly end?: IAutoMovieGarmentOverlay.ILine;
  }

  /** A counterclockwise outline without repeating the first corner. */
  export interface IPatchOutline {
    readonly type: "outline";
    readonly points: readonly IAutoMovieVector2[];
  }

  /** A rectangular patch, strip or cross of two arms. */
  export interface IPatchRectangle {
    readonly type: "strip" | "cross" | "x";
    readonly width: number;
    readonly length: number;
  }

  /** A disc with a whole number of radial segments. */
  export interface IPatchDisc {
    readonly type: "disc";
    readonly radius: number;
    /** @type uint32 @minimum 3 */
    readonly segments: number;
  }

  /** A star with a whole number of tips. */
  export interface IPatchStar {
    readonly type: "star";
    readonly radius: number;
    readonly inner: number;
    /** @type uint32 @minimum 3 */
    readonly tips: number;
  }

  /** A lens-shaped leaf with a whole number of curve steps. */
  export interface IPatchLeaf {
    readonly type: "leaf";
    readonly width: number;
    readonly length: number;
    /** @type uint32 @minimum 2 */
    readonly segments: number;
  }

  /** A cut patch outline. */
  export type IPatchShape =
    | IPatchOutline
    | IPatchRectangle
    | IPatchDisc
    | IPatchStar
    | IPatchLeaf;

  /** A patch cut with its optional dressing coverage request. */
  export interface IPatch
    extends Pick<
      IAutoMovieGarmentDeclaration.IPiece,
      "id" | "grain" | "fabric" | "plies" | "placement" | "spacing"
    > {
    readonly shape: IPatchShape;
    readonly allowance: number;
    /** Pass this to the dressing's coverage check. */
    readonly coverage?: IAutoMovieGarmentCoverage;
  }

  /** A patch block carrying its coverage request. */
  export interface IPatchBlock extends IBlock {
    readonly coverage?: IAutoMovieGarmentCoverage;
  }

  /** A strip wound in courses around a named wearer ring. */
  export interface IWrap
    extends Omit<IStrip, "free" | "placement" | "mirror" | "width"> {
    readonly width: number;
    /** Each course runs lengthwise around this wearer ring. */
    readonly ring: string;
    /** Start of the first course in the garment frame. */
    readonly origin: IAutoMovieGarmentDeclaration.IPlacement["translation"];
    /** Lap past the start of each course, in metres. */
    readonly overlap: number;
    /** Number of courses sewn edge to edge. @type uint32 @minimum 1 */
    readonly courses: number;
    /** Omit to leave both ends free. */
    readonly fastening?: "tie" | "button";
    /** Body for each course button. Omission uses the estimated shirt button. */
    readonly button?: IAutoMovieGarmentSolid.IBody;
  }

  /** A sheet panel with shoulder straps and named sites. */
  export interface ISling {
    readonly panel: IAutoMovieGarmentDeclaration.IPiece;
    readonly straps: readonly IStrap[];
    readonly sites: readonly IAutoMovieGarmentSite[];
  }

  /** A centred retained dart in a trapezoid block. */
  export interface ITrapezoidDart {
    /** Cloth taken up at the waist. */
    readonly intake: number;
    /** Depth of the apex below the waist. */
    readonly depth: number;
  }

  /** One unsewn trapezoid block drafted from its own measurements. */
  export interface ITrapezoid {
    /** The piece's name in the cut. */
    readonly id: string;
    /** Body arc before ease. */
    readonly waist: IAutoMovieGarmentDeclaration.Formula;
    /** Signed addition to the sewn waist. */
    readonly ease: number;
    /** Width at the lower opening. */
    readonly hem: number;
    /** Height from the hem to the waist. */
    readonly length: number;
    /** Warp direction in the block's own axes, the waist toward `+Y`. */
    readonly grain: IAutoMovieVector2;
    /** Offset from the stitch line to the cut line, the same all round. */
    readonly allowance: number;
    /** Centred retained fold. Omit for a flat waist. */
    readonly dart?: ITrapezoidDart;
  }

  /** A wedge cut from a run and sewn closed on a piece. */
  export interface IDart extends IAutoMovieGarmentDeclaration.IDart {
    readonly piece: IAutoMovieGarmentDeclaration.IPiece;
  }

  /** A double-pointed dart cut inside a piece. */
  export interface IInnerDart extends IAutoMovieGarmentDeclaration.IInnerDart {
    readonly piece: IAutoMovieGarmentDeclaration.IPiece;
  }

  /** An opening cut inside a piece from explicit lips. */
  export interface IOpening extends IAutoMovieGarmentDeclaration.IOpening {
    readonly piece: IAutoMovieGarmentDeclaration.IPiece;
  }

  /** A pocket-mouth slit cut inside a piece with its two lips. */
  export interface ISlitOpening
    extends Omit<IAutoMovieGarmentDeclaration.IOpening, "from" | "to" | "legs"> {
    readonly piece: IAutoMovieGarmentDeclaration.IPiece;
    /** Both ends of the mouth. The bag lies to the left of the way from the first to the second. */
    readonly mouth: readonly [IAutoMovieGarmentDeclaration.Point, IAutoMovieGarmentDeclaration.Point];
    readonly allowance: number;
    /** Width of the slit in the middle, of its length. */
    readonly gap: number;
  }

  /** Either an explicit opening or a symbolic pocket-mouth slit. */
  export type IOpeningInput = IOpening | ISlitOpening;

  /** A pocket inside a piece: the mouth that is cut into it and the bag that hangs behind. */
  export interface IPocket {
    /** The pocket's name, which its opening and its site have too. */
    readonly id: string;
    /** Both ends of the mouth. The bag lies to the left of the way from the first to the second. */
    readonly mouth: readonly [IAutoMovieGarmentDeclaration.Point, IAutoMovieGarmentDeclaration.Point];
    /** The other corners of the bag in the chart of the piece, from the second end back to the first. */
    readonly corners: readonly IAutoMovieGarmentDeclaration.Point[];
    /**
     * Where `corners` are sewn to the piece, one for each. A bag that is longer than the cloth
     * it hangs beside is sewn up there and stands off. Absent: where they are drawn.
     */
    readonly sewn?: readonly IAutoMovieGarmentDeclaration.Point[];
    /** How far a hand goes in. */
    readonly depth: IAutoMovieGarmentDeclaration.Coordinate;
    /** Offset of the cut lines from the stitch lines round the mouth and round the bag. */
    readonly allowance: number;
    /** Width of the slit in the middle, of its length. */
    readonly gap: number;
    /** Cloths of the lip over which a hand goes in. */
    readonly plies: number;
    /** `Z` at which the flat bag stands, between its piece and the body. */
    readonly stand: number;
  }

  /** Where a pocket bag lies on its piece. */
  export interface IPocketPlacement {
    readonly panel: Pick<IAutoMovieGarmentDeclaration.IPiece, "id" | "grain" | "mirror" | "points" | "placement">;
    readonly pocket: IPocket;
  }

  /** A pocket block with its bag, seams, overlay, finish and site. */
  export type IPocketBlock = IPart & Required<
    Pick<IPart, "pieces" | "ports" | "seams" | "overlays" | "finishes" | "sites">
  >;

  /** Two pressed lines in the same direction, with opposite rest angles. */
  export interface IPleat
    extends Omit<IAutoMovieGarmentFold, "points" | "degrees"> {
    readonly ridge: IAutoMovieGarmentFold["points"];
    readonly valley: IAutoMovieGarmentFold["points"];
    /** Magnitude in degrees. Defaults to a fully pressed fold. */
    readonly angle?: number;
  }

  /** Wrap a flat piece with ports for each run and opening lip. */
  export function panel(piece: IAutoMovieGarmentDeclaration.IPiece): IBlock {
    return declarePanel(piece);
  }

  /** Declare a rectangular strip with optional curved ends. */
  export function strip(
    params: IStrip,
    curved?: readonly ("bottom" | "top")[],
  ): IBlock {
    return declareStrip(params, curved);
  }

  /** Declare two equal charts joined at both sides into a tube. */
  export function tube(params: ITube): IBlock {
    return declareTube(params);
  }

  /** Declare a strip with optional end overlays onto another panel. */
  export function strap(params: IStrap): IBlock {
    return declareStrap(params);
  }

  /** Cut a patch from its outline, strip, cross, disc, star or leaf. */
  export function patch(params: IPatch): IPatchBlock {
    return declarePatch(params);
  }

  /** Wind repeated courses around a named ring with optional tie or button fastening. */
  export function wrap(params: IWrap): IBlock {
    return declareWrap(params);
  }

  /** Declare a suspended sheet panel with straps and sites. */
  export function sling(params: ISling): IBlock {
    return declareSling(params);
  }

  /** Declare one unsewn trapezoid block from its measured waist, hem, ease and dart. */
  export function trapezoid(params: ITrapezoid): IBlock {
    return declareTrapezoid(params);
  }

  /**
   * Scope local names as `id.name`. Port keys stay public.
   *
   * Matching notches on opposite sides of a seam keep the same name across blocks.
   * A different seam may reuse that name.
   */
  export function block(params: IComponent): IBlock {
    return declareBlock(params);
  }

  /** Cut a wedge from the stated chart. Include its intake in the authored width. */
  export function dart(params: IDart): IBlock {
    return declareDart(params);
  }

  /** Cut a double-pointed dart inside a piece. */
  export function innerDart(params: IInnerDart): IBlock {
    return declareInnerDart(params);
  }

  /** Cut an opening inside a piece from explicit lips or a symbolic pocket-mouth slit. */
  export function opening(params: IOpeningInput): IBlock {
    return declareOpening(params);
  }

  /** Hang the bag of a pocket behind the mouth that `opening` cuts. */
  export function pocket(params: IPocketPlacement): IPocketBlock {
    return declarePocket(params);
  }

  /** Press a ridge and a valley fold in the same direction with opposite rest angles. */
  export function pleat(params: IPleat): IPart {
    return declarePleat(params);
  }
}
