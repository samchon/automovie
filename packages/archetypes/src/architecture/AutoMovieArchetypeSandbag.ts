import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import * as ObstacleDraw from "../internal/mounted-fixtures/ObstacleDraw";

/** Public operations for Auto Movie Archetype Sandbag. */
export namespace AutoMovieArchetypeSandbag {
  /**
   * A filled sandbag with a low crossing surface and a grasp at each end.
   *
   * The laid bag's nominal section defines the crossing rise and depth; end
   * grasps keep their own centres. The object stands on Y = 0 and is approached
   * from +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypeSandbag.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSandbag.Affordance,
    AutoMovieArchetypeSandbag.Dimension
  > {
    const {
      builder,
      d,
    }: ObstacleDraw.IObstacle<AutoMovieArchetypeSandbag.Affordance> =
      ObstacleDraw.begin(
        "sandbag",
        "sandbag",
        "composite",
        params,
        seed,
        "soft",
      );
    const length: number = d.length!;
    const height: number = d.height!;
    const width: number = d.width!;
    builder.box(
      "sandbag",
      AutoMovieEngineVector3.create(length, height, width),
      AutoMovieEngineVector3.create(0, height / 2, width / 2),
      {
        color: "#b8a47a",
      },
    );
    ObstacleDraw.ledge(builder, height, length, width, width / 2);

    // A bag is lifted by its two ends, a hand on each end's top edge; the grasp reads the bag's own collider for the width.
    for (const [id, sign] of [
      ["leftEnd", 1],
      ["rightEnd", -1],
    ] as const)
      builder.affordance({
        id,
        kind: "handle",
        symmetry: "none",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create((sign * length) / 2, height, width / 2),
          AutoMovieEngineVector3.create(0, 1, 0),
          AutoMovieEngineVector3.create(0, 0, 1),
        ),
        extent: null,
        grip: "power",
        length: width,
      });
    return builder.build(d.mass!);
  }

  /**
   * The affordance ids:
   *
   * - `top`: the laid bag's upper face at its centre, `height` above the ground,
   *   an unrotated surface frame with `+Y` up; it is the bag's `length` along
   *   `X` and its `width` along `Z`.
   * - `edge`: the top's front edge on `+Z`, the side the bag is approached from,
   *   a ledge the bag's `length` long with `+Y` up and `+X` along it.
   * - `leftEnd`, `rightEnd`: the top edges of the bag's ends on `+X` and `-X`,
   *   handles a hand on each end grips in a power grip to lift the bag. Each is
   *   the bag's `width` long, framed at the edge's middle with `+Y` up and `+X`
   *   along `+Z`; the grasp exists at one turn only.
   */
  export type Affordance = "edge" | "leftEnd" | "rightEnd" | "top";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension = "height" | "length" | "mass" | "width";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }
}
