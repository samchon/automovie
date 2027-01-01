import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareHandgunPart } from "../../internal/templates/weapons/declareHandgunPart";

/** A pistol, revolver or flintlock handgun with frame-specific places and controls. */
export namespace AutoMovieArchetypeHandgun {
  export type Frame = "fullSize" | "compact" | "revolver" | "flintlock";
  export const FRAMES: readonly Frame[] = ["fullSize", "compact", "revolver", "flintlock"];
  export const NAMES: Readonly<Record<Frame, string>> = {
    fullSize: "full-size handgun", compact: "compact handgun", revolver: "revolver", flintlock: "flintlock pistol",
  };
  export const AMMUNITION: Readonly<Record<Frame, number>> = {
    fullSize: 0.237, compact: 0.185, revolver: 0.1479845107125, flintlock: 0.01945,
  };
  export const LOAD_MASSES = {
    fullSize: { fullSize: 0.237, compact: 0.185, revolver: 0.1479845107125, flintlock: 0.01945 },
  } as const;
  export const BUILD = {
    triggerTravel: 0.0125,
    magazineDrop: 0.111,
    slide: { rack: 0.04, behind: 0.02 },
    bore: 0.015,
    calibre: 0.009,
    release: 0.5,
    revolverBore: 0.0115,
    chambers: 0.012,
    chamber: 0.0136,
    cylinder: 0.04,
    windage: 0.0006,
    wall: 0.004,
    barrel: 0.0075,
  } as const;
  export type Affordance =
    | "chamber" | "chamber1" | "chamber2" | "chamber3" | "chamber4" | "chamber5" | "chamber6"
    | "cock" | "cylinder" | "ejection" | "frizzen" | "frontSight" | "gate" | "grip" | "hammer"
    | "magazine" | "magazineDrop" | "magazineRelease" | "mouth" | "pan" | "sight" | "slide"
    | "slideStop" | "spur" | "trigger" | "triggerFace";
  export type Dimension =
    | "length" | "height" | "width" | "sightRadius" | "triggerReach" | "triggerTravel"
    | "gripDepth" | "barrel" | "ball" | "load" | "mass";
  export type Colored = "steel" | "grip" | "stock" | "fittings" | "magazine" | "rounds" | "ball";
  export const COLORS: Readonly<Record<Colored, string>> = {
    steel: "#2c2f33", grip: "#2c2f33", stock: "#6b4a2f", fittings: "#55595f",
    magazine: "#3f4246", rounds: "#b08d57", ball: "#55595f",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", height: "m", width: "m", sightRadius: "m", triggerReach: "m",
    triggerTravel: "m", gripDepth: "m", barrel: "m", ball: "m", load: "kg", mass: "kg",
  };
  export const MODELS = {
    fullSize: { g17: { length: 0.202, height: 0.139, width: 0.0255, triggerReach: 0.07, mass: 0.708 } },
    compact: { g19: { length: 0.185, height: 0.128, width: 0.0255, triggerReach: 0.07, mass: 0.67 } },
    revolver: {},
    flintlock: {},
  } as const;
  export const SIGHTS = { fullSize: "polymer", compact: "polymer", revolver: "steel", flintlock: "steel" } as const;
  export type Sights = "polymer" | "steel" | "gns";
  export const BANDS = { fullSize: {}, compact: {}, revolver: {}, flintlock: {} } as const;
  export const CHOICES = { frame: FRAMES } as const;
  export const REFERENCE = { fullSize: { mass: 0.708 }, compact: { mass: 0.67 }, revolver: { mass: 1.15666 }, flintlock: { mass: 1.16 } } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly frame?: Frame;
    readonly loaded?: boolean;
    readonly model?: string;
    readonly length?: PartMeasure;
    readonly width?: PartMeasure;
    readonly height?: PartMeasure;
    readonly barrel?: PartMeasure;
    readonly ball?: PartMeasure;
    readonly triggerTravel?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly load?: PartMeasure;
    readonly build?: Readonly<{
      readonly bore?: number;
      readonly calibre?: number;
      readonly release?: number;
      readonly revolverBore?: number;
      readonly chambers?: number;
      readonly chamber?: number;
      readonly cylinder?: number;
      readonly windage?: number;
      readonly wall?: number;
      readonly barrel?: number;
      readonly slide?: { readonly rack?: number; readonly behind?: number };
      readonly trigger?: { readonly travel?: number };
      readonly hammerTravel?: { readonly full?: number };
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly [key: string]: unknown;
  }

  /** Declare a handgun with its frame parts, sites and controls. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHandgunPart({
      ...params,
      ...(params?.loaded ? { load: params.load ?? AMMUNITION[params.frame ?? "fullSize"] } : {}),
      build: { ...BUILD, ...params?.build },
    });
  }
}
