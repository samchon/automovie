import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { ObstacleDraw } from "../internal/mounted-fixtures/ObstacleDraw";
import { RopeStanchionsRecipe } from "../internal/street-fixtures/RopeStanchionsRecipe";

/** Public operations for Auto Movie Archetype Rope Stanchions. */
export namespace AutoMovieArchetypeRopeStanchions {
  /**
   * Two freestanding stanchions with grip frames on their shafts and the rope
   * between them.
   *
   * The measured dimensions set the foot clearance and positions of the three
   * bar contacts. The rope stays straight as in the saved design. The object
   * stands on Y = 0 and is approached from +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypeRopeStanchions.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeRopeStanchions.Affordance,
    AutoMovieArchetypeRopeStanchions.Dimension
  > {
    const {
      builder,
      d,
    }: ObstacleDraw.IObstacle<AutoMovieArchetypeRopeStanchions.Affordance> =
      ObstacleDraw.begin(
        "ropeAndPosts",
        "rope and posts",
        "composite",
        params,
        seed,
        "metal",
      );
    const length: number = d.length!;
    const height: number = d.height!;
    const r: number = d.post! / 2;
    const z: number = d.base! / 2;
    const hang: number = height - d.ropeDiameter! / 2;
    for (const [id, sign] of [
      ["leftPost", 1],
      ["rightPost", -1],
    ] as const) {
      const x: number = (sign * length) / 2;
      builder.rod(
        `${id}-base`,
        d.base! / 2,
        AutoMovieEngineVector3.create(x, 0, z),
        AutoMovieEngineVector3.create(
          x,
          RopeStanchionsRecipe.BASE_THICKNESS,
          z,
        ),
        {
          color: "#55595f",
        },
      );
      builder.rod(
        `${id}-post`,
        r,
        AutoMovieEngineVector3.create(
          x,
          RopeStanchionsRecipe.BASE_THICKNESS,
          z,
        ),
        AutoMovieEngineVector3.create(x, height, z),
        {
          color: "#c9a845",
        },
      );
      builder.affordance({
        id,
        kind: "bar",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(x, height / 2, z),
          AutoMovieEngineVector3.create(0, 0, 1),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        grip: "power",
        aperture: d.post!,
        length: height,
      });
    }
    builder.rod(
      "rope",
      d.ropeDiameter! / 2,
      AutoMovieEngineVector3.create(-length / 2 + r, hang, z),
      AutoMovieEngineVector3.create(length / 2 - r, hang, z),
      {
        color: "#8a1c2b",
      },
    );
    builder.affordance({
      id: "rope",
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, hang, z),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "power",
      aperture: d.ropeDiameter!,
      length: length - d.post!,
    });
    return builder.build(d.mass!);
  }

  /**
   * The affordance ids. Both posts and the rope stand over the bases' middle,
   * and any turn about each bar is the same grasp:
   *
   * - `leftPost`, `rightPost`: the posts on `+X` and `-X`, `length` apart, each a
   *   bar a hand grips in a power grip round the post's diameter (`post`) over
   *   its whole `height`. Each frame sits on the post's axis halfway up, with
   *   `+X` up the post and `+Y` along `+Z`.
   * - `rope`: the rope between the posts, hung straight with its top at the
   *   posts' `height`, a bar a hand grips round its `ropeDiameter` or lifts to
   *   pass. It runs `length` less one post, framed at its middle with `+Y` up
   *   and `+X` along the rope.
   */
  export type Affordance = "leftPost" | "rightPost" | "rope";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension =
    | "base"
    | "height"
    | "length"
    | "mass"
    | "post"
    | "ropeDiameter";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }

  /** The estimated round base thickness, metres. */
  export const BASE_THICKNESS: number = RopeStanchionsRecipe.BASE_THICKNESS;
}
