import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { PRIMING_WIRE } from "./constants/PRIMING_WIRE";
import { HandToolDraw } from "../internal/hand-tool-geometry/HandToolDraw";

/** Public operations for Auto Movie Archetype Stage Priming Wire. */
export namespace AutoMovieArchetypeStagePrimingWire {
  /**
   * Inert priming-wire display prop with a ring pinch and a tip locator.
   *
   * @param params The optional scene ID and any fixed free dimension in metres
   *   or kilograms.
   * @param seed The seed for the recorded recipe. Without a seed, the draw uses
   *   the original defaults.
   * @returns The model with its named contact frames in model space.
   * @throws {AutoMovieArchetypeRefusal} When the model or a fixed parameter
   *   lies outside its admitted recipe.
   */
  export function create(
    params: Pick<HandToolDraw.IParams, "id" | "length" | "mass"> = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStagePrimingWire.Affordance,
    AutoMovieArchetypeStagePrimingWire.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof HandToolDraw.prepare<AutoMovieArchetypeStagePrimingWire.Affordance>
    > = HandToolDraw.prepare<AutoMovieArchetypeStagePrimingWire.Affordance>(
      "primingWire",
      params,
      seed,
    );
    const length: number = d.length!;

    // The ring a finger and thumb pinch, then the stem to its point.
    const wire: number = PRIMING_WIRE.wire;
    const ring: number = PRIMING_WIRE.ring;
    builder.rod(
      "ring",
      ring / 2,
      AutoMovieEngineVector3.create(-wire / 2, ring / 2, 0),
      AutoMovieEngineVector3.create(wire / 2, ring / 2, 0),
      {
        color: "#4a4d52",
        surface: "steel",
      },
    );
    builder.rod(
      "stem",
      wire / 2,
      AutoMovieEngineVector3.create(0, ring, 0),
      AutoMovieEngineVector3.create(0, length, 0),
      {
        color: "#4a4d52",
        surface: "steel",
      },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "half",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, ring / 2, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "precision",
      aperture: wire,
      length: ring,
    });
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, length, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass!, { rests: "steel" });
  }

  /**
   * The affordance ids. The wire stands along `+Y` with its ring at the bottom:
   *
   * - `grip`: the ring's centre, a handle a finger and thumb pinch in a precision
   *   grip across the wire, the ring's diameter long. Its `+Y` points along
   *   `+X` and its `+X` up; the grasp repeats after half a turn.
   * - `face`: the stem's point at the wire's `length`, an unrotated working
   *   surface whose `+Y` runs out along the stem, pushed through a vent to
   *   prick the cartridge.
   */
  export type Affordance = "face" | "grip";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "length" | "mass";
}
