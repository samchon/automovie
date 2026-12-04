import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import * as HandToolDraw from "../internal/hand-tool-geometry/HandToolDraw";

/** Constructs an upright hammer with a butt grip and transverse face. */
export namespace AutoMovieArchetypeHammer {
  /**
   * Build a hammer with its shaft along model `+Y`.
   *
   * The power `grip` is near the butt and faces `-Z`. The head's working face
   * lies at its positive-Z end.
   *
   * @param params Optional scene ID and overall length, grip diameter or mass
   *   admitted by the bands. The ID defaults to `tool`.
   * @param seed Numeric seed for omitted values. Omit it for 0.3302 metres in
   *   length, 0.035 metres in grip diameter and 0.675 kilograms.
   * @returns The shaft with its butt grasp and the head with its working face.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: Pick<
      HandToolDraw.IParams,
      "id" | "length" | "gripDiameter" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeHammer.Affordance,
    AutoMovieArchetypeHammer.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof HandToolDraw.prepare<AutoMovieArchetypeHammer.Affordance>
    > = HandToolDraw.prepare<AutoMovieArchetypeHammer.Affordance>(
      "hammer",
      params,
      seed,
    );
    const length: number = d.length!;
    const radius: number = d.gripDiameter! / 2;

    const handle: number = length - 0.03;
    HandToolDraw.handle(builder, handle, radius, { atButt: true });

    builder.box(
      "head",
      AutoMovieEngineVector3.create(0.028, 0.03, 0.11),
      AutoMovieEngineVector3.create(0, length - 0.015, 0),
      { color: "#55595f", density: 11 },
    );
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, length - 0.015, 0.055),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass!);
  }

  /** Power `grip` near the shaft butt and positive-Z head `face`. */
  export type Affordance = "face" | "grip";

  /** Overall Y length and shaft grip diameter in metres. Mass is in kilograms. */
  export type Dimension = "gripDiameter" | "length" | "mass";
}
