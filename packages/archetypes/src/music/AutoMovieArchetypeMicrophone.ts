import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeMicrophoneData } from "../internal/instrument-construction/AutoMovieArchetypeMicrophoneData";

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
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeMicrophone.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeMicrophone.Dimension>(
        "microphone",
        AutoMovieArchetypeMicrophone.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypeMicrophone.Kind = params.kind;
    const d: Partial<Record<AutoMovieArchetypeMicrophone.Dimension, number>> =
      draw.dimensions(
        AutoMovieArchetypeMicrophone.BANDS[kind],
        AutoMovieArchetypeMicrophone.BANDS,
      );
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeMicrophone.Affordance,
      AutoMovieArchetypeMicrophone.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "metal",
      id: params.id,
      name: kind === "handheld" ? "microphone" : "microphone stand",
      draw,
    });
    if (kind === "handheld") {
      const length: number = d.length!;
      const head: number = d.head!;
      const tail: number = d.tail!;
      const axis: number = head / 2;
      const neck: number = length - head;
      builder.rod(
        "handle",
        tail / 2,
        AutoMovieEngineVector3.create(0, axis, 0),
        AutoMovieEngineVector3.create(neck, axis, 0),
        {
          color: "#3a3d42",
        },
      );
      builder.ball(
        "grille",
        head / 2,
        AutoMovieEngineVector3.create(neck + head / 2, axis, 0),
        {
          color: "#b9bcc0",
        },
      );
      builder.affordance({
        id: "grip",
        kind: "handle",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(neck / 2, axis, 0),
          AutoMovieEngineVector3.create(0, 1, 0),
          AutoMovieEngineVector3.create(1, 0, 0),
        ),
        extent: null,
        grip: "power",
        aperture: tail,
        length: neck,
      });
      builder.affordance({
        id: "head",
        kind: "socket",
        direction: "along",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(length, axis, 0),
          AutoMovieEngineVector3.create(1, 0, 0),
          AutoMovieEngineVector3.create(0, 0, 1),
        ),
        extent: null,
      });
      return builder.build(d.mass!);
    }

    // The tripod: three legs from the hub to feet on the cited spread's circle, one back along -Z, away from the boom.
    const low: number = d.minHeight!;
    const legR: number = AutoMovieArchetypeMicrophone.ESTIMATES.leg / 2;
    for (let k: number = 0; k < 3; k++) {
      const angle: number = Math.PI / 2 + (2 * Math.PI * k) / 3;
      builder.rod(
        `leg-${k + 1}`,
        legR,
        AutoMovieEngineVector3.create(
          0,
          AutoMovieArchetypeMicrophone.ESTIMATES.hub,
          0,
        ),
        AutoMovieEngineVector3.create(
          (Math.cos(angle) * d.spread!) / 2,
          legR,
          (-Math.sin(angle) * d.spread!) / 2,
        ),
        { color: "#2b2b2e", round: true },
      );
    }
    const sleeve: number = low - AutoMovieArchetypeMicrophone.ESTIMATES.overlap;
    builder.rod(
      "lower-tube",
      AutoMovieArchetypeMicrophone.ESTIMATES.lower / 2,
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeMicrophone.ESTIMATES.hub,
        0,
      ),
      AutoMovieEngineVector3.create(0, sleeve, 0),
      {
        color: "#2b2b2e",
      },
    );
    builder.rod(
      "upper-tube",
      AutoMovieArchetypeMicrophone.ESTIMATES.upper / 2,
      AutoMovieEngineVector3.create(
        0,
        sleeve - AutoMovieArchetypeMicrophone.ESTIMATES.overlap,
        0,
      ),
      AutoMovieEngineVector3.create(0, low, 0),
      {
        color: "#55595f",
      },
    );
    builder.rod(
      "boom",
      AutoMovieArchetypeMicrophone.ESTIMATES.upper / 2,
      AutoMovieEngineVector3.create(0, low, 0),
      AutoMovieEngineVector3.create(0, low, d.boom!),
      {
        color: "#55595f",
      },
    );
    builder.box(
      "clip",
      AutoMovieEngineVector3.create(
        0.03,
        AutoMovieArchetypeMicrophone.ESTIMATES.clip,
        0.03,
      ),
      AutoMovieEngineVector3.create(
        0,
        low + AutoMovieArchetypeMicrophone.ESTIMATES.clip / 2,
        d.boom!,
      ),
      {
        color: "#2b2b2e",
      },
    );
    builder.affordance({
      id: "height",
      kind: "slider",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, low, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      travel: d.maxHeight! - low,
      parts: ["upper-tube", "boom", "clip"],
    });
    builder.affordance({
      id: "clip",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, low, d.boom!),
      ),
      extent: null,
      rides: "height",
    });
    return builder.build(d.mass!);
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
