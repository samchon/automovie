import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { StationeryDraw } from "../internal/handheld-accessories/StationeryDraw";

/** Constructs a pen with a precision grasp and an axial tip. */
export namespace AutoMovieArchetypePen {
  /**
   * Build a cylindrical pen with its base at Z zero and tip toward `+Z`.
   *
   * @param params Optional scene ID and finite length, diameter or mass within
   *   their respective bands. The default ID is `stationery`.
   * @param seed Numeric seed for omitted values. Without it the barrel is
   *   0.14675 metres long and 0.0095 metres in diameter.
   * @returns A precision grip 0.03 metres behind the tip and an axial `face` at
   *   the tip.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: Pick<
      StationeryDraw.IParams,
      "id" | "length" | "thickness" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypePen.Affordance,
    AutoMovieArchetypePen.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof StationeryDraw.prepare<AutoMovieArchetypePen.Affordance>
    > = StationeryDraw.prepare<AutoMovieArchetypePen.Affordance>(
      "pen",
      params,
      seed,
    );
    const length: number = d.length!;
    const thick: number = d.thickness!;

    builder.rod(
      "barrel",
      thick / 2,
      AutoMovieEngineVector3.create(0, thick / 2, 0),
      AutoMovieEngineVector3.create(0, thick / 2, length),
      { color: "#2a4d8f" },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, thick / 2, length - 0.03),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "precision",
      aperture: thick,
    });
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, thick / 2, length),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
    });
    return builder.build(d.mass!);
  }

  /** Precision `grip` on the barrel and axial `face` at the `+Z` writing tip. */
  export type Affordance = "face" | "grip";

  /**
   * Barrel length along Z and diameter as `thickness`, in metres. Mass is in
   * kilograms.
   */
  export type Dimension = "length" | "mass" | "thickness";
}
