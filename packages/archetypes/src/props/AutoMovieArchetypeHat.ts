import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type WornPropDraw } from "./internal/WornPropDraw";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeWearable } from "./AutoMovieArchetypeWearable";

/** Constructs a circular-brim hat with a crown socket. */
export namespace AutoMovieArchetypeHat {
  /**
   * Build a hat standing on a circular brim with its crown toward `+Y`.
   *
   * The `hold` pinches the brim near its right edge at `-X`. The `wear` socket
   * faces down from the inner crown.
   *
   * @param params Optional ID and brim and crown diameters, height or mass
   *   admitted by the bands. The default ID is `wearable`.
   * @param seed Numeric seed for omitted values. Omit it for a 0.32738 metre
   *   brim diameter, 0.17181 metre crown diameter and 0.104775 metre height.
   * @returns The brim and crown with their grasp and wearing frames.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: Pick<
      WornPropDraw.IParams,
      "id" | "width" | "depth" | "height" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeHat.Affordance,
    AutoMovieArchetypeHat.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof WornPropDraw.prepare<AutoMovieArchetypeHat.Affordance>
    > = WornPropDraw.prepare<AutoMovieArchetypeHat.Affordance>(
      "hat",
      params,
      seed,
    );

    // The brim on the table, the crown up from it.
    builder.rod(
      "brim",
      d.width / 2,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, AutoMovieArchetypeWearable.THIN, 0),
      {
        color: "#3a3d42",
      },
    );
    builder.rod(
      "crown",
      d.depth / 2,
      AutoMovieEngineVector3.create(0, AutoMovieArchetypeWearable.THIN, 0),
      AutoMovieEngineVector3.create(0, d.height, 0),
      {
        color: "#3a3d42",
      },
    );
    builder.affordance({
      id: "hold",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          -(d.width / 2 - 0.02),
          AutoMovieArchetypeWearable.THIN / 2,
          0,
        ),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "precision",
      aperture: AutoMovieArchetypeWearable.THIN,
    });
    // The head goes in from the brim's opening as far as the crown's
    // inside top, which rests on the head's crown.
    builder.affordance({
      id: "wear",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          d.height - AutoMovieArchetypeWearable.THIN,
          0,
        ),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
    });
    return builder.build(d.mass);
  }

  /** Right-side brim `hold` and downward crown `wear` socket. */
  export type Affordance = "hold" | "wear";

  /**
   * Brim diameter as width, crown diameter as depth and height in metres. Mass
   * is in kilograms.
   */
  export type Dimension = "depth" | "height" | "mass" | "width";
}
