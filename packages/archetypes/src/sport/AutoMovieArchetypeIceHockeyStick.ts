import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStick } from "./AutoMovieArchetypeStick";
import { StickBuild } from "../internal/sport-implements/StickBuild";

/** Canonical producer and authoring contract for IceHockeyStick. */
export namespace AutoMovieArchetypeIceHockeyStick {
  /**
   * An ice hockey stick with a blade face and a two-hand shaft grip.
   *
   * The blade extends along +X from the heel at the model origin. Its striking
   * face points +Z.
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
    params: AutoMovieArchetypeIceHockeyStick.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeIceHockeyStick.Affordance,
    AutoMovieArchetypeIceHockeyStick.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof StickBuild.draw<AutoMovieArchetypeIceHockeyStick.Affordance>
    > = StickBuild.draw("iceHockey", params, seed);
    const length: number = d.length!;
    const head: number = d.head!;
    const width: number = d.width!;
    const depth: number = d.depth!;

    builder.box(
      "blade",
      AutoMovieEngineVector3.create(d.reach!, head, BLADE),
      AutoMovieEngineVector3.create(d.reach! / 2, head / 2, 0),
      {
        color: "#1d1d1d",
      },
    );
    builder.box(
      "shaft",
      AutoMovieEngineVector3.create(width, length - head, depth),
      AutoMovieEngineVector3.create(0, (length + head) / 2, 0),
      {
        color: "#d8d8d8",
      },
    );
    const face: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      d.reach! / 2,
      head / 2,
      BLADE / 2,
    );
    const faceWidth: number = d.reach!;
    StickBuild.contacts(builder, length, head, face, faceWidth, "half", depth);
    return builder.build(d.mass!);
  }
  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "depth"
    | "head"
    | "length"
    | "mass"
    | "reach"
    | "width";

  /**
   * The affordance ids:
   *
   * - `blade`: the middle of the blade's `+Z` striking face, where the stick
   *   meets the puck. Its `+Y` points out of the face along `+Z` and its `+X`
   *   along the blade away from the heel. The contact is the blade's length
   *   (`reach`) across and its height (`head`) deep.
   * - `grip`: the whole rectangular shaft above the blade, held by both hands.
   *   Its frame sits on the shaft's axis at the shaft's middle, with `+X` up
   *   the shaft and `+Y` toward `+Z`, the face's side. The hands pinch the
   *   shaft's depth (`depth`), and its two flat faces make the grasp repeat
   *   after half a turn.
   */
  export type Affordance = "blade" | "grip";

  /** The identifier and overrides available within this profile. */
  export type IParams = Pick<
    AutoMovieArchetypeStick.IParams,
    "id" | "length" | "head" | "width" | "depth" | "reach" | "mass"
  >;
}

/*
 * The retained ice hockey blade thickness, metres. A shape estimate.
 */
const BLADE: number = 0.015;
