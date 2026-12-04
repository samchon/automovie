import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeDiveMaskData } from "../internal/wearable-geometry/AutoMovieArchetypeDiveMaskData";

/** Constructs the dive mask archetype from its recipe. */
export namespace AutoMovieArchetypeDiveMask {
  /**
   * A diving mask over the eyes and nose. Its origin is the lens' centre, `+Z`
   * out of the face and `+Y` up. `wear` is the skirt's inside, `+Y` toward the
   * face, which seats on the face over the eyes and nose; `nose` is the nose
   * pocket a hand pinches to equalize.
   *
   * @param params Scene identity and dimensions within their bands.
   * @param seed Draws free dimensions within their bands.
   * @returns The item with its contacts.
   */
  export function create(
    params: AutoMovieArchetypeDiveMask.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeDiveMask.Affordance,
    AutoMovieArchetypeDiveMask.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeDiveMask.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "diveMask",
        AutoMovieArchetypeDiveMask.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeDiveMask.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeDiveMask.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeDiveMask.Affordance,
      AutoMovieArchetypeDiveMask.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id,
      name: "a diving mask",
      material: "rubber",
      draw,
    });
    builder.box(
      "lens",
      AutoMovieEngineVector3.create(d.width, d.height, 0.03),
      AutoMovieEngineVector3.create(0, 0, 0),
      {
        color: "#9fd3e8",
      },
    );
    builder.box(
      "strap",
      AutoMovieEngineVector3.create(d.width + 0.04, 0.02, 0.01),
      AutoMovieEngineVector3.create(0, 0, -0.06),
      {
        color: "#1f2a36",
      },
    );
    builder.affordance({
      id: "wear",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, -0.02),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "nose",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, -d.height / 2, 0.01),
      ),
      extent: null,
    });
    return builder.build(d.mass);
  }

  /* The dive mask's dimensions and socket. */
  /**
   * The affordance ids. The mask's origin is the lens's centre, `+Z` out of the
   * face and `+Y` up:
   *
   * - `wear`: the skirt's inside, 2 cm behind the lens, a socket whose `+Y`
   *   points back toward the face along `-Z` and whose `+X` runs along `X`. It
   *   seats on the wearer's face over the eyes and nose.
   * - `nose`: the nose pocket at the lens's bottom edge, 1 cm forward, an
   *   unrotated socket a hand pinches to equalize.
   */
  export type Affordance = "wear" | "nose";

  /** The lens' width and height, and the mask's mass. */
  export type Dimension = "width" | "height" | "mass";

  /** Scene identity and fixed dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene subject id. */
    id?: string;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    height: "m",
    mass: "kg",
  };

  /** Staged bands. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    width: AutoMovieArchetypeBand.metres(
      0.14,
      0.17,
      AutoMovieArchetypeDiveMaskData.STAGED,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.07,
      0.09,
      AutoMovieArchetypeDiveMaskData.STAGED,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.15,
      0.25,
      AutoMovieArchetypeDiveMaskData.STAGED,
      true,
    ),
  };
}
