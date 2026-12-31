import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSolid,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import { GARMENT_FASTENERS } from "../../internal/primitives/garment-closure/GARMENT_FASTENERS";
import { declareButton } from "../../internal/primitives/garment-closure/declareButton";
import { declareHardware } from "../../internal/primitives/garment-closure/declareHardware";
import { declarePairs } from "../../internal/primitives/garment-closure/declarePairs";
import { declareTie } from "../../internal/primitives/garment-closure/declareTie";
import { declareZipper } from "../../internal/primitives/garment-closure/declareZipper";
import { placketPart } from "../../internal/primitives/garment-closure/placketPart";
import { pullPart } from "../../internal/primitives/garment-closure/pullPart";

/** Fasten after sewing. Declare the cloth around the opening separately. */
export namespace AutoMovieArchetypeGarmentClosure {
  /** One part's contribution to a garment declaration. */
  export interface IPart
    extends Partial<
      Omit<
        IAutoMovieGarmentDeclaration,
        "type" | "id" | "location" | "name" | "density" | "fabric" | "spacing"
      >
    > {
    /** Public ports carried by a scoped block. */
    readonly ports?: Readonly<Record<string, IAutoMovieGarmentDeclaration.IPort>>;
  }

  /** A hardware body fixed at one flat garment site. */
  export interface IHardware {
    readonly site: IAutoMovieGarmentSite;
    readonly body: IAutoMovieGarmentSolid.IBody;
  }

  /** A button joining two points, with its ledge on the side that carries it. */
  export interface IButton extends IAutoMovieGarmentDeclaration.IClosure {
    /** Ledge on the side that carries the button. */
    readonly at: IAutoMovieGarmentSite.ILedge["at"];

    /** ESTIMATE by default for dimensions, density and finish. */
    readonly body?: IAutoMovieGarmentSolid.IBody;
  }

  /** One zipper tooth joining two points, with its ledge stop. */
  export interface ITooth
    extends Omit<IAutoMovieGarmentDeclaration.IClosure, "id"> {
    readonly at: IAutoMovieGarmentSite.ILedge["at"];
  }

  /** A zipper track with its open-end slider and ordered teeth. */
  export interface IZipper {
    readonly id: string;

    /** Slider at the open end. */
    readonly at: IAutoMovieGarmentSite.ILedge["at"];

    /** Ordered from open to closed. @minItems 1 */
    readonly teeth: readonly ITooth[];

    /** ESTIMATE by default for dimensions, mass and finish. */
    readonly body?: IAutoMovieGarmentSolid.IBody;
  }

  /** Crossed lacing pairs in closing order. */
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

  /** Join two points with a button and its ledge-mounted body. */
  export function button(params: IButton): IPart {
    return declareButton(params);
  }

  /** Join ordered teeth with a zipper track and moving slider. */
  export function zipper(params: IZipper): IPart {
    return declareZipper(params);
  }

  /** Point pairs constrain the opening. Declare visible cords as strips. */
  export function lacing(params: ILacing): IPart {
    return declarePairs(params);
  }

  /** Join the free ends at one knot. */
  export function tie(params: IAutoMovieGarmentDeclaration.IClosure): IPart {
    return declareTie(params);
  }

  /** Fix one hardware solid at a site. */
  export function hardware(params: IHardware): IPart {
    return declareHardware(params);
  }

  /** A row of fastener bodies at named points of a piece. */
  export function placket(params: IPlacket): IPart {
    return placketPart(params);
  }

  /** A slider that rests open and stops at each named mark in order. */
  export function pull(params: IPull): IPart {
    return pullPart(params);
  }
}
