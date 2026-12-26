import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieGarmentSite as Site,
  IAutoMovieGarmentSolid as Solid,
} from "@automovie/interface";

import { declareButton } from "../../internal/garment-closure/declareButton";
import { declareZipper } from "../../internal/garment-closure/declareZipper";
import { declarePairs } from "../../internal/garment-closure/declarePairs";
import { declareHardware } from "../../internal/garment-closure/declareHardware";
import type { AutoMovieArchetypeGarment as G } from "./AutoMovieArchetypeGarment";

/** Fasten after sewing. Declare the cloth around the opening separately. */
export namespace AutoMovieArchetypeGarmentClosure {
  export interface IHardware {
    readonly site: Site;
    readonly body: Solid.IBody;
  }

  export interface IButton extends D.IClosure {
    /** Ledge on the side that carries the button. */
    readonly at: Site.ILedge["at"];
    /** ESTIMATE by default for dimensions, density and finish. */
    readonly body?: Solid.IBody;
  }

  export interface ITooth extends Omit<D.IClosure, "id"> {
    readonly at: Site.ILedge["at"];
  }

  export interface IZipper {
    readonly id: string;
    /** Slider at the open end. */
    readonly at: Site.ILedge["at"];
    /** Ordered from open to closed. @minItems 1 */
    readonly teeth: readonly ITooth[];
    /** ESTIMATE by default for dimensions, mass and finish. */
    readonly body?: Solid.IBody;
  }

  export interface ILacing {
    readonly id: string;
    /** Authored crossovers in closing order. @minItems 1 */
    readonly pairs: readonly Omit<D.IClosure, "id">[];
  }

  export function button(params: IButton): G.IPart {
    return declareButton(params);
  }

  export function zipper(params: IZipper): G.IPart {
    return declareZipper(params);
  }

  /** Point pairs constrain the opening. Declare visible cords as strips. */
  export function lacing(params: ILacing): G.IPart {
    return declarePairs(params);
  }

  /** Join the free ends at one knot. */
  export function tie(params: D.IClosure): G.IPart {
    return declarePairs({ id: params.id, pairs: [params] }, true);
  }

  export function hardware(params: IHardware): G.IPart {
    return declareHardware(params);
  }
}
