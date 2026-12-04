import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeFeedingBottleData } from "../internal/container-geometry/AutoMovieArchetypeFeedingBottleData";

/** Constructs the feeding bottle archetype from its recipe. */
export namespace AutoMovieArchetypeFeedingBottle {
  /**
   * A feeding bottle with a teat. Its origin is the base's centre, `+Y` up the
   * bottle to the teat. `grip` is the barrel a hand holds; `teat` the teat's
   * tip, facing `+Y`, which goes to an infant's mouth.
   *
   * @param params Scene identity and dimensions within their bands.
   * @param seed Draws free dimensions within their bands.
   * @returns The bottle with its contacts.
   */
  export function create(
    params: AutoMovieArchetypeFeedingBottle.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeFeedingBottle.Affordance,
    AutoMovieArchetypeFeedingBottle.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeFeedingBottle.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "feedingBottle",
        AutoMovieArchetypeFeedingBottle.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeFeedingBottle.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeFeedingBottle.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeFeedingBottle.Affordance,
      AutoMovieArchetypeFeedingBottle.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id,
      name: "a feeding bottle",
      material: "plastic",
      draw,
    });
    const barrel: number = d.height - 0.03;
    builder.rod(
      "barrel",
      0.03,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, barrel, 0),
      {
        color: "#f4f1ea",
        share: 0.9,
      },
    );
    builder.rod(
      "teat",
      0.008,
      AutoMovieEngineVector3.create(0, barrel, 0),
      AutoMovieEngineVector3.create(0, d.height, 0),
      {
        color: "#e2b07a",
        share: 0.1,
      },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, barrel / 2, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: 0.06,
      length: barrel,
    });
    builder.affordance({
      id: "teat",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, d.height, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass);
  }

  /* The feeding bottle's dimensions and contacts. */
  /**
   * The affordance ids. The bottle stands on its base's centre with the teat up
   * `+Y`:
   *
   * - `grip`: the barrel, the bottle's `height` less 3 cm, a handle one hand
   *   holds in a power grip round its 6 cm. Its frame sits on the axis halfway
   *   up the barrel, with `+X` up the bottle and `+Y` toward `-Z`; any turn
   *   about it is the same grasp.
   * - `teat`: the teat's tip at the bottle's `height`, an unrotated socket with
   *   `+Y` up that goes to an infant's mouth.
   */
  export type Affordance = "grip" | "teat";

  /** The height to the teat's tip, and the mass. */
  export type Dimension = "height" | "mass";

  /** Scene identity and fixed dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene subject id. */
    id?: string;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    height: "m",
    mass: "kg",
  };

  /** Staged bands. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    height: AutoMovieArchetypeBand.metres(
      0.16,
      0.2,
      AutoMovieArchetypeFeedingBottleData.STAGED,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.15,
      0.3,
      AutoMovieArchetypeFeedingBottleData.STAGED,
      true,
    ),
  };
}
