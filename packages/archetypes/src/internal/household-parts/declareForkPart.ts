import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFork } from "../../models/props/household/AutoMovieArchetypeFork";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { painted } from "../object-parts/painted";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { buttHandle } from "../tool-parts/buttHandle";

type Measure = IObjectPart.Measure;

/** Length and mass of the fork of IKEA's set, a quarter of its pack, metres and kilograms. */
const MADE = { length: 0.19, mass: 0.045 } as const;

/** Estimated sheet, metres, how much of the blade its tines take and a gap by a tine. */
const PLATE = { sheet: 0.002, tines: 0.75, gap: 1 } as const;

/** A steel fork on its butt with its tines upward. */
export function declareForkPart(
  params: AutoMovieArchetypeFork.IPartParams,
  reference: typeof AutoMovieArchetypeFork.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes({ ...reference, ...MADE }, params, [
    params.tineLength,
    params.sheet,
    params.tines,
    params.tineGap,
    params.handle,
  ]);
  const { length, blade, bladeWidth } = size;
  const sheet: Measure = params.sheet ?? PLATE.sheet;
  const tine: Measure = params.tineLength ?? scaled<string>(PLATE.tines, blade);
  const foot: Measure = difference<string>(length, blade);
  const bridge: Measure = difference<string>(blade, tine);
  const count: number = params.tines ?? 4;
  const gap: number = params.tineGap ?? PLATE.gap;
  // The width in tines: every tine and the gaps between them.
  const run = sum<never>(count, scaled<never>(difference<never>(count, 1), gap));
  const offset = scaled<string>({ dimension: "{tine.previous}" }, sum<never>(1, gap));
  const handle = buttHandle(params.handle, {
    end: foot,
    radius: scaled<string>(0.5, size.gripDiameter),
    matter: "steel",
    ...(params.gripLength !== undefined ? { gripLength: params.gripLength } : {}),
  });
  return declareObjectPart({
    kg,
    groups: [{
      index: "tine",
      first: 1,
      count: { name: "tines", value: count, least: 2, reason: "A fork has two tines at least." },
      atFirst: {
        sites: {
          face: {
            at: [0, length, 0],
            surface: { type: "rectangle", width: bladeWidth, depth: sheet },
            matter: "steel",
          },
        },
      },
      each: {
        pieces: dressPieces(
          painted({
            "tine{tine}": boxPiece([scaled<string>(quotient<never>(1, run), bladeWidth), tine, sheet], {
              matter: "steel",
              at: [
                scaled<string>(difference<string>(0.5, quotient<string>(sum<string>(0.5, offset), run)), bladeWidth),
                difference<string>(length, scaled<string>(0.5, tine)),
                0,
              ],
            }),
          }, params.colors?.tines),
          [[/./, JOINERY_DRESSES.board]],
        ),
      },
    }],
    pieces: dressPieces(
      {
        ...painted(
          {
            bridge: boxPiece([bladeWidth, bridge, sheet], {
              matter: "steel",
              at: [0, sum<string>(foot, scaled<string>(0.5, bridge)), 0],
            }),
          },
          params.colors?.tines,
        ),
        ...painted(handle.pieces, params.colors?.handle),
      },
      [
        [/^handle$/, ROUND_DRESSES.contouredGrip],
        [/./, JOINERY_DRESSES.board],
      ],
    ),
    components: handle.components,
    sites: handle.sites,
  });
}
