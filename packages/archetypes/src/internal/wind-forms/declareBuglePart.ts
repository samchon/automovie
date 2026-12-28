import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBugle } from "../../models/music/AutoMovieArchetypeBugle";
import { MEASURE } from "../authored-measures/MEASURE";
import { BUGLE_BUILD } from "../instrument-construction/BUGLE_BUILD";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { axisTurn } from "./axisTurn";
import { bellPiece } from "./bellPiece";
import { bowPiece } from "./bowPiece";
import { cupPiece } from "./cupPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Brass, kg/m³. The reference mass also holds what is not declared, such as a second coil of the
 * tube, its braces and its guards, so the density stands over that of brass. With it the reference
 * bugle has its reference mass.
 */
const BRASS = { matter: "steel", kgPerM3: 14200 } as const;

/**
 * A bugle lying on its side, its tube folded in one plane at the height of the bell's middle: from
 * the mouthpiece forward on `+Z`, round the front bend, back beside the bell's run and round the
 * back bend into that run and the bell.
 */
export function declareBuglePart(
  params: AutoMovieArchetypeBugle.IPartParams,
  reference: typeof AutoMovieArchetypeBugle.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { bell, flare, length, tube } = size;
  const build: AutoMovieArchetypeBugle.IBuild = { ...BUGLE_BUILD, ...params.build };
  const { bore, fold, mouthpiece } = build;
  const outer: Measure = times(0.5, tube);
  const inner: Measure = times(bore, outer);
  const rim: Measure = times(0.5, bell);
  const front: Measure = times(0.5, length);
  const back: Measure = times(-0.5, length);
  const throat: Measure = less(front, flare);
  // The mouthpiece's run lies on `+Z`, the bell's on `-Z` and the one folded back between them.
  const bellZ: Measure = times(-1, rim);
  const foldZ: Measure = times(fold - 0.5, bell);
  const backBend: Measure = times(fold / 2, bell);
  const frontBend: Measure = times((1 - fold) / 2, bell);
  // Both bends stay between the mouthpiece's rim and the bell's throat.
  const backX: Measure = plus(back, backBend, outer);
  const frontX: Measure = less(throat, plus(frontBend, outer));
  const cup: Measure = times(mouthpiece.length, tube);
  const lipX: Measure = plus(back, cup);
  const run = (z: Measure, from: Measure, to: Measure): IObjectPart.IPiece =>
    rodPiece(outer, less(to, from), {
      ...BRASS,
      bore: inner,
      at: [times(0.5, plus(from, to)), rim, z],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    });
  /** A bend from one run toward the bell's side into the next one. */
  const bend = (radius: Measure, x: Measure, z: Measure, ahead: 1 | -1): IObjectPart.IPiece =>
    bowPiece(
      { radius, tube: outer, bore, half: true },
      { ...BRASS, at: [x, rim, z], turn: axisTurn([0, 0, -1], [0, ahead, 0]), ferrules: true },
    );
  const cupAt = (up: number, wide: number, hole: Measure) => ({
    y: times(up, cup),
    radius: times(wide, outer),
    bore: hole,
  });
  const throatBore: Measure = times(mouthpiece.bore, outer);
  return declareObjectPart({
    kg,
    pieces: {
      runUpper: run(rim, lipX, frontX),
      bendFront: bend(frontBend, frontX, rim, 1),
      runMiddle: run(foldZ, backX, frontX),
      bendBack: bend(backBend, backX, foldZ, -1),
      runLower: run(bellZ, backX, throat),
      bell: bellPiece(
        { foot: outer, rim, length: flare, wall: less(outer, inner), flare: build.bell },
        { ...BRASS, at: [throat, rim, bellZ], turn: OBJECT_TURNS.Y_TO_POS_X_ROLL, rim: "bead" },
      ),
      mouthpiece: cupPiece(
        [
          cupAt(0, mouthpiece.shank, inner),
          cupAt(mouthpiece.narrows, mouthpiece.throat, throatBore),
          cupAt(mouthpiece.opens, mouthpiece.back, throatBore),
          cupAt(1, mouthpiece.wide, times(mouthpiece.cup, outer)),
        ],
        { ...BRASS, at: [lipX, rim, rim], turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL },
      ),
    },
    sites: {
      grip: bodyGrip([times(0.5, plus(lipX, frontX)), rim, rim], "x+y", less(frontX, lipX), outer, {
        matter: "steel",
      }),
      mouthpiece: {
        at: [back, rim, rim],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "round", radius: times(mouthpiece.wide, outer) },
        matter: "steel",
      },
      // The sound leaves here.
      bell: {
        at: [front, rim, bellZ],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "round", radius: rim },
      },
    },
  });
}
