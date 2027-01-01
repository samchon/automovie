import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCandle } from "./AutoMovieArchetypeCandle";
import { AutoMovieArchetypeFireTorch } from "./AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeLantern } from "./AutoMovieArchetypeLantern";
import { AutoMovieArchetypePendantLamp } from "./AutoMovieArchetypePendantLamp";
import { AutoMovieArchetypeStandingLamp } from "./AutoMovieArchetypeStandingLamp";

/** Declares practical-light props with local emitter sockets. */
export namespace AutoMovieArchetypeLight {
  /** The kinds of light. */
  export type Kind = "candle" | "fireTorch" | "pendant" | "tableLamp" | "floorLamp" | "lantern";
  /** The six practical-light choices. */
  export const KINDS: readonly Kind[] = ["candle", "fireTorch", "pendant", "tableLamp", "floorLamp", "lantern"];
  /** Size source labels. */
  export type Size = "published" | "specimen";
  /** Public affordances across kinds. */
  export type Affordance = "grip" | "hook" | "light" | "swing" | "bail" | "lift";
  /** Dimension names across kinds. */
  export type Dimension =
    | "length" | "diameter" | "headDiameter" | "headLength" | "height" | "shade" | "cord" | "wire" | "wall"
    | "mass" | "shadeMass" | "stem" | "base" | "overall" | "plate" | "post" | "spoke" | "spokes" | "wick"
    | "sway" | "bail" | "fount" | "crown" | "tube" | "lift" | "swayDrop" | "swayRise";
  /** Measurements in the enclosing draw, except for discrete counts and supplied kilograms. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "spokes" | "sway" | "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly size?: Size;
    readonly spokes?: number;
    readonly sway?: number;
    readonly kg?: number;
    readonly mass?: number;
    readonly color?: string;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Keep omitted measurements absent so the selected light applies its own sizing laws. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const { kind = "candle", color, colors, kg = params.mass } = params;
    const finish = (piece: string) => ({
      ...(kg === undefined ? {} : { kg }),
      ...(color === undefined && colors === undefined ? {} : {
        colors: { ...(color === undefined ? {} : { [piece]: color }), ...colors },
      }),
    });
    if (kind === "candle")
      return AutoMovieArchetypeCandle.part({ ...params, ...finish("wax") });
    if (kind === "fireTorch")
      return AutoMovieArchetypeFireTorch.part({ ...params, ...finish("shaft") });
    if (kind === "pendant")
      return AutoMovieArchetypePendantLamp.part({ ...params, ...finish("shade") });
    if (kind === "tableLamp" || kind === "floorLamp")
      return AutoMovieArchetypeStandingLamp.part({ ...params, kind, ...finish("shade") });
    return AutoMovieArchetypeLantern.part({ ...params, ...finish("tin") });
  }
}
