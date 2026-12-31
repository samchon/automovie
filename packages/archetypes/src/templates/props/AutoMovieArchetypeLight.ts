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
  /** Producer interface retained for compatibility. */
  export interface IProducers { readonly [key: string]: (...args: never[]) => IAutoMovieModelDeclaration }
  /** Model declaration union retained for compatibility. */
  export type IDeclaration = IAutoMovieModelDeclaration;
  /** Compatibility create-style parameters. */
  export interface IParams {
    kind?: Kind;
    location?: unknown;
    id?: string;
    colors?: Readonly<Record<string, string>>;
    [key: string]: unknown;
  }
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** Authored parameters accepted by the part. */
  export interface IPartParams {
    readonly [key: string]: unknown;
    readonly kind?: Kind;
    readonly kg?: number;
    readonly color?: string;
    readonly colors?: Readonly<Record<string, string>>;
  }
  /** Compatibility reference data. */
  export const REFERENCE: Readonly<Record<string, unknown>> = {};
  /** Compatibility default colours. */
  export const COLORS: Readonly<Record<string, unknown>> = {};
  /** Declare the selected practical light on the origin. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const kind = params.kind ?? "candle";
    const num = (key: string, fallback: number): number => {
      const value = params[key];
      return typeof value === "number" ? value : fallback;
    };
    const kg = typeof params.kg === "number" ? params.kg : undefined;
    const colors = params.colors;
    if (kind === "candle") {
      return AutoMovieArchetypeCandle.part({
        length: num("length", AutoMovieArchetypeCandle.REFERENCE.length),
        diameter: num("diameter", AutoMovieArchetypeCandle.REFERENCE.diameter),
        wick: num("wick", 0.006),
        wire: num("wire", 0.002),
        ...(kg === undefined ? {} : { kg }),
        ...(colors === undefined ? {} : { colors }),
      });
    }
    if (kind === "fireTorch") {
      return AutoMovieArchetypeFireTorch.part({
        length: num("length", AutoMovieArchetypeFireTorch.REFERENCE.length),
        diameter: num("diameter", AutoMovieArchetypeFireTorch.REFERENCE.diameter),
        headDiameter: num("headDiameter", AutoMovieArchetypeFireTorch.REFERENCE.headDiameter),
        headLength: num("headLength", AutoMovieArchetypeFireTorch.REFERENCE.headDiameter),
        ...(kg === undefined ? {} : { kg }),
        ...(colors === undefined ? {} : { colors }),
      });
    }
    if (kind === "pendant") {
      return AutoMovieArchetypePendantLamp.part({
        height: num("height", AutoMovieArchetypePendantLamp.SIZES.height),
        shade: num("shade", AutoMovieArchetypePendantLamp.SIZES.shade),
        cord: num("cord", AutoMovieArchetypePendantLamp.SIZES.cord),
        wire: num("wire", AutoMovieArchetypePendantLamp.SIZES.wire),
        wall: num("wall", AutoMovieArchetypePendantLamp.SIZES.wall),
        ...(kg === undefined ? {} : { kg }),
        ...(colors === undefined ? {} : { colors }),
      });
    }
    if (kind === "tableLamp" || kind === "floorLamp") {
      return AutoMovieArchetypeStandingLamp.part({
        kind,
        overall: num("overall", AutoMovieArchetypeStandingLamp.SIZES[kind].overall),
        stem: num("stem", AutoMovieArchetypeStandingLamp.SIZES[kind].stem),
        base: num("base", AutoMovieArchetypeStandingLamp.SIZES[kind].base),
        height: num("height", AutoMovieArchetypeStandingLamp.SIZES[kind].height),
        shade: num("shade", AutoMovieArchetypeStandingLamp.SIZES[kind].shade),
        wall: num("wall", AutoMovieArchetypeStandingLamp.SIZES[kind].wall),
        plate: num("plate", AutoMovieArchetypeStandingLamp.SIZES[kind].plate),
        post: num("post", AutoMovieArchetypeStandingLamp.SIZES[kind].post),
        ...(kg === undefined ? {} : { kg }),
        ...(colors === undefined ? {} : { colors }),
      });
    }
    return AutoMovieArchetypeLantern.part({
      height: num("height", 0.2),
      shade: num("shade", 0.15),
      crown: num("crown", 0.1),
      wall: num("wall", 0.002),
      overall: num("overall", 0.3),
      base: num("base", 0.15),
      bail: num("bail", 0.42),
      fount: num("fount", 0.1),
      wire: num("wire", 0.003),
      tube: num("tube", 0.006),
      lift: num("lift", 0.12),
      ...(kg === undefined ? {} : { kg }),
      ...(colors === undefined ? {} : { colors }),
    });
  }
}
