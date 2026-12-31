import type { IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMovieModelLimit, IAutoMovieModelValue, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareBallPart } from "../../../internal/templates/sport-equipment/declareBallPart";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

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
  const s = (reason: string) => ({ type: "estimate" as const, reason });
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = {
    football: { circumference: AutoMovieArchetypeDraw.band("m", 0.68, 0.7, s("football circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.41, 0.45, s("football mass")) },
    futsal: { circumference: AutoMovieArchetypeDraw.band("m", 0.62, 0.64, s("futsal circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.4, 0.44, s("futsal mass")) },
    basketball: { circumference: AutoMovieArchetypeDraw.band("m", 0.75, 0.77, s("basketball circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.58, 0.62, s("basketball mass")) },
    volleyball: { circumference: AutoMovieArchetypeDraw.band("m", 0.65, 0.67, s("volleyball circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.26, 0.28, s("volleyball mass")) },
    handball: { circumference: AutoMovieArchetypeDraw.band("m", 0.58, 0.6, s("handball circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.425, 0.475, s("handball mass")) },
    tennis: { diameter: AutoMovieArchetypeDraw.band("m", 0.0654, 0.0686, s("tennis diameter")), mass: AutoMovieArchetypeDraw.band("kg", 0.056, 0.0594, s("tennis mass")) },
    tableTennis: { diameter: AutoMovieArchetypeDraw.value("m", 0.04, s("table tennis diameter")), mass: AutoMovieArchetypeDraw.band("kg", 0.00267, 0.00277, s("table tennis mass")) },
    padel: { diameter: AutoMovieArchetypeDraw.band("m", 0.0635, 0.0677, s("padel diameter")), mass: AutoMovieArchetypeDraw.band("kg", 0.056, 0.0594, s("padel mass")) },
    squash: { diameter: AutoMovieArchetypeDraw.band("m", 0.0395, 0.0405, s("squash diameter")), mass: AutoMovieArchetypeDraw.band("kg", 0.023, 0.025, s("squash mass")) },
    baseball: { circumference: AutoMovieArchetypeDraw.band("m", 9 * AutoMovieArchetypeUnits.INCH, 9.25 * AutoMovieArchetypeUnits.INCH, s("baseball circumference")), mass: AutoMovieArchetypeDraw.band("kg", 5 * AutoMovieArchetypeUnits.OUNCE, 5.25 * AutoMovieArchetypeUnits.OUNCE, s("baseball mass")) },
    softball: { circumference: AutoMovieArchetypeDraw.band("m", 0.302, 0.308, s("softball circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.178, 0.1984, s("softball mass")) },
    golf: {},
    cricket: { circumference: AutoMovieArchetypeDraw.band("m", 0.224, 0.229, s("cricket circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.1559, 0.163, s("cricket mass")) },
    bowling: { diameter: AutoMovieArchetypeDraw.band("m", 8.5 * AutoMovieArchetypeUnits.INCH, 8.595 * AutoMovieArchetypeUnits.INCH, s("bowling diameter")) },
    pool: { diameter: AutoMovieArchetypeDraw.band("m", 2.25 * AutoMovieArchetypeUnits.INCH, 2.255 * AutoMovieArchetypeUnits.INCH, s("pool diameter")), mass: AutoMovieArchetypeDraw.band("kg", 5.5 * AutoMovieArchetypeUnits.OUNCE, 6 * AutoMovieArchetypeUnits.OUNCE, s("pool mass")) },
    rugby: { circumference: AutoMovieArchetypeDraw.band("m", 0.58, 0.62, s("rugby circumference")), length: AutoMovieArchetypeDraw.band("m", 0.28, 0.3, s("rugby length")), mass: AutoMovieArchetypeDraw.band("kg", 0.41, 0.46, s("rugby mass")) },
    americanFootball: { circumference: AutoMovieArchetypeDraw.band("m", 21 * AutoMovieArchetypeUnits.INCH, 21.25 * AutoMovieArchetypeUnits.INCH, s("football circumference")), length: AutoMovieArchetypeDraw.band("m", 11 * AutoMovieArchetypeUnits.INCH, 11.25 * AutoMovieArchetypeUnits.INCH, s("football length")), mass: AutoMovieArchetypeDraw.band("kg", 14 * AutoMovieArchetypeUnits.OUNCE, 15 * AutoMovieArchetypeUnits.OUNCE, s("football mass")) },
    fieldHockey: { circumference: AutoMovieArchetypeDraw.band("m", 0.224, 0.235, s("field hockey circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.156, 0.163, s("field hockey mass")) },
    lacrosse: { circumference: AutoMovieArchetypeDraw.band("m", 0.197, 0.203, s("lacrosse circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.14175, 0.14883, s("lacrosse mass")) },
    puck: { diameter: AutoMovieArchetypeDraw.value("m", 0.076, s("puck diameter")), length: AutoMovieArchetypeDraw.value("m", 0.025, s("puck thickness")), mass: AutoMovieArchetypeDraw.band("kg", 0.156, 0.17, s("puck mass")) },
  };
  export const RULES: Readonly<Partial<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>>>> = {};
  export const REFERENCE: Readonly<Partial<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>>> = {
    golf: { diameter: 0.04267, mass: 0.04593 },
    bowling: { mass: 16 * AutoMovieArchetypeUnits.POUND },
  };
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
  export function part(params: IPartParams = { kind: "football" }): IAutoMoviePartAssembly {
    return declareBallPart(params);
  }
  export const CHOICES = {
    kind: ["football", "futsal", "basketball", "volleyball", "handball", "tennis", "tableTennis", "padel", "squash", "baseball", "softball", "golf", "cricket", "bowling", "pool", "rugby", "americanFootball", "fieldHockey", "lacrosse", "puck"] as const,
  } as const;
}


