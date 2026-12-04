import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeMicrophoneData } from "../internal/instrument-construction/AutoMovieArchetypeMicrophoneData";

import { createMicrophoneArchetype } from "../internal/instrument-construction/createMicrophoneArchetype";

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
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The microphone or stand.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band,
   *   or one only the other kind has.
   */
  export function create(
    params: AutoMovieArchetypeMicrophone.IParams,
    seed?: number,
  ): AutoMovieArchetype<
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
   * The sizes no source read gives, metres, each an estimate: `lower`, `upper`,
   * `leg`, the stand's tubes' diameters; `hub`, the legs' hub height;
   * `overlap`, how far the upper tube runs inside the lower at its lowest;
   * `clip`, the clip's height.
   */
  export const ESTIMATES: Readonly<IEstimates> = {
    lower: 0.025,
    upper: 0.019,
    leg: 0.016,
    hub: 0.25,
    overlap: 0.1,
    clip: 0.04,
  };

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
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    head: "m",
    tail: "m",
    minHeight: "m",
    maxHeight: "m",
    boom: "m",
    spread: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which one. */
    kind: Kind;

    /** The model's id, unique in a scene; `microphone` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    handheld: {
      length: AutoMovieArchetypeBand.metres(
        0.1805,
        0.1805,
        AutoMovieArchetypeMicrophoneData.HANDHELD,
      ),
      head: AutoMovieArchetypeBand.metres(
        0.0492,
        0.0492,
        AutoMovieArchetypeMicrophoneData.HANDHELD,
      ),
      tail: AutoMovieArchetypeBand.metres(
        0.02508,
        0.02508,
        AutoMovieArchetypeMicrophoneData.HANDHELD,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.33,
        0.33,
        AutoMovieArchetypeMicrophoneData.HANDHELD,
      ),
    },
    boomStand: {
      minHeight: AutoMovieArchetypeBand.metres(
        0.914,
        0.919,
        AutoMovieArchetypeMicrophoneData.AURAY,
      ),
      maxHeight: AutoMovieArchetypeBand.metres(
        1.6,
        1.6,
        AutoMovieArchetypeMicrophoneData.AURAY,
      ),
      boom: AutoMovieArchetypeBand.metres(
        31 * AutoMovieArchetypeUnits.INCH,
        0.8,
        AutoMovieArchetypeMicrophoneData.AURAY,
      ),
      spread: AutoMovieArchetypeBand.metres(
        0.65,
        0.65,
        AutoMovieArchetypeMicrophoneData.AURAY,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        2,
        2,
        AutoMovieArchetypeMicrophoneData.AURAY,
      ),
    },
  };

  /** The stand's estimated construction sizes, the shape of `ESTIMATES`. */
  export interface IEstimates {
    /** The stand's lower tube diameter, metres. */
    lower: number;

    /** The stand's upper tube diameter, metres. */
    upper: number;

    /** The stand's leg tube diameter, metres. */
    leg: number;

    /** The legs' hub height, metres. */
    hub: number;

    /** How far the upper tube runs inside the lower at its lowest, metres. */
    overlap: number;

    /** The clip's height, metres. */
    clip: number;
  }
}
