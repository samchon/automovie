import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeClub } from "../weapons/AutoMovieArchetypeClub";
import { ClubBuild } from "../weapons/internal/ClubBuild";

/** Canonical producer and authoring contract for BaseballBat. */
export namespace AutoMovieArchetypeBaseballBat {
  /**
   * A wooden baseball bat with its own grip and barrel contact.
   *
   * The model stands along +Y on its knob. The strike contact faces +Z on the
   * barrel.
   *
   * @param params The identifier, measured bat profile, and any free diameters
   *   set within their bands.
   * @param seed The seed selects an unspecified profile and draws free
   *   dimensions. Without a seed, it uses the first profile and band
   *   midpoints.
   * @returns The model with its named contacts in its local frame.
   * @throws {AutoMovieArchetypeRefusal} When a supplied dimension or choice
   *   cannot be realized.
   */
  export function create(
    params: AutoMovieArchetypeBaseballBat.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeBaseballBat.Affordance,
    AutoMovieArchetypeBaseballBat.Dimension
  > {
    const { builder, d }: ReturnType<typeof ClubBuild.draw> = ClubBuild.draw(
      "bat",
      params,
      seed,
      "baseball bat",
      "wood",
    );
    const length: number = d.length!;
    const thick: number = d.diameter! / 2;

    const wood: string = "#c9a36b";
    function rod(id: string, radius: number, from: number, to: number): void {
      builder.rod(
        id,
        radius,
        AutoMovieEngineVector3.create(0, from, 0),
        AutoMovieEngineVector3.create(0, to, 0),
        {
          color: wood,
        },
      );
    }

    const slim: number = d.handleDiameter! / 2;
    const handle: number = 0.3 * length;
    const barrel: number = length - AutoMovieArchetypeClub.BARREL;
    const step: number = (barrel - handle) / 3;
    rod(
      "knob",
      AutoMovieArchetypeClub.KNOB / 2,
      0,
      AutoMovieArchetypeClub.KNOB_LENGTH,
    );
    rod("handle", slim, AutoMovieArchetypeClub.KNOB_LENGTH, handle);
    for (let k: number = 0; k < 3; k++)
      rod(
        `taper-${k + 1}`,
        slim + ((thick - slim) * (k + 1)) / 4,
        handle + k * step,
        handle + (k + 1) * step,
      );
    rod("barrel", thick, barrel, length);

    // The grasp begins at the top of the knob and ends before the first taper step.
    const span: number = Math.min(
      AutoMovieArchetypeClub.HANDS,
      handle - AutoMovieArchetypeClub.KNOB_LENGTH,
    );
    const middle: number = AutoMovieArchetypeClub.KNOB_LENGTH + span / 2;
    ClubBuild.contacts(builder, length, thick, slim, middle, span, "two-hand");
    return builder.build(d.mass!);
  }
  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "diameter" | "handleDiameter" | "length" | "mass";

  /**
   * The affordance ids:
   *
   * - `grip`: the run of the slender handle that both hands take, one above the
   *   other, in a two-hand power grip. The run starts at the top of the knob
   *   and is 0.25 m long, or ends where the handle starts to taper when the
   *   handle is shorter. Its frame sits on the bat's axis at the run's middle,
   *   with `+X` along the bat toward the barrel and `+Y` toward `-Z`, the side
   *   the hands close from. The handle is round, so any turn about it is the
   *   same grasp.
   * - `strike`: the barrel's sweet spot, 5.5 in (0.14 m) below the bat's tip on
   *   the barrel's `+Z` surface, where a swing meets the ball. Its `+Y` points
   *   out of the barrel along `+Z` and its `+X` along the model's `+X`.
   */
  export type Affordance = "grip" | "strike";

  /**
   * The four measured maple bats, each fixing its length and mass:
   *
   * - `s154`: 35.2 in, 33.9 oz; the default.
   * - `s155`: 35.1 in, 34 oz.
   * - `t153`: 35.2 in, 34 oz.
   * - `t156`: 35.1 in, 34.5 oz.
   */
  export type Model = "s154" | "s155" | "t153" | "t156";

  /** The identifier, recorded model choice and adjustable dimensions. */
  export interface IParams extends Pick<
    AutoMovieArchetypeClub.IParams,
    "id" | "diameter" | "handleDiameter"
  > {
    /**
     * A recorded profile. Omission uses the seed or the first profile without a
     * seed.
     */
    model?: Model;
  }
}
