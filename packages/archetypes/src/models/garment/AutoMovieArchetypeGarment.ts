import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentFold,
  IAutoMovieGarmentOverlay,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import { addDart } from "../../internal/garment-assembly/addDart";
import { assembleGarment } from "../../internal/garment-assembly/assembleGarment";
import { declarePanel } from "../../internal/garment-assembly/declarePanel";
import { declarePleat } from "../../internal/garment-assembly/declarePleat";
import { declareStrap } from "../../internal/garment-assembly/declareStrap";
import { declareStrip } from "../../internal/garment-assembly/declareStrip";
import { declareTube } from "../../internal/garment-assembly/declareTube";
import { joinPorts } from "../../internal/garment-assembly/joinPorts";
import { overlayPort } from "../../internal/garment-assembly/overlayPort";
import { scopeBlock } from "../../internal/garment-assembly/scopeBlock";
import { GARMENT_QUARTERS } from "../../internal/garment-pattern/GARMENT_QUARTERS";
import { pocketAssembly } from "../../internal/garment-pattern/pocketAssembly";
import { pocketOpening } from "../../internal/garment-pattern/pocketOpening";
import { sewPart } from "../../internal/garment-pattern/sewPart";
import { slantedBagPoints } from "../../internal/garment-pattern/slantedBagPoints";
import { waistDartPoints } from "../../internal/garment-pattern/waistDartPoints";

/** Compose garment declarations in metres. A port follows its stitch loop. */
export namespace AutoMovieArchetypeGarment {
  /** Use `waist.frontLeft`, `waist.frontRight`, `waist.backLeft`, `waist.backRight` in this order. */
  export const QUARTERS = GARMENT_QUARTERS;

  /** Raw contributions use the garment's namespace. */
  export interface IPart extends Partial<Omit<IAutoMovieGarmentDeclaration, "type" | "id" | "location" | "name" | "density" | "fabric" | "spacing">> {}

  /** Directed intervals for sewing and whole run names for length constraints. */
  export type IPort = IAutoMovieGarmentDeclaration.IPort;

  export interface IBlock extends IPart {
    readonly pieces: readonly IAutoMovieGarmentDeclaration.IPiece[];
    /** Static ports. Read indexed ports with AutoMovieCompiler.expandGarmentGroups on this block. */
    readonly ports: Readonly<Record<string, IPort>>;
  }

  /**
   * Scope local names as `id.name`. Port keys stay public.
   *
   * Matching notches on opposite sides of a seam keep the same name across blocks.
   * A different seam may reuse that name.
   */
  export interface IComponent {
    readonly id: string;
    readonly part: IPart;
    readonly ports?: IBlock["ports"];
  }

  /** Fields on the assembly itself follow the contributions in `parts`. */
  export interface IParams
    extends IPart, Pick<IAutoMovieGarmentDeclaration, "id" | "density" | "fabric" | "spacing"> {
    readonly name?: string;
    readonly parts: readonly (IPart | IComponent)[];
  }

  /** Width along X and length along Y. Name only the edges to leave free. */
  export interface IStrip extends Pick<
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
  export interface ITube extends Omit<IStrip, "free" | "placement" | "mirror" | "width"> {
    readonly width: number;
    readonly top?: string;
    readonly bottom?: string;
    readonly front?: IAutoMovieGarmentDeclaration.IPlacement;
    readonly back?: IAutoMovieGarmentDeclaration.IPlacement;
  }

  /** Attach either short end to a line on another panel. */
  export interface IStrap extends IStrip {
    readonly start?: IAutoMovieGarmentOverlay.ILine;
    readonly end?: IAutoMovieGarmentOverlay.ILine;
  }

  export interface IJoin extends Omit<IAutoMovieGarmentSeam, "a" | "b"> {
    readonly a: IPort;
    /** Reversed as a whole for sewing. */
    readonly b: IPort;
  }

  /** A whole run, or the condition under which the seam keeps it. */
  export type IRunName = string | { readonly run: string; readonly when?: IAutoMovieGarmentDeclaration.IPresence };

  /** Whole runs of two pieces sewn together, with the seam's own fields. */
  export interface ISew {
    readonly id: string;
    readonly a: string;
    readonly b: string;
    readonly runs: readonly IRunName[];
    readonly others?: readonly IRunName[];
    readonly ease?: IAutoMovieGarmentSeam["ease"];
    readonly mark?: IAutoMovieGarmentSeam["mark"];
  }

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

  /** The lower corners of the bag of a slanted mouth. */
  export interface ISlantedBag {
    /** What the names of all these points begin with. */
    readonly prefix: string;
    /** Length of the bag below the middle of the mouth. */
    readonly depth: IAutoMovieGarmentDeclaration.Coordinate;
    /** The direction from the centre toward the side. */
    readonly sign: 1 | -1;
    /** The free width beside the mouth. */
    readonly clear: IAutoMovieGarmentDeclaration.Coordinate;
  }

  /** The points and handles of a dart set into a curved waist. */
  export interface IWaistDart {
    /** The full name of each point in the piece. */
    readonly name: (id: string) => string;
    /** The side of the chart on which the piece lies, `1` where the waist runs toward positive `X` from the centre. */
    readonly turn: 1 | -1;
    /** Absent: the dart is always there. */
    readonly when?: IAutoMovieGarmentDeclaration.IPresence;
    /** The waist without the dart, from the centre to the side. */
    readonly curve: IAutoMovieGarmentDeclaration.ICurve;
    /** The way along that curve to each end of the mouth. */
    readonly mouth: { readonly inner: IAutoMovieGarmentDeclaration.Coordinate; readonly outer: IAutoMovieGarmentDeclaration.Coordinate };
    readonly depth: IAutoMovieGarmentDeclaration.Coordinate;
  }

  export interface IOverlay extends Omit<IAutoMovieGarmentOverlay, "runs"> {
    readonly port: IPort;
  }

  export interface IDart extends IAutoMovieGarmentDeclaration.IDart {
    readonly piece: IAutoMovieGarmentDeclaration.IPiece;
  }

  /** Two pressed lines in the same direction, with opposite rest angles. */
  export interface IPleat extends Omit<
    IAutoMovieGarmentFold,
    "points" | "degrees"
  > {
    readonly ridge: IAutoMovieGarmentFold["points"];
    readonly valley: IAutoMovieGarmentFold["points"];
    /** Magnitude in degrees. Defaults to a fully pressed fold. */
    readonly angle?: number;
  }

  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams,
  ): IAutoMovieGarmentDeclaration {
    return assembleGarment(location, params);
  }

  export function block(params: IComponent): IBlock {
    return scopeBlock(params);
  }

  /** Each run exposes a port by its own name. */
  export function panel(params: IAutoMovieGarmentDeclaration.IPiece): IBlock {
    return declarePanel(params);
  }

  /** Give each named end an interior station so it can turn around a support. */
  export function strip(params: IStrip, curved?: readonly ("bottom" | "top")[]): IBlock {
    return declareStrip(params, curved);
  }

  export function tube(params: ITube): IBlock {
    return declareTube(params);
  }

  export function strap(params: IStrap): IBlock {
    return declareStrap(params);
  }

  export function join(params: IJoin): IPart {
    return joinPorts(params);
  }

  export function overlay(params: IOverlay): IPart {
    return overlayPort(params);
  }

  /** Cut a wedge from the stated chart. Include its intake in the authored width. */
  export function dart(params: IDart): IBlock {
    return addDart(params);
  }

  export function pleat(params: IPleat): IPart {
    return declarePleat(params);
  }

  /** Sew whole runs of two pieces that lie side by side with their outer faces the same way up. */
  export function sew(params: ISew): IPart {
    return sewPart(params);
  }

  /** Cut the slit of a pocket into a piece. */
  export function mouth(params: Pick<IPocket, "id" | "mouth" | "allowance" | "gap">): IAutoMovieGarmentDeclaration.IOpening {
    return pocketOpening(params);
  }

  /** Hang the bag of a pocket behind the mouth that `mouth` cuts. */
  export function pocket(params: IPocketPlacement): IPart & Required<
    Pick<IPart, "pieces" | "seams" | "overlays" | "finishes" | "sites">
  > {
    return pocketAssembly(params);
  }

  /** The lower corners of the bag of a slanted pocket mouth. */
  export function slantedBag(params: ISlantedBag): readonly IAutoMovieGarmentDeclaration.Construction[] {
    return slantedBagPoints(params);
  }

  /** The points and handles of a dart set into a curved waist. */
  export function waistDart(params: IWaistDart): readonly IAutoMovieGarmentDeclaration.Construction[] {
    return waistDartPoints(params);
  }
}
