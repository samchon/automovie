import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareStandingLampPart } from "../../internal/templates/standinglamp/declareStandingLampPart";
import type { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";

/** Declares a freestanding table or floor lamp with a socket inside its shade. */
export namespace AutoMovieArchetypeStandingLamp {
  /** The named lamps. */
  export type Kind = "tableLamp" | "floorLamp";
  /** Lamp form name. */
  export interface IForm { readonly name: string }
  /** Forms of each kind. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = {
    tableLamp: { name: "table lamp" }, floorLamp: { name: "floor lamp" },
  };
  /** Dimensions resolved in the shared practical-light draw. */
  export type Dimension = AutoMovieArchetypeLight.Dimension;
  /** Stem grip and upward light. */
  export type Affordance = "grip" | "light";
  /** Shared standing-lamp geometry inputs. */
  export interface IBaseParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    overall?: number;
    stem?: number;
    base?: number;
    height?: number;
    shade?: number;
    wall?: number;
    plate?: number;
    post?: number;
    spoke?: number;
    spokes?: number;
    colors?: Readonly<Partial<Record<Colored, string>>>;
    shadeMass?: number;
  }
  /** Compatibility form-based parameters. */
  export interface IFormedParams extends IBaseParams {
    form: IForm;
    mass: number;
    kind?: never;
    size?: never;
  }
  /** Compatibility named parameters. */
  export type IKindParams =
    | (IBaseParams & { kind: "tableLamp"; mass: number; size?: AutoMovieArchetypeLight.Size })
    | (IBaseParams & { kind: "floorLamp"; mass?: number; size?: AutoMovieArchetypeLight.Size });
  /** Compatibility kind or form parameters. */
  export type IParams = IKindParams | IFormedParams;
  /** Coloured parts. */
  export type Colored = "metal" | "shade";
  /** Authored default colours. */
  export const COLORS: Readonly<Record<Colored, string>> = { metal: "#b8bbbe", shade: "#efece4" };
  /** The accepted standing kinds. */
  export const KINDS: readonly Kind[] = ["tableLamp", "floorLamp"];
  /** Names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;
  /** Reference mass table. */
  export const REFERENCE: Readonly<Record<Kind, Readonly<Record<string, number>>>> = {
    tableLamp: { mass: 0.81 }, floorLamp: {},
  };
  /** The sizes of a lamp as a part. */
  export type PartDimension = "overall" | "stem" | "base" | "height" | "shade" | "shadeMass" | "plate" | "post" | "wall";
  /** One lamp of each kind. */
  export const SIZES: Readonly<Record<Kind, Readonly<Record<PartDimension | "mass", number>>>> = {
    tableLamp: { overall: 0.41, stem: 0.3, base: 0.15, height: 0.15, shade: 0.19, shadeMass: 0.19, plate: 0.015, post: 0.012, wall: 0.001, mass: 0.81 },
    floorLamp: { overall: 1.53, stem: 1.3, base: 0.29, height: 0.31, shade: 0.42, shadeMass: 0.49, plate: 0.029, post: 0.0232, wall: 0.001, mass: 3.55 },
  };
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** Kind, sizes and mass of a standing lamp. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<PartDimension, "shadeMass"> | "spoke", PartMeasure>>> {
    readonly kind?: Kind;
    readonly form?: IForm;
    readonly size?: AutoMovieArchetypeLight.Size;
    readonly spokes?: number;
    readonly shadeMass?: PartMeasure;
    readonly mass?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }
  /** Declare a standing lamp on the origin. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStandingLampPart(params, SIZES, COLORS);
  }
}
