import { DIE_REFERENCE } from "./DIE_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDie } from "../../../../templates/props/AutoMovieArchetypeDie";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { circleOutline } from "../device-parts/circleOutline";
import { DIE } from "../handheld-accessories/DIE";
import { DIE_COLORS } from "../handheld-accessories/DIE_COLORS";
import { DIE_FACES } from "../handheld-accessories/DIE_FACES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { printPiece } from "./printPiece";
import { stackSites } from "./stackSites";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/** A six-sided plastic die resting on its six, with its pips printed on every side. */
export function declareDiePart(
  params: AutoMovieArchetypeDie.IPartParams = {},
): IAutoMoviePartAssembly {
  const { mass }: Pick<AutoMovieArchetypeDie.IParams, "mass"> = DIE_REFERENCE;
  const { size, kg } = ownSizes({ side: DIE.side, mass }, params);
  const { side } = size;
  const half: Measure = times(0.5, side);
  const edge: Measure = params.edge ?? times(DIE.edge, side);
  const pip: Measure = times(0.5, params.pip ?? times(DIE.pip, side));
  const spacing: Measure = params.pipSpacing ?? times(DIE.pipSpacing, side);
  const colors = { ...DIE_COLORS, ...params.colors };
  /** The middle of each side. */
  const middles: Readonly<Record<(typeof DIE_FACES)[number]["side"], IObjectPart.Point>> = {
    top: [0, side, 0],
    underside: [0, 0, 0],
    front: [0, half, half],
    back: [0, half, times(-1, half)],
    left: [half, half, 0],
    right: [times(-1, half), half, 0],
  };
  const pieces: Record<string, IObjectPart.IPiece> = {
    cube: boxPiece([side, side, side], {
      matter: "plastic",
      kgPerM3: MATERIAL_DENSITIES.acrylic,
      color: colors.body,
      at: [0, half, 0],
      slab: { along: "y", corner: edge, round: edge },
    }),
  };
  for (const { side: face, number, pips } of DIE_FACES)
    pips.forEach(([across, up], index) => {
      pieces[`pip${number}At${index + 1}`] = printPiece(
        face,
        middles[face],
        circleOutline(pip, { x: times(across, spacing), y: times(up, spacing) }),
        colors.pips,
      );
    });
  return declareObjectPart({
    kg,
    pieces,
    ports: { top: { at: [0, side, 0] } },
    sites: stackSites(side, { type: "rectangle", width: side, depth: side }, {
      ...bodyGrip([0, half, 0], "y+z", plus(side, times(-2, edge)), half, {}),
      matter: "plastic",
    }),
  });
}
