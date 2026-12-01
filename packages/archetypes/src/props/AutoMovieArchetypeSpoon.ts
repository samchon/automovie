import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type HandToolDraw } from "./internal/HandToolDraw";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeTool } from "./AutoMovieArchetypeTool";

/** Constructs a steel spoon with a precision grip and outward bowl contact. */
export namespace AutoMovieArchetypeSpoon {
  /**
   * Build a steel spoon from a cylindrical handle and a flat bowl proxy.
   *
   * The handle runs along `+Y` from its butt at the origin. The bowl's outer
   * rim marks the spoon's full length and its `face` points `+Z`.
   *
   * @param params Optional scene ID and finite length, grip diameter or mass in
   *   their bands. The ID defaults to `tool`.
   * @param seed Numeric seed for omitted band values. Seedless defaults are
   *   0.15 metres long, 0.0095 metres grip diameter and 0.04 kilograms.
   * @returns The spoon with a precision `grip` and a normal bowl `face`.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: Pick<
      HandToolDraw.IParams,
      "id" | "length" | "gripDiameter" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSpoon.Affordance,
    AutoMovieArchetypeSpoon.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof HandToolDraw.prepare<AutoMovieArchetypeSpoon.Affordance>
    > = HandToolDraw.prepare<AutoMovieArchetypeSpoon.Affordance>(
      "spoon",
      params,
      seed,
    );
    const length: number = d.length!;
    const radius: number = d.gripDiameter! / 2;

    const handle: number = length - 2 * AutoMovieArchetypeTool.BOWL;
    HandToolDraw.handle(builder, handle, radius, {
      steel: true,
      precision: true,
    });

    // The bowl is a disc on the handle's end whose far rim is the spoon's drawn length.
    const centre: number = length - AutoMovieArchetypeTool.BOWL;
    builder.rod(
      "bowl",
      AutoMovieArchetypeTool.BOWL,
      AutoMovieEngineVector3.create(0, centre, -0.001),
      AutoMovieEngineVector3.create(0, centre, 0.001),
      { color: "#b9bcc0", surface: "steel" },
    );
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, centre, 0.001),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass!, { rests: "steel" });
  }

  /** Precision `grip` facing `-Z` and `face` on the bowl's `+Z` side. */
  export type Affordance = "face" | "grip";

  /** Overall Y length and handle diameter in metres. Mass is in kilograms. */
  export type Dimension = "gripDiameter" | "length" | "mass";
}
