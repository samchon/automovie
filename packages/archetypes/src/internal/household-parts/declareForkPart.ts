import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFork } from "../../models/props/household/AutoMovieArchetypeFork";
import { builtCount } from "../authored-measures/builtCount";
import { difference } from "../authored-measures/difference";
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
  const stated: number = params.tines ?? 4;
  const count: number = builtCount(stated, 2);
  const gap: number = params.tineGap ?? PLATE.gap;
  // The width in tines: every tine and the gaps between them.
  const run: number = count + (count - 1) * gap;
  const tines: Record<string, IObjectPart.IPiece> = {};
  for (let index: number = 0; index < count; ++index)
    tines[`tine${index + 1}`] = boxPiece([scaled<string>(1 / run, bladeWidth), tine, sheet], {
      matter: "steel",
      at: [
        scaled<string>(0.5 - (0.5 + index * (1 + gap)) / run, bladeWidth),
        difference<string>(length, scaled<string>(0.5, tine)),
        0,
      ],
    });
  const handle = buttHandle(params.handle, {
    end: foot,
    radius: scaled<string>(0.5, size.gripDiameter),
    matter: "steel",
    ...(params.gripLength !== undefined ? { gripLength: params.gripLength } : {}),
  });
  return declareObjectPart({
    kg,
    counts: { tines: { count: stated, least: 2, reason: "A fork has two tines at least." } },
    pieces: dressPieces(
      {
        ...painted(
          {
            bridge: boxPiece([bladeWidth, bridge, sheet], {
              matter: "steel",
              at: [0, sum<string>(foot, scaled<string>(0.5, bridge)), 0],
            }),
            ...tines,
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
    sites: {
      face: {
        at: [0, length, 0],
        surface: { type: "rectangle", width: bladeWidth, depth: sheet },
        matter: "steel",
      },
      ...handle.sites,
    },
  });
}
