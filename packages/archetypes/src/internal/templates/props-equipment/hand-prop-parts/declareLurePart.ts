import { LURE_REFERENCE } from "./LURE_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLure } from "../../../../templates/props/AutoMovieArchetypeLure";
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
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A fishing plug lying along `+Z` centred on the origin, with diving lip and two swinging hooks. */
export function declareLurePart(
  params: AutoMovieArchetypeLure.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeLure.REFERENCE = LURE_REFERENCE;
  const { size, kg } = ownSizes(reference, params, [params.lip, params.hook, params.wire, params.build]);
  const build = { ...LURE_BUILD, ...params.build };
  const colors = { ...LURE_COLORS, ...params.colors };
  const { length, thickness } = size;
  const lip: Measure = params.lip ?? times(0.9, thickness);
  const hook: Measure = params.hook ?? times(0.35, length);
  const wire: Measure = params.wire ?? times(0.1, thickness);
  const wireR: Measure = times(0.5, wire);

  const bodyStations = build.section.map(([along, out]) => ({
    y: times(less(along, 0.5), length),
    radius: times(times(0.5, out), thickness),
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

  const tips: Record<string, IObjectPart.IPiece> = {};
  const fixed: Record<string, IObjectPart.IPlaced> = {};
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
    const eyeY: Measure = times(times(-1, build.hangs[id].down), thickness);
    const eyeZ: Measure = times(build.hangs[id].ahead, length);
    const bendY: Measure = less(eyeY, hook);
    moves[id] = {
      type: "hinge",
      at: [0, eyeY, eyeZ],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      range: [times(-1, build.swing), build.swing],
    };
    pieces[id] = rodPiece(wireR, hook, {
      matter: "steel",
      color: colors.hooks,
      at: [0, plus(bendY, times(0.5, hook)), eyeZ],
      on: id,
    });
    const tip: IObjectPart.Point = [
      times(build.point.out, hook), times(build.point.up, hook), 0,
    ];
    const spoke = `${id}Spoke-{point}`;
    fixed[spoke] = {
      on: id,
      at: [0, bendY, eyeZ],
      ...turnedFrame("y", MEASURE.over(times(-360, { dimension: "{point}" }), build.points)),
    };
    tips[`${id}Point-{point}`] = rodBetween(wireR, [0, 0, 0], tip, {
      matter: "steel",
      color: colors.hooks,
      on: spoke,
    });
    sites[`${id}Bend`] = {
      on: id,
      at: [0, bendY, eyeZ],
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
      surface: { type: "point" },
      matter: "steel",
    };
  }

  return declareObjectPart({
    groups: [{
      count: { name: "points", value: build.points, least: 1, reason: "A hook has a point." },
      index: "point",
      each: { fixed, pieces: tips },
    }],
    kg,
    pieces: dressPieces(pieces, LURE_DRESS),
    moves,
    sites,
  });
}
