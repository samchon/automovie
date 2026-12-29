import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLure } from "../../models/props/equipment/AutoMovieArchetypeLure";
import { builtCount } from "../authored-measures/builtCount";
import { MEASURE } from "../authored-measures/MEASURE";
import { LURE_BUILD } from "../handheld-accessories/LURE_BUILD";
import { LURE_COLORS } from "../handheld-accessories/LURE_COLORS";
import { LURE_DRESS } from "../handheld-accessories/LURE_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times, sine, cosine } = MEASURE;

/** A fishing plug lying along `+Z` centred on the origin, with diving lip and two swinging hooks. */
export function declareLurePart(
  params: AutoMovieArchetypeLure.IPartParams,
  reference: typeof AutoMovieArchetypeLure.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.lip, params.hook, params.wire, params.build]);
  const build = { ...LURE_BUILD, ...params.build };
  const colors = { ...LURE_COLORS, ...params.colors };
  const { length, thickness } = size;
  const points: number = builtCount(build.points, 1);
  const lip: Measure = params.lip ?? times(0.9, thickness);
  const hook: Measure = params.hook ?? times(0.35, length);
  const wire: Measure = params.wire ?? times(0.1, thickness);
  const wireR: Measure = times(0.5, wire);

  const bodyStations = build.section.map(([along, out]) => ({
    y: times(along - 0.5, length),
    radius: times(0.5 * out, thickness),
  }));
  const pieces: Record<string, IObjectPart.IPiece> = {
    body: turnedPiece(
      [bodyStations[0]!, bodyStations[1]!, ...bodyStations.slice(2)],
      {
        matter: "plastic",
        color: colors.body,
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      },
    ),
    lip: boxPiece([times(build.lipWidth, thickness), lip, wire], {
      matter: "plastic",
      color: colors.lip,
      at: [0, times(-0.5, lip), less(times(0.5, length), wireR)],
    }),
  };

  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {
    eye: {
      at: [0, 0, times(0.5, length)],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "point" },
      matter: "steel",
    },
  };

  for (const id of ["frontHook", "rearHook"] as const) {
    const eyeY: Measure = times(-build.hangs[id].down, thickness);
    const eyeZ: Measure = times(build.hangs[id].ahead, length);
    const bendY: Measure = less(eyeY, hook);
    moves[id] = {
      type: "hinge",
      at: [0, eyeY, eyeZ],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      range: [-build.swing, build.swing],
    };
    pieces[id] = rodPiece(wireR, hook, {
      matter: "steel",
      color: colors.hooks,
      at: [0, plus(bendY, times(0.5, hook)), eyeZ],
      on: id,
    });
    for (let i: number = 0; i < points; ++i) {
      const degrees: number = (360 * i) / points;
      const tipX: Measure = times(times(cosine(degrees), build.point.out), hook);
      const tipZ: Measure = plus(eyeZ, times(times(sine(degrees), build.point.out), hook));
      const tipY: Measure = plus(bendY, times(build.point.up, hook));
      pieces[`${id}Point-${i}`] = rodBetween(wireR, [0, bendY, eyeZ], [tipX, tipY, tipZ], {
        matter: "steel",
        color: colors.hooks,
        on: id,
      });
    }
    sites[`${id}Bend`] = {
      on: id,
      at: [0, bendY, eyeZ],
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
      surface: { type: "point" },
      matter: "steel",
    };
  }

  return declareObjectPart({
    counts: {
      points: { count: build.points, least: 1, reason: "A hook has a point." },
    },
    kg,
    pieces: dressPieces(pieces, LURE_DRESS),
    moves,
    sites,
  });
}
