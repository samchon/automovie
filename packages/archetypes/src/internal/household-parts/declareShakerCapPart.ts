import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SHAKER_COLOR } from "../bar-hospitality/SHAKER_COLOR";
import { turnedWall } from "../detail-forms/turnedWall";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** Shares of the crown's rise, each with its share of the way in. */
const CROWN = [[0, 0], [0.4, 0.083], [0.65, 0.24], [0.9, 0.564]] as const;

/** A shaker's hollow cap standing on its open rim. */
export function declareShakerCapPart(
  params: AutoMovieArchetypeBarHospitality.IShakerCapPartParams,
  reference: AutoMovieArchetypeBarHospitality.IReference["shakerCap"],
  stock: AutoMovieArchetypeBarHospitality.IShakerCapBuild,
): IAutoMoviePartAssembly {
  const build = { ...stock, ...params.build };
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { capHeight: height, wallThickness: wall } = size;
  const neck: Measure = scaled<string>(0.5, size.neckDiameter);
  const radius: Measure = sum<string>(neck, wall);
  const crown: Measure = scaled<string>(build.crown, radius);
  const under: Measure = difference<string>(height, wall);
  const held: Measure = scaled<string>(build.straight, height);
  const steel = { matter: "steel", color: params.color ?? SHAKER_COLOR } as const;
  return declareObjectPart({
    kg,
    pieces: {
      wall: {
        ...turnedPiece(
          [
            { y: 0, radius, bore: neck },
            { y: held, radius, bore: neck },
            { y: under, radius: crown, bore: difference<string>(crown, wall) },
          ],
          steel,
        ),
        // The crown turns in as a quarter of an ellipse.
        drawing: turnedWall<string>({
          foot: radius,
          rim: crown,
          wall,
          height: under,
          rows: [[0, 0], ...CROWN.map(([at, share]) =>
            [
              sum<never>(build.straight, scaled<never>(difference<never>(1, build.straight), at)),
              share,
            ] as const)],
        }),
      },
      top: rodPiece(crown, wall, {
        ...steel,
        at: [0, difference<string>(height, scaled<string>(0.5, wall)), 0],
      }),
    },
    sites: {
      grip: bodyGrip([0, scaled<string>(0.5, held), 0], "y+z", held, radius, { matter: "steel" }),
      seat: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: {
          type: "round",
          radius: sum<string>(neck, scaled<string>(0.5, wall)),
          thickness: wall,
        },
        matter: "steel",
      },
    },
  });
}
