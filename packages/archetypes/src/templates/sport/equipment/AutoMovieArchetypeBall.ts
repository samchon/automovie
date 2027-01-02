import { BALL_BANDS } from "../../../internal/templates/sport-equipment/BALL_BANDS";
import { BALL_REFERENCE } from "../../../internal/templates/sport-equipment/BALL_REFERENCE";
import type { IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMovieModelLimit, IAutoMovieModelValue, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareBallPart } from "../../../internal/templates/sport-equipment/declareBallPart";

/** Balls of the ball sports, from a football to a golf ball, and the ice hockey puck. */
export namespace AutoMovieArchetypeBall {
  export type Kind = "football" | "futsal" | "basketball" | "volleyball" | "handball" | "tennis" | "tableTennis" | "padel" | "squash" | "baseball" | "softball" | "golf" | "cricket" | "bowling" | "pool" | "rugby" | "americanFootball" | "fieldHockey" | "lacrosse" | "puck";
  export interface IForm {
    readonly shape: "sphere" | "oval" | "disc";
    readonly hollow?: boolean;
    readonly wall?: number;
    readonly hard?: boolean;
    readonly material?: string;
    readonly rests?: string;
    readonly restitution?: number;
    readonly color?: string;
  }
  export const FORMS: Readonly<Record<Kind, IForm>> = {
    football: { shape: "sphere", hollow: true, color: "#f2f2f2" },
    futsal: { shape: "sphere", hollow: true, color: "#f0e7ce" },
    basketball: { shape: "sphere", hollow: true, color: "#d2691e", rests: "rubber" },
    volleyball: { shape: "sphere", hollow: true, color: "#f5e6a8" },
    handball: { shape: "sphere", hollow: true, color: "#3a7bd5" },
    tennis: { shape: "sphere", hollow: true, color: "#d4e157", rests: "felt" },
    tableTennis: { shape: "sphere", hard: true, hollow: true, color: "#fafafa" },
    padel: { shape: "sphere", hollow: true, color: "#d4e157", rests: "felt" },
    squash: { shape: "sphere", hollow: true, wall: 0.006, color: "#202020" },
    baseball: { shape: "sphere", color: "#f5f5f0" },
    softball: { shape: "sphere", color: "#f0e68c" },
    golf: { shape: "sphere", hard: true, color: "#fafafa" },
    cricket: { shape: "sphere", color: "#9b1c1c", restitution: 0.609 },
    bowling: { shape: "sphere", hard: true, color: "#1f3a93" },
    pool: { shape: "sphere", hard: true, color: "#faf5e8" },
    rugby: { shape: "oval", hollow: true, wall: 0.004, color: "#f2efe6" },
    americanFootball: { shape: "oval", hollow: true, wall: 0.004, color: "#7a3e1d" },
    fieldHockey: { shape: "sphere", hard: true, color: "#f5f5ec", restitution: 0.653 },
    lacrosse: { shape: "sphere", color: "#fafafa" },
    puck: { shape: "disc", material: "rubber", color: "#111111" },
  };
  export type Affordance = "grip" | "top" | "edge";
  export type Dimension = "diameter" | "circumference" | "length" | "mass" | "wall" | "rebound";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = {
    diameter: "m", circumference: "m", length: "m", wall: "m", rebound: "m", mass: "kg",
  };
  export interface IParams {
    readonly kind?: Kind;
    readonly form?: IForm;
    readonly diameter?: number;
    readonly circumference?: number;
    readonly length?: number;
    readonly mass?: number;
    readonly wall?: number;
    readonly rebound?: number;
    readonly restitution?: number;
    readonly rolling?: number;
    readonly sizes?: "published" | "specimen";
    readonly color?: string;
    readonly id?: string;
    readonly location?: IAutoMovieCompilerLocation;
    readonly detail?: "low" | "high";
  }

  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = BALL_BANDS;
  export const RULES: Readonly<Partial<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>>>> = {};
  export const REFERENCE: Readonly<Partial<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>>> = BALL_REFERENCE;
  export interface IPartSizes {
    readonly sizes?: "published" | "specimen";
    readonly form?: IForm;
    readonly diameter?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly circumference?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly length?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly rebound?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly material?: string;
    readonly color?: string;
    readonly wall?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly restitution?: number;
    readonly rolling?: number;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }
  export interface IKindPartParams extends IPartSizes { readonly kind: Kind }
  export interface ISpecimenPartParams extends IPartSizes {
    readonly kind?: undefined;
    readonly shape?: IForm["shape"];
    readonly hollow?: boolean;
    readonly diameter: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg: IAutoMovieModelDeclaration.IExpression<string>;
  }
  export type IPartParams = IKindPartParams | ISpecimenPartParams;
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBallPart(params);
  }
  export const CHOICES = {
    kind: ["football", "futsal", "basketball", "volleyball", "handball", "tennis", "tableTennis", "padel", "squash", "baseball", "softball", "golf", "cricket", "bowling", "pool", "rugby", "americanFootball", "fieldHockey", "lacrosse", "puck"] as const,
  } as const;
}
