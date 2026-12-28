import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLadle } from "../../models/props/household/AutoMovieArchetypeLadle";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { painted } from "../object-parts/painted";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { cutleryBowl } from "./cutleryBowl";

type Measure = IObjectPart.Measure;

/** Length, span of the bowl and mass of IKEA's ladle, metres and kilograms. */
const MADE = { length: 0.32, bowl: 0.09, mass: 0.218 } as const;

/**
 * Estimated sheet and hold, metres, the depth of the bowl by its span and the hook's radius by
 * the handle's diameter.
 */
const SHARES = { sheet: 0.002, hold: 0.12, depth: 0.5, hook: 1.25 } as const;

/** Half a side of an octagon, of its half width. */
const OCTAGON: number = Math.SQRT2 - 1;

/** A steel ladle on its hook, whose hollow bowl opens toward `+Z` at the upper end. */
export function declareLadlePart(
  params: AutoMovieArchetypeLadle.IPartParams,
  reference: typeof AutoMovieArchetypeLadle.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes({ ...reference, ...MADE }, params, [
    params.bowlDepth,
    params.sheet,
    params.hook,
  ]);
  const wire: Measure = scaled<string>(0.5, size.gripDiameter);
  const hook: Measure = params.hook ?? scaled<string>(SHARES.hook, size.gripDiameter);
  const start: Measure = sum<string>(hook, wire);
  const end: Measure = difference<string>(size.length, size.bowl);
  const shaft: Measure = difference<string>(end, start);
  const held: Measure = {
    operator: "min",
    left: shaft,
    right: params.gripLength ?? SHARES.hold,
  };
  const radius: Measure = scaled<string>(0.5, size.bowl);
  const bowl = cutleryBowl(difference<string>(size.length, radius), {
    radius,
    depth: params.bowlDepth ?? scaled<string>(SHARES.depth, size.bowl),
    sheet: params.sheet ?? SHARES.sheet,
  });
  // The wire of the hook has eight flat sides, as wide and as high as the handle.
  const station = (up: number, out: number) => ({
    y: scaled<string>(up, wire),
    radius: sum<string>(hook, scaled<string>(out, wire)),
    bore: difference<string>(hook, scaled<string>(out, wire)),
  });
  return declareObjectPart({
    kg,
    pieces: {
      ...painted({ bowl: bowl.piece }, params.colors?.bowl),
      ...painted(
        {
          handle: rodPiece(wire, shaft, {
            matter: "steel",
            at: [0, sum<string>(start, scaled<string>(0.5, shaft)), 0],
            drawing: ROUND_DRESSES.contouredGrip,
          }),
          // Half a turn from the handle's end round to behind it.
          hook: turnedPiece(
            [station(-1, OCTAGON), station(-OCTAGON, 1), station(OCTAGON, 1), station(1, OCTAGON)],
            {
              matter: "steel",
              at: [0, start, scaled<string>(-1, hook)],
              turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
              arc: { from: -90, to: 90 },
            },
          ),
        },
        params.colors?.handle,
      ),
    },
    sites: {
      face: bowl.face,
      grip: bodyGrip(
        [0, difference<string>(end, scaled<string>(0.5, held)), 0],
        "y-z",
        held,
        wire,
        { matter: "steel" },
      ),
      hook: {
        at: [0, wire, scaled<string>(-1, hook)],
        surface: { type: "span", length: size.gripDiameter, radius: wire },
        matter: "steel",
      },
    },
  });
}
