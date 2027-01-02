import { POOL_EDGE_BANDS } from "../../../internal/templates/sport-field/POOL_EDGE_BANDS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declarePoolEdgePart } from "../../../internal/templates/sport-field/declarePoolEdgePart";

/** A swimming pool end wall with deck, rest ledge and optional starting platform. */
export namespace AutoMovieArchetypePoolEdge {
  export type Affordance = "top" | "deckFace" | "wall" | "edge" | "water" | "restEdge" | "platform" | "face" | "backstrokeGrip";
  export type Dimension =
    | "width" | "freeboard" | "poolDepth" | "ledgeDepth" | "ledgeWidth" | "platformHeight"
    | "platformSize" | "gripHeight" | "slab" | "slope" | "steepness" | "fall" | "deck"
    | "ledge" | "grip" | "handRoom" | "mass";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", freeboard: "m", poolDepth: "m", ledgeDepth: "m", ledgeWidth: "m",
    platformHeight: "m", platformSize: "m", gripHeight: "m", slab: "m", slope: "degrees",
    steepness: "degrees", fall: "m", deck: "m", ledge: "m", grip: "m", handRoom: "m", mass: "kg",
  };
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = POOL_EDGE_BANDS;
  export const REFERENCE = { deck: 1, ledge: 0.1, mass: 3050 } as const;

  export interface IPartParams {
    readonly width?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly freeboard?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly poolDepth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly ledgeDepth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly ledgeWidth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly deck?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly ledge?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly platform?: boolean;
    readonly platformHeight?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly platformSize?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly slab?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly slope?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly gripHeight?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly grip?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly handRoom?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly colors?: Readonly<Partial<Record<"wall" | "pedestal" | "platform" | "grip", string>>>;
  }

  /** Declare a pool edge with optional starting platform as one part. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePoolEdgePart(params);
  }
}
