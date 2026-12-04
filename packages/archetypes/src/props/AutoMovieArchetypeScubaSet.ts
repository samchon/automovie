import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeScubaSetData } from "../internal/wearable-geometry/AutoMovieArchetypeScubaSetData";

/** Constructs the scuba set archetype from its recipe. */
export namespace AutoMovieArchetypeScubaSet {
  /**
   * A scuba cylinder on a buoyancy jacket, with its first-stage regulator. Its
   * origin is the jacket's back plate centre, `+Z` out of the diver's back and
   * `+Y` toward the head. `wear` is the jacket's inside, `+Y` toward the
   * diver's back; `regulator` is the second stage the mouth takes.
   *
   * @param params Scene identity and dimensions within their bands.
   * @param seed Draws free dimensions within their bands.
   * @returns The item with its contacts.
   */
  export function create(
    params: AutoMovieArchetypeScubaSet.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeScubaSet.Affordance,
    AutoMovieArchetypeScubaSet.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeScubaSet.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "scubaSet",
        AutoMovieArchetypeScubaSet.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeScubaSet.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeScubaSet.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeScubaSet.Affordance,
      AutoMovieArchetypeScubaSet.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id,
      name: "a scuba set",
      material: "steel",
      draw,
    });
    builder.rod(
      "cylinder",
      d.diameter / 2,
      AutoMovieEngineVector3.create(0, -d.length / 2, 0.02 + d.diameter / 2),
      AutoMovieEngineVector3.create(0, d.length / 2, 0.02 + d.diameter / 2),
      { color: "#c8cdd1" },
    );
    builder.box(
      "jacket",
      AutoMovieEngineVector3.create(0.36, 0.5, 0.06),
      AutoMovieEngineVector3.create(0, 0, -0.03),
      {
        color: "#1f2a36",
      },
    );
    builder.ball(
      "first-stage",
      0.035,
      AutoMovieEngineVector3.create(
        0,
        d.length / 2 + 0.03,
        0.02 + d.diameter / 2,
      ),
      {
        color: "#6b7177",
      },
    );
    builder.affordance({
      id: "wear",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, -0.06),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "regulator",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0.1, d.length / 2 + 0.05, -0.15),
      ),
      extent: null,
    });
    return builder.build(d.mass);
  }

  /* The scuba set's dimensions and socket. */
  /**
   * The affordance ids. The set's origin is the jacket's back plate centre,
   * `+Z` out of the diver's back and `+Y` toward the head:
   *
   * - `wear`: the jacket's inside, 6 cm behind the plate, a socket whose `+Y`
   *   points toward the diver's back along `-Z` and whose `+X` runs toward the
   *   head. It seats on the wearer's back.
   * - `regulator`: the second stage the mouth takes, an unrotated socket 0.1 m to
   *   `+X`, 5 cm above half the cylinder's `length` and 0.15 m from the plate
   *   along `-Z`, toward the diver.
   */
  export type Affordance = "wear" | "regulator";

  /** The cylinder's length and diameter, and the set's mass. */
  export type Dimension = "length" | "diameter" | "mass";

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
    diameter: "m",
    mass: "kg",
  };

  /** Staged bands. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      0.6,
      0.7,
      AutoMovieArchetypeScubaSetData.STAGED,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.17,
      0.19,
      AutoMovieArchetypeScubaSetData.STAGED,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      15,
      20,
      AutoMovieArchetypeScubaSetData.STAGED,
      true,
    ),
  };
}
