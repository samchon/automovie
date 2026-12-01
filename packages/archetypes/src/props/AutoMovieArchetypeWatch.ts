import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type WornPropDraw } from "./internal/WornPropDraw";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeWearable } from "./AutoMovieArchetypeWearable";

/** Constructs a wristwatch laid flat with an upward readable dial. */
export namespace AutoMovieArchetypeWatch {
  /**
   * Build a wristwatch resting dial up with its straight strap along Z.
   *
   * The dial's 12 o'clock lies toward model `-Z`. The `hold` pinches the case
   * sideways and `wear` is the downward socket below the strap.
   *
   * @param params Optional ID and case width and thickness, strap length or
   *   mass admitted by the bands. The default ID is `wearable`.
   * @param seed Numeric seed for omitted values. Omit it for 0.0367 metres case
   *   width, 0.0085 metres case thickness and a 0.22 metre strap.
   * @returns The flat watch with the case hold, dial plane and wrist socket.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: Pick<
      WornPropDraw.IParams,
      "id" | "width" | "depth" | "height" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeWatch.Affordance,
    AutoMovieArchetypeWatch.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof WornPropDraw.prepare<AutoMovieArchetypeWatch.Affordance>
    > = WornPropDraw.prepare<AutoMovieArchetypeWatch.Affordance>(
      "watch",
      params,
      seed,
    );

    // The strap flat along Z, the case on its middle.
    builder.box(
      "strap",
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeWearable.STRAP,
        AutoMovieArchetypeWearable.THIN,
        d.depth,
      ),
      AutoMovieEngineVector3.create(0, AutoMovieArchetypeWearable.THIN / 2, 0),
      { color: "#2c2f33" },
    );
    builder.box(
      "case",
      AutoMovieEngineVector3.create(d.width, d.height, d.width),
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeWearable.THIN + d.height / 2,
        0,
      ),
      { color: "#b9bcc0" },
    );
    builder.affordance({
      id: "hold",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          AutoMovieArchetypeWearable.THIN + d.height / 2,
          0,
        ),
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "precision",
      aperture: d.width,
    });
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(
          0,
          AutoMovieArchetypeWearable.THIN + d.height,
          0,
        ),
      ),
      extent: null,
      width: d.width,
      depth: d.width,
    });
    builder.affordance({
      id: "wear",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, 0),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
    });
    return builder.build(d.mass);
  }

  /**
   * Side case `hold`, upward readable `face` and a downward wrist `wear`
   * socket.
   */
  export type Affordance = "face" | "hold" | "wear";

  /**
   * Case width and thickness, and strap length along Z, in metres. Mass is in
   * kilograms.
   */
  export type Dimension = "depth" | "height" | "mass" | "width";
}
