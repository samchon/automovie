import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { MICROPHONE_BANDS } from "../../internal/instrument-construction/MICROPHONE_BANDS";
import { MICROPHONE_UNITS } from "../../internal/instrument-construction/MICROPHONE_UNITS";
import { createMicrophoneArchetype } from "../../internal/instrument-construction/createMicrophoneArchetype";

/** Constructs the microphone archetype from its recipe. */
export namespace AutoMovieArchetypeMicrophone {
  /**
   * A microphone: a handheld vocal microphone, or a tripod boom stand that
   * holds one.
   *
   * A handheld microphone lies along `+X`, its tail at the origin and its
   * grille's tip toward `+X`: `grip` is its handle, held round, and `head` the
   * grille's tip, the working point whose `+Y` runs along the microphone toward
   * the mouth it is sung into.
   *
   * A boom stand stands on its tripod at the origin, its boom reaching out
   * along `+Z` toward whoever sings at it: `height` is the upright's top, a
   * slider whose travel raises the upper tube, the boom and the clip from the
   * stand's lowest height to its highest; no source read says where the stand
   * is gripped, so it declares no grip; `clip` the socket at the boom's tip
   * where a microphone's adapter seats, riding `height`.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The compiler seed for unresolved measured dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeMicrophone.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMicrophone.Affordance,
    AutoMovieArchetypeMicrophone.Dimension
  > {
    return createMicrophoneArchetype(params, seed);
  }

  /**
   * The kinds:
   *
   * - `handheld`: a handheld microphone.
   * - `boomStand`: a tripod boom stand whose boom clip a microphone seats in.
   */
  export type Kind = "handheld" | "boomStand";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["handheld", "boomStand"];

  /**
   * The affordance ids:
   *
   * - Handheld: `grip` (handle), `head` (socket, the working point along the
   *   microphone);
   * - BoomStand: `height` (slider), `clip` (socket riding `height`).
   */
  export type Affordance = "grip" | "head" | "height" | "clip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`, `head`, `tail`: a handheld microphone's length, grille diameter
   *   and handle diameter.
   * - `minHeight`, `maxHeight`: a stand's upright at its lowest and highest;
   *   `boom`: its boom; `spread`: its legs' spread.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "head"
    | "tail"
    | "minHeight"
    | "maxHeight"
    | "boom"
    | "spread"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MICROPHONE_UNITS;

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export type IParams = Partial<Record<Dimension, number>> & {
    location: IAutoMovieCompilerLocation;
    id?: string;
  } & ({ kind: "handheld" } | IStand);

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = MICROPHONE_BANDS;

  /** Authored tripod, telescoping tube and clip sizes in metres. */
  export interface IStand {
    kind: "boomStand";
    lower: number;
    upper: number;
    leg: number;
    hub: number;
    /** Tube engagement at maximum height and exposed length at minimum height. */
    overlap: number;
    clip: number;
    clipWidth: number;
  }
}
