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
    const optNum = (key: string): number | undefined => {
      const value = params[key];
      return typeof value === "number" ? value : undefined;
    };
    const kg = optNum("kg") ?? optNum("mass");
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
      const overall = optNum("overall");
      const stem = optNum("stem");
      const base = optNum("base");
      const height = optNum("height");
      const shade = optNum("shade");
      const wall = optNum("wall");
      const plate = optNum("plate");
      const post = optNum("post");
      const spoke = optNum("spoke");
      const spokes = optNum("spokes");
      const shadeMass = optNum("shadeMass");
      return AutoMovieArchetypeStandingLamp.part({
        kind,
        ...(overall === undefined ? {} : { overall }),
        ...(stem === undefined ? {} : { stem }),
        ...(base === undefined ? {} : { base }),
        ...(height === undefined ? {} : { height }),
        ...(shade === undefined ? {} : { shade }),
        ...(wall === undefined ? {} : { wall }),
        ...(plate === undefined ? {} : { plate }),
        ...(post === undefined ? {} : { post }),
        ...(spoke === undefined ? {} : { spoke }),
        ...(spokes === undefined ? {} : { spokes }),
        ...(shadeMass === undefined ? {} : { shadeMass }),
        ...(params.size === "published" || params.size === "specimen" ? { size: params.size } : {}),
        ...(kg === undefined ? {} : { kg }),
        ...(colors === undefined ? {} : { colors }),
      });
    }
    const height = optNum("height");
    const shade = optNum("shade");
    const crown = optNum("crown");
    const wall = optNum("wall");
    const overall = optNum("overall");
    const base = optNum("base");
    const bail = optNum("bail");
    const fount = optNum("fount");
    const wire = optNum("wire");
    const tube = optNum("tube");
    const lift = optNum("lift");
    return AutoMovieArchetypeLantern.part({
      ...(height === undefined ? {} : { height }),
      ...(shade === undefined ? {} : { shade }),
      ...(crown === undefined ? {} : { crown }),
      ...(wall === undefined ? {} : { wall }),
      ...(overall === undefined ? {} : { overall }),
      ...(base === undefined ? {} : { base }),
      ...(bail === undefined ? {} : { bail }),
      ...(fount === undefined ? {} : { fount }),
      ...(wire === undefined ? {} : { wire }),
      ...(tube === undefined ? {} : { tube }),
      ...(lift === undefined ? {} : { lift }),
      ...(kg === undefined ? {} : { kg }),
      ...(colors === undefined ? {} : { colors }),
    });
  }
}
