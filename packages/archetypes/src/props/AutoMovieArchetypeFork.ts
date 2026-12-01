import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type HandToolDraw } from "./internal/HandToolDraw";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeTool } from "./AutoMovieArchetypeTool";

/** Constructs a steel fork with a precision grip and axial tines contact. */
export namespace AutoMovieArchetypeFork {
  /**
   * Build a steel fork with its butt at Y zero and tines toward `+Y`.
   *
   * @param params Optional scene ID and length, grip diameter or mass admitted
   *   by the fork bands. The ID defaults to `tool`.
   * @param seed Numeric seed for omitted band values. The default handle
   *   diameter is 0.0095 metres. Length is 0.19 metres and mass 0.045
   *   kilograms.
   * @returns A handle with a `grip` facing `-Z` and the axial `face` at the
   *   tines.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: Pick<
      HandToolDraw.IParams,
      "id" | "length" | "gripDiameter" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeFork.Affordance,
    AutoMovieArchetypeFork.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof HandToolDraw.prepare<AutoMovieArchetypeFork.Affordance>
    > = HandToolDraw.prepare<AutoMovieArchetypeFork.Affordance>(
      "fork",
      params,
      seed,
    );
    const length: number = d.length!;
    const radius: number = d.gripDiameter! / 2;

    const handle: number = length - AutoMovieArchetypeTool.TINES.length;
    HandToolDraw.handle(builder, handle, radius, {
      steel: true,
      precision: true,
    });
    builder.box(
      "tines",
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeTool.TINES.width,
        AutoMovieArchetypeTool.TINES.length,
        0.002,
      ),
      AutoMovieEngineVector3.create(
        0,
        handle + AutoMovieArchetypeTool.TINES.length / 2,
        0,
      ),
      { color: "#b9bcc0", surface: "steel" },
    );
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, length, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass!, { rests: "steel" });
  }

  /** Precision `grip` near the tines and axial `face` at their positive-Y tip. */
  export type Affordance = "face" | "grip";

  /** Overall Y length and handle diameter in metres. Mass is in kilograms. */
  export type Dimension = "gripDiameter" | "length" | "mass";
}
