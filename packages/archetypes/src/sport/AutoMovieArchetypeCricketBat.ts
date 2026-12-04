import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStick } from "./AutoMovieArchetypeStick";
import { StickBuild } from "../internal/sport-implements/StickBuild";

/** Canonical producer and authoring contract for CricketBat. */
export namespace AutoMovieArchetypeCricketBat {
  /**
   * A cricket bat with a flat blade and two-hand handle grip.
   *
   * The bat stands on its toe with the handle along +Y and the blade face
   * toward +Z.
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
    params: AutoMovieArchetypeCricketBat.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCricketBat.Affordance,
    AutoMovieArchetypeCricketBat.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof StickBuild.draw<AutoMovieArchetypeCricketBat.Affordance>
    > = StickBuild.draw("cricketBat", params, seed);
    const length: number = d.length!;
    const head: number = d.head!;
    const width: number = d.width!;
    const depth: number = d.depth!;

    builder.box(
      "blade",
      AutoMovieEngineVector3.create(width, head, depth),
      AutoMovieEngineVector3.create(0, head / 2, 0),
      {
        color: "#e8d3a1",
      },
    );
    builder.rod(
      "handle",
      HANDLE / 2,
      AutoMovieEngineVector3.create(0, head, 0),
      AutoMovieEngineVector3.create(0, length, 0),
      {
        color: "#1d1d1d",
      },
    );
    const face: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      head / 2,
      depth / 2,
    );
    const faceWidth: number = width;
    StickBuild.contacts(builder, length, head, face, faceWidth, "round");
    return builder.build(d.mass!);
  }
  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "depth" | "head" | "length" | "mass" | "width";

  /**
   * The affordance ids:
   *
   * - `blade`: the middle of the blade's flat `+Z` face, where a stroke meets the
   *   ball. Its `+Y` points out of the face along `+Z` and its `+X` across the
   *   blade along the model's `+X`. The contact is the blade's width across and
   *   the blade's length (`head`) from toe to shoulder.
   * - `grip`: the whole round handle from the blade's shoulder to the handle's
   *   top, held by both hands. Its frame sits on the handle's axis at the run's
   *   middle, with `+X` up the handle and `+Y` toward `+Z`, the face's side.
   *   The handle is round, so any turn about it is the same grasp.
   */
  export type Affordance = "blade" | "grip";

  /** The identifier and overrides available within this profile. */
  export type IParams = Pick<
    AutoMovieArchetypeStick.IParams,
    "id" | "length" | "head" | "width" | "depth" | "mass"
  >;
}

/*
 * The retained cricket handle diameter, metres. A shape estimate.
 */
const HANDLE: number = 0.035;
