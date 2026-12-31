import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCannonPart } from "../../../internal/templates/weapons/declareCannonPart";

/** Field, naval, siege and swivel guns with their carriages and controls. */
export namespace AutoMovieArchetypeCannon {
  export type Kind = "fieldGun" | "navalGun" | "mortar" | "swivelGun";
  export const KINDS: readonly Kind[] = ["fieldGun", "navalGun", "mortar", "swivelGun"];
  export interface IKindModels {
    fieldGun: never;
    navalGun: never;
    mortar: "siege10" | "coehorn24";
    swivelGun: never;
  }
  export type Model = { [K in Kind]: IKindModels[K] }[Kind];
  export const MODELS = {
    mortar: {
      siege10: { bore: 0.254, length: 0.7112 },
      coehorn24: { bore: 0.147828, length: 0.414528 },
    },
  } as const;
  export type Affordance =
    | "axle" | "handspike" | "lanyard" | "leftSpin" | "leftWheel" | "limber" | "mouth"
    | "primer" | "rightSpin" | "rightWheel" | "screw" | "trail" | "vent" | "tiller"
    | "foreLeftSpin" | "foreRightSpin" | "hindLeftSpin" | "hindRightSpin";
  export type Dimension =
    | "length" | "trunnionHeight" | "wheelDiameter" | "track" | "recoil" | "ball" | "bore"
    | "frontWheelDiameter" | "bedLength" | "bedWidth" | "mass";
  export type Colored = "tube" | "wood" | "iron";
  export const COLORS = {
    fieldGun: { tube: "#8c6a3a", wood: "#6b5a3e", iron: "#3f4246" },
    navalGun: { tube: "#3f4246", wood: "#6b5a3e", iron: "#3f4246" },
    mortar: { tube: "#3f4246", wood: "#6b5a3e", iron: "#3f4246" },
    swivelGun: { tube: "#8c6a3a", wood: "#6b5a3e", iron: "#3f4246" },
  } as const satisfies Record<Kind, Readonly<Record<Colored, string>>>;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", trunnionHeight: "m", wheelDiameter: "m", track: "m", recoil: "m", ball: "m",
    bore: "m", frontWheelDiameter: "m", bedLength: "m", bedWidth: "m", mass: "kg",
  };
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IExpression<never> | import("@automovie/interface").IAutoMovieModelBand>>> = {};
  export const BUILDS = {} as const;
  export const MASSES = {} as const;
  export const CHOICES = { kind: KINDS } as const;
  export const REFERENCE = { fieldGun: { mass: 809.3 }, navalGun: { mass: 3540 }, mortar: { mass: 1670 }, swivelGun: { mass: 45 } } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly kind?: Kind;
    readonly model?: string;
    readonly served?: boolean;
    readonly length?: PartMeasure;
    readonly bore?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly build?: Readonly<Record<string, unknown>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly [key: string]: unknown;
  }

  /** Declare a cannon, mortar or swivel gun with its carriage, sites and controls. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCannonPart(params);
  }
}
