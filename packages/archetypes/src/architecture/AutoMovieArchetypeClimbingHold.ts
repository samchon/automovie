import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeClimbingHoldData } from "../internal/building-access/AutoMovieArchetypeClimbingHoldData";

/**
 * Creates a deterministic climbing hold fixture and exposes its construction
 * parameters.
 */
export namespace AutoMovieArchetypeClimbingHold {
  /**
   * A wall-mounted climbing ledge with a lip grip and a separate flat toe
   * patch.
   *
   * The mounting face lies at Z = 0, the base is at Y = 0, and the occupied
   * rectangle projects along +Z toward the performer. Width runs along X. The
   * grip lies along the upper lip and the toe patch is the whole top face.
   *
   * @param params The optional scene identifier and fixed dimensions.
   * @param seed The seed for any unspecified size or mass.
   * @returns A rigid hold with named grip and toe frames.
   * @throws {AutoMovieArchetypeRefusal} When a prescribed dimension is outside
   *   its band.
   */
  export function create(
    params: AutoMovieArchetypeClimbingHold.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeClimbingHold.Affordance,
    AutoMovieArchetypeClimbingHold.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeClimbingHold.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "climbingHold",
        AutoMovieArchetypeClimbingHold.UNITS,
        seed,
        params,
      );
    const {
      width,
      rise,
      depth,
      mass,
    }: Record<AutoMovieArchetypeClimbingHold.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeClimbingHold.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeClimbingHold.Affordance,
      AutoMovieArchetypeClimbingHold.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id,
      name: "climbing hold",
      material: "composite",
      acoustic: "plastic",
      draw,
    });
    builder.box(
      "ledge",
      AutoMovieEngineVector3.create(width, rise, depth),
      AutoMovieEngineVector3.create(0, rise / 2, depth / 2),
      { color: "#1a8a86" },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, rise, depth),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      length: width,
      grip: "hook",
    });
    builder.affordance({
      id: "toe",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, rise, depth / 2),
      ),
      extent: null,
      width,
      depth,
    });
    return builder.build(mass);
  }

  /* The ledge's dimensions, scene placement inputs and named actor contacts. */
  /**
   * The affordance ids:
   *
   * - `grip`: the ledge's upper front lip, `depth` out from the wall at the top
   *   `rise`, a handle the fingers hook over in a hook grip along the ledge's
   *   whole `width`. Its frame sits at the lip's middle with `+X` along it and
   *   `+Y` out along `+Z`; the grasp exists at one turn only.
   * - `toe`: the ledge's whole top face, an unrotated surface frame at its centre
   *   with `+Y` up, `width` along `X` by `depth` along `Z`, where a foot
   *   stands.
   */
  export type Affordance = "grip" | "toe";

  /**
   * Width along X, rise along Y and projected depth along Z in metres, plus
   * mass in kilograms.
   */
  export type Dimension = "width" | "rise" | "depth" | "mass";

  /** The dimensions the author fixes inside the corresponding bands. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The scene's model identifier, `climbingHold` when omitted. */
    id?: string;
  }

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    rise: "m",
    depth: "m",
    mass: "kg",
  };

  /** Authored size limits for the coarse set geometry. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    width: AutoMovieArchetypeBand.metres(
      0.05,
      0.28,
      AutoMovieArchetypeClimbingHoldData.PROFILE,
      true,
    ),
    rise: AutoMovieArchetypeBand.metres(
      0.02,
      0.08,
      AutoMovieArchetypeClimbingHoldData.PROFILE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.04,
      0.24,
      AutoMovieArchetypeClimbingHoldData.PROFILE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.1,
      2,
      AutoMovieArchetypeClimbingHoldData.PROFILE,
      true,
    ),
  };
}
