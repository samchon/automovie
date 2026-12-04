import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import * as StreetFixtureDraw from "../internal/street-fixtures/StreetFixtureDraw";

/** Public operations for Auto Movie Archetype Lamp Post. */
export namespace AutoMovieArchetypeLampPost {
  /**
   * A lamp post with a ground base, upright grip and post-top luminaire.
   *
   * The mounting height and base and luminaire dimensions locate the grip on
   * the shaft. The lowest point of the fixture stands on Y = 0.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypeLampPost.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeLampPost.Affordance,
    AutoMovieArchetypeLampPost.Dimension
  > {
    const {
      builder,
      d,
    }: StreetFixtureDraw.IFixture<AutoMovieArchetypeLampPost.Affordance> =
      StreetFixtureDraw.begin(
        "lampPost",
        "lamp post",
        "composite",
        params,
        seed,
        "metal",
      );
    const height: number = d.height!;
    const diameter: number = d.diameter!;
    const foot: number = d.baseHeight!;
    const color: string = "#2f3236";
    builder.rod(
      "base",
      d.base! / 2,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, foot, 0),
      { color },
    );
    builder.rod(
      "shaft",
      diameter / 2,
      AutoMovieEngineVector3.create(0, foot, 0),
      AutoMovieEngineVector3.create(0, height, 0),
      { color },
    );
    builder.rod(
      "luminaire",
      d.head! / 2,
      AutoMovieEngineVector3.create(0, height, 0),
      AutoMovieEngineVector3.create(0, height + d.headHeight!, 0),
      { color: "#f4f1e0" },
    );
    StreetFixtureDraw.shaft(builder, foot, height, diameter);
    return builder.build(d.mass!);
  }

  /**
   * The affordance id `post`: the shaft from the top of its base (`baseHeight`)
   * to the luminaire (`height`), a bar a hand grips in a power grip round the
   * shaft's `diameter`, or a person leans on. Its frame sits on the axis
   * halfway up that run, with `+X` up the shaft and `+Y` along `+Z`; any turn
   * about the shaft is the same grasp.
   */
  export type Affordance = "post";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension =
    | "base"
    | "baseHeight"
    | "diameter"
    | "head"
    | "headHeight"
    | "height"
    | "mass";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }
}
