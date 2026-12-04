import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeHatchData } from "../internal/building-openings/AutoMovieArchetypeHatchData";

/**
 * Constructs a steel roof hatch with a hinged cover, underside push site and
 * fixed opening.
 */
export namespace AutoMovieArchetypeHatch {
  /**
   * Build a steel roof hatch with its curb at model Y zero.
   *
   * The `hinge` runs along the `-Z` curb and turns the cover through 70 degrees
   * around `-X`, raising the `+Z` edge. The underside `push` travels with the
   * cover. The opening stays on the fixed curb plane.
   *
   * @param params Optional scene ID and finite mass within the band. The default
   *   ID is `hatch`.
   * @param seed Numeric seed for omitted mass. Omission uses 66.5 kilograms.
   * @returns The hatch with a fixed 0.762 by 0.9144 metre roof opening.
   * @throws {AutoMovieArchetypeRefusal} If a fixed mass is inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeHatch.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeHatch.Affordance,
    AutoMovieArchetypeHatch.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeHatch.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeHatch.Dimension>(
        "hatch",
        AutoMovieArchetypeHatch.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeHatch.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeHatch.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeHatch.Affordance,
      AutoMovieArchetypeHatch.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "steel",
      id: params.id,
      name: "roof hatch",
      draw,
    });
    const red: string = "#8c3b22";
    const outerX: number =
      AutoMovieArchetypeHatchData.HATCH.length +
      2 * AutoMovieArchetypeHatchData.HATCH.wall;
    for (const [id, z] of [
      [
        "curb-ladder",
        AutoMovieArchetypeHatchData.HATCH.width / 2 +
          AutoMovieArchetypeHatchData.HATCH.wall / 2,
      ],
      [
        "curb-hinge",
        -(
          AutoMovieArchetypeHatchData.HATCH.width / 2 +
          AutoMovieArchetypeHatchData.HATCH.wall / 2
        ),
      ],
    ] as const)
      builder.box(
        id,
        AutoMovieEngineVector3.create(
          outerX,
          AutoMovieArchetypeHatchData.HATCH.curb,
          AutoMovieArchetypeHatchData.HATCH.wall,
        ),
        AutoMovieEngineVector3.create(
          0,
          AutoMovieArchetypeHatchData.HATCH.curb / 2,
          z,
        ),
        { color: red },
      );
    for (const [id, x] of [
      [
        "curb-left",
        AutoMovieArchetypeHatchData.HATCH.length / 2 +
          AutoMovieArchetypeHatchData.HATCH.wall / 2,
      ],
      [
        "curb-right",
        -(
          AutoMovieArchetypeHatchData.HATCH.length / 2 +
          AutoMovieArchetypeHatchData.HATCH.wall / 2
        ),
      ],
    ] as const)
      builder.box(
        id,
        AutoMovieEngineVector3.create(
          AutoMovieArchetypeHatchData.HATCH.wall,
          AutoMovieArchetypeHatchData.HATCH.curb,
          AutoMovieArchetypeHatchData.HATCH.width,
        ),
        AutoMovieEngineVector3.create(
          x,
          AutoMovieArchetypeHatchData.HATCH.curb / 2,
          0,
        ),
        { color: red },
      );
    builder.box(
      "cover",
      AutoMovieEngineVector3.create(
        outerX,
        AutoMovieArchetypeHatchData.HATCH.cover,
        AutoMovieArchetypeHatchData.HATCH.width +
          2 * AutoMovieArchetypeHatchData.HATCH.wall,
      ),
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeHatchData.HATCH.curb +
          AutoMovieArchetypeHatchData.HATCH.cover / 2,
        0,
      ),
      { color: red },
    );
    builder.affordance({
      id: "hinge",
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          AutoMovieArchetypeHatchData.HATCH.curb,
          -(
            AutoMovieArchetypeHatchData.HATCH.width / 2 +
            AutoMovieArchetypeHatchData.HATCH.wall
          ),
        ),
        AutoMovieEngineVector3.create(-1, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      travel: AutoMovieArchetypeHatchData.HATCH.swing,
      parts: ["cover"],
    });
    builder.affordance({
      id: "push",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          AutoMovieArchetypeHatchData.HATCH.curb,
          0,
        ),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width: AutoMovieArchetypeHatchData.HATCH.length,
      depth: AutoMovieArchetypeHatchData.HATCH.width,
      rides: "hinge",
    });
    builder.affordance({
      id: "opening",
      kind: "aperture",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          AutoMovieArchetypeHatchData.HATCH.curb,
          AutoMovieArchetypeHatchData.HATCH.width / 2,
        ),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width: AutoMovieArchetypeHatchData.HATCH.length,
      height: AutoMovieArchetypeHatchData.HATCH.width,
    });
    return builder.build(d.mass);
  }

  /** Cover `hinge`, its moving underside `push`, and fixed roof `opening`. */
  export type Affordance = "hinge" | "push" | "opening";

  /** The hatch's authorable whole mass in kilograms. */
  export type Dimension = "mass";

  /** Kilograms for the hatch's mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    mass: "kg",
  };

  /** Optional scene ID and finite mass in the hatch band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene object ID, defaulting to `hatch`. */
    id?: string;
  }

  /** The admitted 50 to 83 kilogram range for the fixed roof hatch. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    mass: AutoMovieArchetypeBand.of(
      "kg",
      50,
      83,
      AutoMovieArchetypeHatchData.BILCO,
    ),
  };
}
