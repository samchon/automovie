import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declarePoolEdgePart } from "../../../internal/templates/sport-field/declarePoolEdgePart";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const POOL_EDGE_FR_SOURCE = {
  type: "web",
  title: "FINA Facilities Rules 2017-2021",
  address: "https://artisticswimming.ca/wp-content/uploads/2021/10/fina_facilities_2017-2021.pdf",
} as const;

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
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
    width: AutoMovieArchetypeDraw.value("m", 2.5, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.5: lanes at least 2.5 m wide; the model takes the least" }),
    freeboard: AutoMovieArchetypeDraw.value("m", 0.3, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.4.3 and FR 2.15: the end wall to 0.3 m above the water for the touch panels" }),
    poolDepth: AutoMovieArchetypeDraw.value("m", 1.35, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.3: at least 1.35 m where starting platforms stand; the model takes the least" }),
    ledgeDepth: AutoMovieArchetypeDraw.value("m", 1.2, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.4.2: rest ledges not less than 1.2 m below the water; the model takes the least" }),
    ledgeWidth: AutoMovieArchetypeDraw.band("m", 0.1, 0.15, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.4.2: rest ledges 0.1 to 0.15 m wide" }),
    platformHeight: AutoMovieArchetypeDraw.band("m", 0.5, 0.75, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.7: the platform 0.5 to 0.75 m above the water" }),
    platformSize: AutoMovieArchetypeDraw.value("m", 0.5, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.7: the top at least 0.5 x 0.5 m; the model takes the least" }),
    slope: AutoMovieArchetypeDraw.band("degrees", 0, 10, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.7: the slope not more than 10 degrees" }),
  };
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
