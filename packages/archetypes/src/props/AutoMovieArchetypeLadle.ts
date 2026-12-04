import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import * as HandToolDraw from "../internal/hand-tool-geometry/HandToolDraw";

/** Constructs a steel ladle proxy with a pinch grip and a rounded bowl contact. */
export namespace AutoMovieArchetypeLadle {
  /**
   * Build a ladle with its handle from Y zero and its bowl toward `+Y`.
   *
   * The simple rounded bowl supplies a working `face` toward `+Z`. The
   * precision `grip` faces `-Z` near the bowl end of the shaft.
   *
   * @param params Optional scene ID and overall length, bowl diameter, grip
   *   diameter or mass admitted by the bands. The ID defaults to `tool`.
   * @param seed Numeric seed for omitted values. Omit it for 0.32 metres
   *   overall, a 0.09 metre bowl and a 0.0095 metre grip diameter.
   * @returns The ladle handle and its rounded bowl proxy with their contacts.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: Pick<
      HandToolDraw.IParams,
      "id" | "length" | "gripDiameter" | "mass" | "bowl"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeLadle.Affordance,
    AutoMovieArchetypeLadle.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof HandToolDraw.prepare<AutoMovieArchetypeLadle.Affordance>
    > = HandToolDraw.prepare<AutoMovieArchetypeLadle.Affordance>(
      "ladle",
      params,
      seed,
    );
    const length: number = d.length!;
    const radius: number = d.gripDiameter! / 2;

    const handle: number = length - d.bowl!;
    HandToolDraw.handle(builder, handle, radius, {
      steel: true,
      precision: true,
    });

    // A ladle's bowl beyond its handle, its opening toward +Z.
    builder.ball(
      "bowl",
      d.bowl! / 2,
      AutoMovieEngineVector3.create(0, length - d.bowl! / 2, 0),
      {
        color: "#b9bcc0",
        surface: "steel",
      },
    );
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, length - d.bowl! / 2, d.bowl! / 2),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass!, { rests: "steel" });
  }

  /** Precision handle `grip` and positive-Z bowl `face`. */
  export type Affordance = "face" | "grip";

  /**
   * Overall length along Y, bowl diameter and grip diameter in metres. Mass is
   * in kilograms.
   */
  export type Dimension = "bowl" | "gripDiameter" | "length" | "mass";
}
