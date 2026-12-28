import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageCasing } from "../../models/weapons/AutoMovieArchetypeStageCasing";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { turnedPiece } from "../object-parts/turnedPiece";
import { STAGE_CASING } from "../stage-prop-geometry/STAGE_CASING";
import { STAGE_CASING_DRESS } from "../stage-prop-geometry/STAGE_CASING_DRESS";
import { STAGE_CASING_REFERENCE } from "../stage-prop-geometry/STAGE_CASING_REFERENCE";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Cartridge brass, kg/m³. A contact takes it for steel, the nearest metal. */
const BRASS = { matter: "steel", kgPerM3: 8530 } as const;

/** An empty casing upright on its rim at the origin, its mouth open on top. */
export function declareCasingPart(
  params: AutoMovieArchetypeStageCasing.IPartParams,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes({ ...STAGE_CASING, ...STAGE_CASING_REFERENCE }, params);
  const { length, lip, head, wall, grooveLength: step } = size;
  const rim: Measure = times(0.5, size.diameter);
  const groove: Measure = times(0.5, size.groove);
  const base: Measure = times(0.5, size.base);
  const shoulder: Measure = times(0.5, size.shoulder);
  const neck: Measure = times(0.5, size.neck);
  const open: Measure = less(length, size.neckLength);
  const top: Measure = less(open, size.shoulderLength);
  const ring = (y: Measure, radius: Measure) => ({ y, radius, bore: less(radius, wall) });
  const pieces: Readonly<Record<string, IObjectPart.IPiece>> = {
    rim: turnedPiece(
      [
        { y: 0, radius: rim },
        { y: lip, radius: rim },
      ],
      BRASS,
    ),
    head: turnedPiece(
      [
        { y: lip, radius: groove },
        { y: plus(lip, step), radius: groove },
        { y: plus(lip, times(2, step)), radius: base },
        { y: head, radius: base },
      ],
      BRASS,
    ),
    body: turnedPiece(
      [ring(head, base), ring(top, shoulder), ring(open, neck), ring(length, neck)],
      BRASS,
    ),
  };
  return declareObjectPart({
    ...(kg !== undefined ? { kg } : {}),
    pieces: dressPieces(pieces, STAGE_CASING_DRESS),
    sites: {
      grip: {
        ...bodyGrip([0, times(0.5, plus(lip, top)), 0], "y+z", less(top, lip), base, {
          matter: BRASS.matter,
        }),
        holds: { turnX: { type: "open" } },
      },
      mouth: { at: [0, length, 0], surface: { type: "round", radius: less(neck, wall) } },
    },
  });
}
