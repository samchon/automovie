import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFinish,
  IAutoMovieGarmentFold,
  IAutoMovieGarmentOverlay,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import { declareFinish } from "../../internal/primitives/garment-seam/declareFinish";
import { declareFold } from "../../internal/primitives/garment-seam/declareFold";
import { joinPorts } from "../../internal/primitives/garment-seam/joinPorts";
import { overlayPort } from "../../internal/primitives/garment-seam/overlayPort";
import { sewPart } from "../../internal/primitives/garment-seam/sewPart";

/** Garment seams, overlays, folds and finishes in metres. A port follows its stitch loop. */
export namespace AutoMovieArchetypeGarmentSeam {
  /** One part's contribution to a garment declaration. */
  export interface IPart
    extends Partial<
      Omit<IAutoMovieGarmentDeclaration, "type" | "id" | "location" | "name" | "density" | "fabric" | "spacing">
    > {
    /** Public ports carried by a scoped block. */
    readonly ports?: Readonly<Record<string, IAutoMovieGarmentDeclaration.IPort>>;
  }

  /** Directed intervals for sewing and whole run names for length constraints. */
  export type IPort = IAutoMovieGarmentDeclaration.IPort;

  /** A whole run, or the condition under which the seam keeps it. */
  export type IRunName =
    | string
    | { readonly run: string; readonly when?: IAutoMovieGarmentDeclaration.IPresence };

  /** Ports joined in sewing order. The second port is reversed as a whole. */
  export interface IJoin extends Omit<IAutoMovieGarmentSeam, "a" | "b"> {
    readonly a: IPort;

    /** Reversed as a whole for sewing. */
    readonly b: IPort;
  }

  /** Whole runs of two pieces sewn together, with the seam's own fields. */
  export interface ISew extends Omit<IAutoMovieGarmentSeam, "a" | "b"> {
    readonly a: string;
    readonly b: string;
    readonly runs: readonly IRunName[];
    readonly others?: readonly IRunName[];
  }

  /** A port sewn onto a line inside another piece. */
  export interface IOverlay extends Omit<IAutoMovieGarmentOverlay, "runs"> {
    readonly port: IPort;
  }

  /** Join matching ports, reversing the second port's span order and directions. */
  export function join(params: IJoin): IPart {
    return joinPorts(params);
  }

  /** Sew whole runs of two pieces that lie side by side with their outer faces the same way up. */
  export function sew(params: ISew): IPart {
    return sewPart(params);
  }

  /** Sew a port onto a line inside another piece. */
  export function overlay(params: IOverlay): IPart {
    return overlayPort(params);
  }

  /** Add one pressed fold line to the garment. */
  export function fold(params: IAutoMovieGarmentFold): IPart {
    return declareFold(params);
  }

  /** Add one edge finish to the garment. */
  export function finish(params: IAutoMovieGarmentFinish): IPart {
    return declareFinish(params);
  }
}
