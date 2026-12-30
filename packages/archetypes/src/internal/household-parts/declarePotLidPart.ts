import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCookingPot } from "../../models/props/household/AutoMovieArchetypeCookingPot";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { painted } from "../object-parts/painted";
import { rodPiece } from "../object-parts/rodPiece";
import { POT_WALL } from "./POT_WALL";

type Measure = IObjectPart.Measure;

/** Estimated thickness of the plate, metres. */
const PLATE: number = 0.0015;

/** The lid of a pot, standing on its lip, with a knob on a stem. */
export function declarePotLidPart(
  params: AutoMovieArchetypeCookingPot.ILidPartParams,
  build: AutoMovieArchetypeCookingPot.ILidBuild,
): IAutoMoviePartAssembly {
  const { knob, slack } = build;
  const matter: IObjectPart.Matter = params.matter ?? "steel";
  const lip: Measure = params.lip ?? build.lip;
  const plate: Measure = params.plate ?? PLATE;
  const radius: Measure = scaled<string>(0.5, params.diameter);
  const outer: Measure = difference<string>(
    radius,
    sum<string>(params.wall ?? POT_WALL.wall, slack),
  );
  const top: Measure = sum<string>(lip, plate);
  const stem: Measure = sum<string>(top, knob.stem);
  const grip: Measure = sum<string>(stem, scaled<never>(0.5, knob.height));
  return declareObjectPart({
    ...(params.kg !== undefined ? { kg: params.kg } : {}),
    pieces: {
      ...painted(
        {
          plate: rodPiece(radius, plate, {
            matter,
            at: [0, sum<string>(lip, scaled<string>(0.5, plate)), 0],
          }),
          lip: rodPiece(outer, lip, {
            matter,
            bore: difference<string>(outer, plate),
            at: [0, scaled<string>(0.5, lip), 0],
          }),
        },
        params.colors?.lid,
      ),
      ...painted(
        {
          stem: rodPiece(scaled<string>(scaled<never>(0.5, knob.neck), knob.diameter), knob.stem, {
            matter: "plastic",
            at: [0, sum<string>(top, scaled<never>(0.5, knob.stem)), 0],
          }),
          knob: rodPiece(scaled<string>(0.5, knob.diameter), knob.height, {
            matter: "plastic",
            at: [0, grip, 0],
          }),
        },
        params.colors?.knob,
      ),
    },
    sites: {
      lidGrip: bodyGrip([0, grip, 0], "y+z", knob.height, scaled<string>(0.5, knob.diameter), {
        matter: "plastic",
      }),
      seat: {
        at: [0, lip, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius },
        matter,
      },
    },
  });
}
