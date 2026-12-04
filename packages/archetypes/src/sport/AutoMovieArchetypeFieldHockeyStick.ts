import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStick } from "./AutoMovieArchetypeStick";
import { StickBuild } from "../internal/sport-implements/StickBuild";

/** Canonical producer and authoring contract for FieldHockeyStick. */
export namespace AutoMovieArchetypeFieldHockeyStick {
  /**
   * A field hockey stick with a flat head face and round shaft grip.
   *
   * The head sits on the ground at the origin. The shaft points up and the
   * playing face points +Z.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands.
   * @param seed The seed for free dimensions. The band midpoints apply without
   *   a seed.
   * @returns The model with its named contacts in its local frame.
   * @throws {AutoMovieArchetypeRefusal} When a supplied dimension or choice
   *   cannot be realized.
   */
  export function create(
    params: AutoMovieArchetypeFieldHockeyStick.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeFieldHockeyStick.Affordance,
    AutoMovieArchetypeFieldHockeyStick.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof StickBuild.draw<AutoMovieArchetypeFieldHockeyStick.Affordance>
    > = StickBuild.draw("fieldHockey", params, seed);
    const length: number = d.length!;
    const head: number = d.head!;
    const width: number = d.width!;

    const color: string = "#2b5797";
    const toeDepth: number = width / 2;
    builder.box(
      "head",
      AutoMovieEngineVector3.create(TOE, toeDepth, width),
      AutoMovieEngineVector3.create(TOE / 4, toeDepth / 2, 0),
      {
        color,
      },
    );
    builder.box(
      "toe",
      AutoMovieEngineVector3.create(toeDepth, head / 2, width),
      AutoMovieEngineVector3.create((3 * TOE) / 4 - toeDepth / 2, head / 4, 0),
      {
        color,
      },
    );
    builder.rod(
      "heel",
      width / 2,
      AutoMovieEngineVector3.create(0, toeDepth, 0),
      AutoMovieEngineVector3.create(0, head, 0),
      {
        color,
      },
    );
    builder.rod(
      "shaft",
      width / 2,
      AutoMovieEngineVector3.create(0, head, 0),
      AutoMovieEngineVector3.create(0, length, 0),
      {
        color,
      },
    );
    const face: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      TOE / 4,
      toeDepth / 2,
      width / 2,
    );
    StickBuild.contacts(builder, length, head, face, TOE, "round", width);
    return builder.build(d.mass!);
  }
  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "head" | "length" | "mass" | "width";

  /**
   * The affordance ids:
   *
   * - `blade`: the flat playing face of the head on `+Z`, where the stick meets
   *   the ball. Its frame sits 2.5 cm along `+X` from the heel, halfway up the
   *   head's foot, with `+Y` out of the face along `+Z` and `+X` along the toe.
   *   The contact is the 0.1 m toe long across and the head's height (`head`)
   *   deep.
   * - `grip`: the whole round shaft above the head, held by both hands. Its frame
   *   sits on the shaft's axis at the shaft's middle, with `+X` up the shaft
   *   and `+Y` toward `+Z`, the face's side. The hands close round the shaft's
   *   diameter (`width`), and any turn about it is the same grasp.
   */
  export type Affordance = "blade" | "grip";

  /** The identifier and overrides available within this profile. */
  export type IParams = Pick<
    AutoMovieArchetypeStick.IParams,
    "id" | "length" | "head" | "width" | "mass"
  >;
}

/*
 * The retained field hockey toe length along X, metres. A shape estimate.
 */
const TOE: number = 0.1;
