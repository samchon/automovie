import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePendantLamp } from "../../models/props/household/AutoMovieArchetypePendantLamp";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { LIGHT_COLORS } from "../practical-lighting/LIGHT_COLORS";

type Measure = IObjectPart.Measure;

/** Estimated farthest swing to each side, degrees. */
const SWAY: number = 45;

/** The rim that two fingers take, by the height of the shade; estimated. */
const HELD: number = 0.1;

/** A shade mouth down on its cord, which swings as one piece about its hook at the origin. */
export function declarePendantLampPart(
  params: AutoMovieArchetypePendantLamp.IPartParams,
  sizes: typeof AutoMovieArchetypePendantLamp.SIZES,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(sizes, params);
  const { cord, height, wall } = size;
  const colors = { ...LIGHT_COLORS.pendant, ...params.colors };
  const shade: Measure = scaled<string>(0.5, size.shade);
  const inside: Measure = difference<string>(shade, wall);
  const mouth: Measure = scaled<string>(-1, sum<string>(cord, height));
  const held: Measure = scaled<string>(HELD, height);
  const sway: Measure = params.sway ?? SWAY;
  const range = [scaled<string>(-1, sway), sway] as const;
  const on: string = "swingSide";
  return declareObjectPart({
    kg,
    pieces: {
      cord: rodPiece(scaled<string>(0.5, size.wire), cord, {
        matter: "plastic",
        color: colors.cord,
        on,
        at: [0, scaled<string>(-0.5, cord), 0],
        drawing: ROUND_DRESSES.bar,
      }),
      shade: rodPiece(shade, height, {
        matter: "aluminium",
        color: colors.shade,
        bore: inside,
        on,
        at: [0, scaled<string>(-1, sum<string>(cord, scaled<string>(0.5, height))), 0],
        drawing: ROUND_DRESSES.easedRing,
      }),
      lid: rodPiece(inside, wall, {
        matter: "aluminium",
        color: colors.shade,
        on,
        at: [0, scaled<string>(-1, sum<string>(cord, scaled<string>(0.5, wall))), 0],
        drawing: FIXTURE_DRESSES.disc,
      }),
    },
    moves: {
      swing: { type: "hinge", range, turn: OBJECT_TURNS.Y_TO_POS_X },
      swingSide: { type: "hinge", range, turn: OBJECT_TURNS.Y_TO_POS_Z, on: "swing" },
    },
    sites: {
      hook: { surface: { type: "point" } },
      grip: bodyGrip(
        [
          difference<string>(scaled<string>(0.5, wall), shade),
          sum<string>(mouth, scaled<string>(0.5, held)),
          0,
        ],
        "y-x",
        held,
        scaled<string>(0.5, wall),
        { matter: "aluminium", on },
      ),
      light: {
        at: [0, scaled<string>(-1, sum<string>(cord, wall)), 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        on,
      },
    },
  });
}
