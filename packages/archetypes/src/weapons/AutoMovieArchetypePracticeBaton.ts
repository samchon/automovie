import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeClub } from "./AutoMovieArchetypeClub";
import { ClubBuild } from "../internal/stage-prop-geometry/ClubBuild";

/** Public operations for Auto Movie Archetype Practice Baton. */
export namespace AutoMovieArchetypePracticeBaton {
  /**
   * An inert straight practice baton for film staging.
   *
   * The digital prop stands on its butt along +Y. The saved grip and contact
   * frames remain available to existing takes.
   *
   * @param params The identifier, existing display profile and any free
   *   dimensions set within their bands.
   * @param seed The seed selects an unspecified profile and draws free
   *   dimensions. Without a seed, it uses the first profile and band
   *   midpoints.
   * @returns The model with its named contacts in its local frame.
   * @throws {AutoMovieArchetypeRefusal} When a supplied dimension or choice
   *   cannot be realized.
   */
  export function create(
    params: AutoMovieArchetypePracticeBaton.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypePracticeBaton.Affordance,
    AutoMovieArchetypePracticeBaton.Dimension
  > {
    const { builder, d }: ReturnType<typeof ClubBuild.draw> = ClubBuild.draw(
      "baton",
      params,
      seed,
      "baton",
      "plastic",
    );
    const length: number = d.length!;
    const thick: number = d.diameter! / 2;

    builder.rod(
      "shaft",
      thick,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, length, 0),
      { color: "#2c2f33" },
    );
    ClubBuild.contacts(builder, length, thick, thick, 0.08, 0.12, "power");
    return builder.build(d.mass!);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "diameter" | "length" | "mass";

  /**
   * The affordance ids. The baton stands on its butt along `+Y`:
   *
   * - `grip`: the 0.12 m run near the butt that one hand holds in a power grip
   *   round the baton's `diameter`, framed on the axis 8 cm up with `+X` along
   *   the baton and `+Y` toward `-Z`, the side the hand closes from; any turn
   *   about it is the same grasp.
   * - `strike`: the striking place on the `+Z` surface 5.5 in (0.14 m) below the
   *   tip, its `+Y` out along `+Z`, where a blow lands.
   */
  export type Affordance = "grip" | "strike";

  /**
   * The recorded practice batons, each fixing its length:
   *
   * - `mp24`: a 24 in baton; the default.
   * - `mp26`: a 26 in baton.
   */
  export type Model = "mp24" | "mp26";

  /** The identifier, recorded model choice and adjustable dimensions. */
  export interface IParams extends Pick<
    AutoMovieArchetypeClub.IParams,
    "id" | "diameter" | "mass"
  > {
    /**
     * A recorded profile. Omission uses the seed or the first profile without a
     * seed.
     */
    model?: Model;
  }
}
