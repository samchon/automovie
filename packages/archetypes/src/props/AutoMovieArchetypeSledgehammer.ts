import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeSledgehammerData } from "../internal/hand-tool-geometry/AutoMovieArchetypeSledgehammerData";

/** Constructs the sledgehammer archetype from its recipe. */
export namespace AutoMovieArchetypeSledgehammer {
  /**
   * A sledgehammer or a pickaxe: a heavy head on a long handle, swung in two
   * hands. As the forest axe's, its head lies at the origin with the handle up
   * `+Y`; `face` is the striking face toward `+Z` (a pick's point), and `shaft`
   * the handle the two hands hold, the lead hand sliding along it.
   *
   * @param params Scene identity, the kind and dimensions within their bands.
   * @param seed Draws free dimensions within their bands.
   * @returns The tool with its contacts.
   */
  export function create(
    params: AutoMovieArchetypeSledgehammer.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSledgehammer.Affordance,
    AutoMovieArchetypeSledgehammer.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSledgehammer.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "sledgehammer",
        AutoMovieArchetypeSledgehammer.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeSledgehammer.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeSledgehammer.BANDS);
    const pick: boolean = params.kind === "pickaxe";
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeSledgehammer.Affordance,
      AutoMovieArchetypeSledgehammer.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id,
      name: pick ? "a pickaxe" : "a sledgehammer",
      material: "steel",
      draw,
    });
    const head: number = d.head;
    const reach: number = pick ? 0.28 : head / 2;
    builder.box(
      "head",
      pick
        ? AutoMovieEngineVector3.create(0.04, 0.05, 2 * reach)
        : AutoMovieEngineVector3.create(0.08, 0.08, head),
      AutoMovieEngineVector3.create(0, 0.04, 0),
      { color: "#5c6066", share: d.headMass / d.mass },
    );
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0.04, reach),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      width: pick ? 0.02 : 0.08,
    });
    builder.rod(
      "handle",
      0.018,
      AutoMovieEngineVector3.create(0, 0.08, 0),
      AutoMovieEngineVector3.create(0, d.length, 0),
      {
        color: "#b98d5b",
        share: 1 - d.headMass / d.mass,
      },
    );
    builder.affordance({
      id: "shaft",
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, (0.08 + d.length) / 2, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "two-hand",
      aperture: 0.036,
      length: d.length - 0.08,
    });
    return builder.build(d.mass);
  }

  /* The sledgehammer's kinds, dimensions and contacts. */
  /**
   * The kinds:
   *
   * - `sledgehammer`: a blunt sledgehammer with a flat face.
   * - `pickaxe`: a pickaxe whose point strikes.
   */
  export type Kind = "sledgehammer" | "pickaxe";

  /**
   * The affordance ids. The tool stands on its head with the handle up `+Y`:
   *
   * - `face`: the striking face at the head's `+Z` end, 4 cm up: a sledgehammer's
   *   flat face, 8 cm across, half the head's length (`head`) from the handle,
   *   or a pickaxe's point, 2 cm across, 0.28 m out. Its `+Y` points out along
   *   `+Z` and its `+X` up.
   * - `shaft`: the handle above the 8 cm head, a bar both hands hold in a
   *   two-hand grip round its 36 mm, the lead hand sliding along it. Its frame
   *   sits on the axis at the handle's middle, with `+X` up the handle and `+Y`
   *   toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "shaft";

  /** The overall length, the head's length, the head's mass and the whole mass. */
  export type Dimension = "length" | "head" | "headMass" | "mass";

  /** Scene identity, the kind and fixed dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene subject id. */
    id?: string;

    /** The kind; a sledgehammer when absent. */
    kind?: Kind;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    head: "m",
    headMass: "kg",
    mass: "kg",
  };

  /** Staged bands. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      0.8,
      0.95,
      AutoMovieArchetypeSledgehammerData.STAGED,
      true,
    ),
    head: AutoMovieArchetypeBand.metres(
      0.16,
      0.22,
      AutoMovieArchetypeSledgehammerData.STAGED,
      true,
    ),
    headMass: AutoMovieArchetypeBand.of(
      "kg",
      2.5,
      4.5,
      AutoMovieArchetypeSledgehammerData.STAGED,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3.5,
      5.5,
      AutoMovieArchetypeSledgehammerData.STAGED,
      true,
    ),
  };
}
