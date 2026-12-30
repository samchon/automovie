import type {
  IAutoMovieGarmentDeclaration as D,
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

/** Compose garment declarations in metres. A port follows its stitch loop. */
export namespace AutoMovieArchetypeGarment {
  /** Use `waist.frontLeft`, `waist.frontRight`, `waist.backLeft`, `waist.backRight` in this order. */
  export const QUARTERS = GARMENT_QUARTERS;

  /** Raw contributions use the garment's namespace. */
  export interface IPart extends Partial<Omit<D, "type" | "id" | "location" | "name" | "density" | "fabric" | "spacing">> {}

  /** Directed intervals for sewing and whole run names for length constraints. */
  export type IPort = D.IPort;

  export interface IBlock extends IPart {
    readonly pieces: readonly D.IPiece[];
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
    extends IPart, Pick<D, "id" | "density" | "fabric" | "spacing"> {
    readonly name?: string;
    readonly parts: readonly (IPart | IComponent)[];
  }

  /** Width along X and length along Y. Name only the edges to leave free. */
  export interface IStrip extends Pick<
    D.IPiece,
    "id" | "fabric" | "plies" | "placement" | "spacing" | "mirror"
  > {
    /** Metres or the name of a width figure in the assembly. */
    readonly width: D.Amount;
    readonly length: number;
    readonly allowance: number;
    readonly grain?: D.IPiece["grain"];
    readonly free?: Partial<Record<"bottom" | "right" | "top" | "left", string>>;
  }

  /** Two equal charts joined at both sides. The width is the full girth. */
  export interface ITube extends Omit<IStrip, "free" | "placement" | "mirror" | "width"> {
    readonly width: number;
    readonly top?: string;
    readonly bottom?: string;
    readonly front?: D.IPlacement;
    readonly back?: D.IPlacement;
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

  export interface IOverlay extends Omit<IAutoMovieGarmentOverlay, "runs"> {
    readonly port: IPort;
  }

  export interface IDart extends D.IDart {
    readonly piece: D.IPiece;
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
  ): D {
    return assembleGarment(location, params);
  }

  export function block(params: IComponent): IBlock {
    return scopeBlock(params);
  }

  /** Each run exposes a port by its own name. */
  export function panel(params: D.IPiece): IBlock {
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
}
