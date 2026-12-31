import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSite,
  IAutoMovieGarmentSolid,
} from "@automovie/interface";

import { declareButton } from "../../internal/garment-closure/declareButton";
import { declareHardware } from "../../internal/garment-closure/declareHardware";
import { declarePairs } from "../../internal/garment-closure/declarePairs";
import { declareZipper } from "../../internal/garment-closure/declareZipper";
import { placketPart } from "../../internal/garment-closure/placketPart";
import { pullPart } from "../../internal/garment-closure/pullPart";
import { GARMENT_FASTENERS } from "../../internal/garment-pattern/GARMENT_FASTENERS";
import type { AutoMovieArchetypeGarment } from "./AutoMovieArchetypeGarment";

/** Fasten after sewing. Declare the cloth around the opening separately. */
export namespace AutoMovieArchetypeGarmentClosure {
  export interface IHardware {
    readonly site: IAutoMovieGarmentSite;
    readonly body: IAutoMovieGarmentSolid.IBody;
  }

  export interface IButton extends IAutoMovieGarmentDeclaration.IClosure {
    /** Ledge on the side that carries the button. */
    readonly at: IAutoMovieGarmentSite.ILedge["at"];
    /** ESTIMATE by default for dimensions, density and finish. */
    readonly body?: IAutoMovieGarmentSolid.IBody;
  }

  export interface ITooth extends Omit<IAutoMovieGarmentDeclaration.IClosure, "id"> {
    readonly at: IAutoMovieGarmentSite.ILedge["at"];
  }

  export interface IZipper {
    readonly id: string;
    /** Slider at the open end. */
    readonly at: IAutoMovieGarmentSite.ILedge["at"];
    /** Ordered from open to closed. @minItems 1 */
    readonly teeth: readonly ITooth[];
    /** ESTIMATE by default for dimensions, mass and finish. */
    readonly body?: IAutoMovieGarmentSolid.IBody;
  }

  export interface ILacing {
    readonly id: string;
    /** Authored crossovers in closing order. @minItems 1 */
    readonly pairs: readonly Omit<IAutoMovieGarmentDeclaration.IClosure, "id">[];
  }

  /** A place on a piece, with the point toward which the cloth lies to the left. */
  export interface IMark {
    readonly point: IAutoMovieGarmentDeclaration.Point;
    readonly toward: IAutoMovieGarmentDeclaration.Point;
  }

  /** A row of fastener bodies standing at named points of a piece. */
  export interface IPlacket {
    readonly prefix: string;
    readonly piece: string;
    readonly marks: readonly IMark[];
    readonly body: IAutoMovieGarmentSolid.IBody;
  }

  /** A pull that rests open and climbs to each stop as its closure shuts. */
  export interface IPull {
    readonly id: string;
    readonly piece: string;
    /** Prefix of the closures in `marks`: their ids are `<closure>.<n>`. */
    readonly closure: string;
    /** Where the open slider stands. */
    readonly rest: IMark;
    /** Ordered stops of the slider. */
    readonly marks: readonly IMark[];
    /** One further stop, with its own closure unless the prefix's next index is meant. */
    readonly top?: IMark & { readonly closure?: string };
    /** ESTIMATE by default: the slider of {@link FASTENERS}. */
    readonly body?: IAutoMovieGarmentSolid.IBody;
  }

  /** What a garment closes with where its author states nothing else. */
  export const FASTENERS = GARMENT_FASTENERS;

  export function button(params: IButton): AutoMovieArchetypeGarment.IPart {
    return declareButton(params);
  }

  export function zipper(params: IZipper): AutoMovieArchetypeGarment.IPart {
    return declareZipper(params);
  }

  /** Point pairs constrain the opening. Declare visible cords as strips. */
  export function lacing(params: ILacing): AutoMovieArchetypeGarment.IPart {
    return declarePairs(params);
  }

  /** Join the free ends at one knot. */
  export function tie(params: IAutoMovieGarmentDeclaration.IClosure): AutoMovieArchetypeGarment.IPart {
    return { closures: [params] };
  }

  export function hardware(params: IHardware): AutoMovieArchetypeGarment.IPart {
    return declareHardware(params);
  }

  /** A row of fastener bodies at named points of a piece. */
  export function placket(params: IPlacket): AutoMovieArchetypeGarment.IPart {
    return placketPart(params);
  }

  /** A slider that rests open and stops at each named mark in order. */
  export function pull(params: IPull): AutoMovieArchetypeGarment.IPart {
    return pullPart(params);
  }
}
