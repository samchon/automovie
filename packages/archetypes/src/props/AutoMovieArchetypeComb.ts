import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { GroomingPropDraw } from "../internal/handheld-accessories/GroomingPropDraw";

/**
 * Constructs a pocket comb with a sideways spine grip and downward working
 * edge.
 */
export namespace AutoMovieArchetypeComb {
  /**
   * Build a pocket comb with its length along model `+Z`.
   *
   * The teeth are one block below the spine. The grip faces `+X` and the
   * teeth's `face` points down along `-Y`.
   *
   * @param params Optional scene ID and length, width, thickness or mass
   *   admitted by the bands. The ID defaults to `careItem`.
   * @param seed Numeric seed for omitted values. Omit it for 0.133 metres long,
   *   0.026 metres tall, 0.0035 metres thick and 0.015 kilograms.
   * @returns The comb with a lateral spine grip and a full-length working edge.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: Pick<
      GroomingPropDraw.IParams,
      "id" | "length" | "width" | "mass" | "thickness"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeComb.Affordance,
    AutoMovieArchetypeComb.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof GroomingPropDraw.prepare<AutoMovieArchetypeComb.Affordance>
    > = GroomingPropDraw.prepare<AutoMovieArchetypeComb.Affordance>(
      "comb",
      params,
      seed,
    );
    const length: number = d.length!;
    const width: number = d.width!;
    const thick: number = d.thickness ?? width;

    // A spine with a block of teeth under it; held sideways anywhere along the spine.
    builder.box(
      "spine",
      AutoMovieEngineVector3.create(thick, width * 0.4, length),
      AutoMovieEngineVector3.create(0, width * 0.8, length / 2),
      { color: "#3a3a3a" },
    );
    builder.box(
      "teeth",
      AutoMovieEngineVector3.create(thick * 0.6, width * 0.6, length),
      AutoMovieEngineVector3.create(0, width * 0.3, length / 2),
      { color: "#4a4a4a" },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "half",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, width * 0.8, length / 2),
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "lateral",
      aperture: thick,
      length,
    });
    builder.affordance({
      id: "face",
      kind: "ledge",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, length / 2),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      length,
    });
    return builder.build(d.mass!);
  }

  /** Lateral `grip` along the spine and downward `face` along the teeth. */
  export type Affordance = "face" | "grip";

  /**
   * Metre-valued length along Z, height as `width` and thickness along X. Mass
   * is in kilograms.
   */
  export type Dimension = "length" | "mass" | "thickness" | "width";
}
