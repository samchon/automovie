import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeInfantData } from "../internal/handheld-accessories/AutoMovieArchetypeInfantData";

/** Constructs the infant archetype from its recipe. */
export namespace AutoMovieArchetypeInfant {
  /**
   * A swaddled infant: a coarse bundle with a head, carried as a prop. Its
   * origin is the seat, the bottom of the bundle, with `+Y` along the body
   * toward the head and `+Z` out of the face. `seat` is where a hand takes the
   * bundle from below; `nape` and `back` are the support sites behind the neck
   * and the back, facing `-Z`; `mouth` is the teat's place, facing `+Z`; `head`
   * the head's centre.
   *
   * @param params Scene identity and dimensions within their bands.
   * @param seed Draws free dimensions within their bands.
   * @returns The bundle with its sites.
   */
  export function create(
    params: AutoMovieArchetypeInfant.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeInfant.Affordance,
    AutoMovieArchetypeInfant.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeInfant.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "infant",
        AutoMovieArchetypeInfant.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeInfant.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeInfant.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeInfant.Affordance,
      AutoMovieArchetypeInfant.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id,
      name: "a swaddled infant",
      material: "fabric",
      draw,
    });
    const r: number = d.head / 2;
    const body: number = d.length - d.head;
    const half: number = 0.06;
    builder.box(
      "bundle",
      AutoMovieEngineVector3.create(0.14, body, 2 * half),
      AutoMovieEngineVector3.create(0, body / 2, 0),
      {
        color: "#e9e1d3",
        share: 0.75,
      },
    );
    builder.ball("head", r, AutoMovieEngineVector3.create(0, body + r, 0), {
      color: "#e7c1a3",
      share: 0.25,
    });
    builder.affordance({
      id: "seat",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, 0),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "power",
      aperture: 2 * half,
      length: 0.14,
    });
    builder.affordance({
      id: "nape",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, body, -half),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      width: 0.08,
    });
    builder.affordance({
      id: "back",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, body * 0.55, -half),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      width: 0.12,
    });
    builder.affordance({
      id: "mouth",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, body + r * 0.8, r * 0.9),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "head",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, body + r, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass);
  }

  /* The infant's dimensions and sites. */
  /**
   * The affordance ids. The bundle's origin is its bottom, with `+Y` along the
   * body toward the head and `+Z` out of the face:
   *
   * - `seat`: the bundle's bottom at the origin, a 0.14 m handle a hand takes
   *   from below in a power grip round the bundle's 0.12 m depth, its `+Y` down
   *   and its `+X` along `X`.
   * - `nape`: the support behind the neck, at the top of the body on its `-Z`
   *   side, an 8 cm surface whose `+Y` points out along `-Z`, where a hand
   *   cradles the neck.
   * - `back`: the support behind the back, 55% of the way up the body on its `-Z`
   *   side, a 12 cm surface whose `+Y` points out along `-Z`.
   * - `mouth`: the mouth on the face, a socket whose `+Y` points out along `+Z`,
   *   where a bottle's teat goes.
   * - `head`: the head's centre, an unrotated socket.
   */
  export type Affordance = "seat" | "nape" | "back" | "mouth" | "head";

  /** The crown-to-seat length, the head's diameter and the mass. */
  export type Dimension = "length" | "head" | "mass";

  /** Scene identity and fixed dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene subject id. */
    id?: string;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    head: "m",
    mass: "kg",
  };

  /** Staged bands. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      0.42,
      0.5,
      AutoMovieArchetypeInfantData.STAGED,
      true,
    ),
    head: AutoMovieArchetypeBand.metres(
      0.11,
      0.13,
      AutoMovieArchetypeInfantData.STAGED,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3,
      5,
      AutoMovieArchetypeInfantData.STAGED,
      true,
    ),
  };
}
