import { INHALER_PUBLIC_REFERENCE } from "./INHALER_PUBLIC_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeInhaler } from "../../../../templates/props/AutoMovieArchetypeInhaler";
import { roundGrip } from "../aid-parts/roundGrip";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { INHALER_BUILD } from "./INHALER_BUILD";
import { INHALER_COLORS } from "./INHALER_COLORS";
import { INHALER_DRESS } from "./INHALER_DRESS";
import { inhalerFits } from "./inhalerFits";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A pressurized metered-dose inhaler standing on its foot with its mouthpiece toward `+Z`. */
export function declareInhalerPart(
  params: AutoMovieArchetypeInhaler.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeInhaler.REFERENCE = INHALER_PUBLIC_REFERENCE;
  const { size, kg } = ownSizes(
    reference,
    params,
    [params.build],
  );
  const build = { ...INHALER_BUILD, ...params.build };
  const colors = { ...INHALER_COLORS, ...params.colors };
  const { height, reach, width, travel } = size;

  const half: Measure = times(0.5, width);
  const wall: Measure = times(build.wall, width);
  const sleeveH: Measure = times(build.sleeve, height);
  const sleeveBody: Measure = less(sleeveH, wall);
  const canisterR: Measure = times(build.canister, half);
  const lip: Measure = times(build.mouthpiece.wide, half);
  const mouthY: Measure = plus(lip, times(build.mouthpiece.above, width));
  const mouthLen: Measure = less(reach, plus(half, canisterR));
  const low: Measure = plus(wall, travel);
  const canH: Measure = less(height, low);

  const assembly = declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        foot: rodPiece(half, wall, {
          matter: "plastic",
          color: colors.sleeve,
          at: [0, times(0.5, wall), 0],
        }),
        sleeve: rodPiece(half, sleeveBody, {
          bore: less(half, wall),
          matter: "plastic",
          color: colors.sleeve,
          at: [0, plus(wall, times(0.5, sleeveBody)), 0],
        }),
        mouthpiece: rodPiece(lip, mouthLen, {
          bore: less(lip, wall),
          matter: "plastic",
          color: colors.sleeve,
          at: [0, mouthY, plus(canisterR, times(0.5, mouthLen))],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
        canister: rodPiece(canisterR, canH, {
          matter: "aluminium",
          color: colors.canister,
          at: [0, plus(low, times(0.5, canH)), 0],
          on: "canister",
        }),
      },
      INHALER_DRESS,
    ),
    moves: {
      canister: {
        type: "slide",
        at: [0, height, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        range: [0, travel],
      },
    },
    sites: {
      canister: {
        on: "canister",
        at: [0, height, 0],
        surface: { type: "round", radius: canisterR },
        matter: "aluminium",
      },
      mouthpiece: {
        at: [0, mouthY, less(reach, half)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: lip },
        matter: "plastic",
      },
      rest: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: half },
        matter: "plastic",
      },
      grip: roundGrip(
        [0, plus(wall, times(0.5, sleeveBody)), 0],
        "y-z",
        sleeveBody,
        half,
        { matter: "plastic" },
      ),
    },
  });
  const units = { height: "m", reach: "m", width: "m", travel: "m" } as const;
  const root = assembly.uses[assembly.base]!;
  return AutoMovieArchetypePart.assemble({
    ...assembly,
    uses: {
      ...assembly.uses,
      [assembly.base]: AutoMovieArchetypePart.use(root.part, {
        ...root,
        draw: {
          family: "inhaler",
          units,
          limits: authoredLimits(units, {
            height: "The canister stands above the foot.",
            reach: "The mouthpiece projects beyond the sleeve.",
            width: "The sleeve has a diameter.",
            travel: "The canister has a stroke.",
          }),
          constraints: inhalerFits(build),
        },
        bindings: { height, reach, width, travel },
      }),
    },
  });
}
