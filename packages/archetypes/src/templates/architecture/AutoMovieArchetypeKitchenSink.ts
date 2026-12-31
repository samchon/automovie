import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMovieModelValue, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { KITCHEN_SINK_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeKitchenSink/KITCHEN_SINK_CONSTANTS";
const { KITCHEN_SINK_BANDS, KITCHEN_SINK_COLORS, KITCHEN_SINK_REFERENCE, KITCHEN_SINK_UNITS } = KITCHEN_SINK_CONSTANTS;
import { declareKitchenSinkPart } from "../../internal/templates/AutoMovieArchetypeKitchenSink/declareKitchenSinkPart";
import type { AutoMovieArchetypeMixer } from "./AutoMovieArchetypeMixer";

/** Declares a kitchen sink worktop, bowl, cabinet and deck-mounted mixer tap. */
export namespace AutoMovieArchetypeKitchenSink {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Dimension = keyof typeof KITCHEN_SINK_UNITS;
  export type Colored = keyof typeof KITCHEN_SINK_COLORS;
  export type Affordance = "edge" | "bowl" | "mouth" | "handle";
  export const COLORS: Readonly<Record<Colored, string>> = KITCHEN_SINK_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = KITCHEN_SINK_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = KITCHEN_SINK_BANDS;
  export const REFERENCE = KITCHEN_SINK_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly stream?: boolean | (AutoMovieArchetypeMixer.IStream & { readonly color?: string });
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export type IInput = IPartParams;

  /** Declare a kitchen sink with cabinet, bowl and mixer tap as a composable part. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareKitchenSinkPart(params);
  }
}
