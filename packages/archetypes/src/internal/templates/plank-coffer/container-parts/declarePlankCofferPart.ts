import { PLANK_COFFER_REFERENCE } from "./PLANK_COFFER_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypePlankCoffer } from "../../../../templates/props/AutoMovieArchetypePlankCoffer";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PLANK_COFFER_BUILD } from "../container-geometry/PLANK_COFFER_BUILD";
import { PLANK_COFFER_COLORS } from "../container-geometry/PLANK_COFFER_COLORS";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { framed } from "../detail-forms/framed";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { boxSites } from "../object-parts/boxSites";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { openBoxPieces } from "../object-parts/openBoxPieces";
import { ownSizes } from "../object-parts/ownSizes";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/** A chest of boards under a lid that overhangs it all round and turns up about its back. */
export function declarePlankCofferPart(
  params: AutoMovieArchetypePlankCoffer.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: Readonly<Record<AutoMovieArchetypePlankCoffer.Dimension, number>> = PLANK_COFFER_REFERENCE;
  const build: AutoMovieArchetypePlankCoffer.IBuild = {
    ...PLANK_COFFER_BUILD,
    ...params.build,
  };
  const colors: AutoMovieArchetypePlankCoffer.IColors = {
    ...PLANK_COFFER_COLORS,
    ...params.colors,
  };
  const matter: IObjectPart.Matter = "wood";
  const { size, kg } = ownSizes(reference, params, [params.lid, params.build]);
  const { width, height, depth } = size;
  const board: Measure = scaled<string>(build.board, AutoMovieArchetypeMeasure.least<string>([width, depth]));
  const rim: Measure = scaled<string>(difference<never>(1, build.lid), height);
  const box = {
    width: scaled<string>(build.bodyWidth, width),
    height: rim,
    depth: scaled<string>(build.bodyDepth, depth),
    wall: board,
  };
  const back: Measure = scaled<string>(-0.5, box.depth);
  const skirt: Measure = difference<string>(scaled<string>(build.lid, height), board);
  const skirtMiddle: Measure = sum<string>(rim, scaled<string>(0.5, skirt));
  const x: Measure = scaled<string>(0.5, difference<string>(width, board));
  const z: Measure = scaled<string>(0.5, difference<string>(depth, board));
  const carried = { matter, on: "lid", color: colors.lid } as const;
  const across: IObjectPart.Point = [width, skirt, board];
  const along: IObjectPart.Point = [
    board,
    skirt,
    difference<string>(depth, scaled<string>(2, board)),
  ];
  const hasCoursesInput: boolean = params.build?.courses !== undefined;
  const validCourses: boolean =
    Number.isSafeInteger(build.courses) && build.courses >= 1;
  const bodyPieces: Record<string, IObjectPart.IPiece> = hasCoursesInput
    ? validCourses
      ? Object.fromEntries(
          (() => {
            const entries: [string, IObjectPart.IPiece][] = [];
            const plankH: Measure = AutoMovieArchetypeMeasure.ratio(rim, build.courses);
            const wallX: Measure = scaled<string>(0.5, difference<string>(box.width, board));
            const wallZ: Measure = scaled<string>(0.5, difference<string>(box.depth, board));
            const sideLen: Measure = difference<string>(box.depth, scaled<string>(2, board));
            entries.push([
              "floor",
              { ...boxPiece([box.width, board, box.depth], { matter, at: [0, scaled<string>(0.5, board), 0] }), color: colors.planks[0]! },
            ]);
            for (let i = 0; i < build.courses; ++i) {
              const color = colors.planks[i % colors.planks.length]!;
              const cy: Measure = AutoMovieArchetypeMeasure.product([
                AutoMovieArchetypeMeasure.sum([i, 0.5]),
                plankH,
              ]);
              entries.push([
                `plank-${i}`,
                { ...boxPiece([box.width, plankH, board], { matter, at: [0, cy, wallZ] }), color },
              ]);
              entries.push([
                `plank-rear-${i}`,
                { ...boxPiece([box.width, plankH, board], { matter, at: [0, cy, scaled<string>(-1, wallZ)] }), color },
              ]);
              entries.push([
                `plank-left-${i}`,
                { ...boxPiece([board, plankH, sideLen], { matter, at: [wallX, cy, 0] }), color },
              ]);
              entries.push([
                `plank-right-${i}`,
                { ...boxPiece([board, plankH, sideLen], { matter, at: [scaled<string>(-1, wallX), cy, 0] }), color },
              ]);
            }
            return entries;
          })(),
        )
      : {}
    : openBoxPieces(box, { matter });
  const overhang: Measure = scaled<string>(0.5, difference<string>(depth, box.depth));
  const barrelRadius: Measure = scaled<string>(build.barrel, overhang);
  const barrelLength: Measure = scaled<string>(build.barrelLength, width);
  const barrelX: Measure = scaled<string>(0.5, scaled<string>(build.barrelsApart, width));
  const barrelZ: Measure = difference<string>(back, barrelRadius);
  const hingeBarrel = (xAt: Measure): IObjectPart.IPiece => ({
    shape: {
      type: "tube",
      stations: [
        { y: scaled<string>(-0.5, barrelLength), outer: barrelRadius },
        { y: scaled<string>(0.5, barrelLength), outer: barrelRadius },
      ],
    },
    matter: "steel",
    color: colors.hinges,
    drawn: true,
    at: [xAt, rim, barrelZ],
    turn: OBJECT_TURNS.Y_TO_POS_X,
  });
  return declareObjectPart({
    kg,
    ...(hasCoursesInput
      ? { counts: { courses: { count: build.courses, least: 1, reason: "Plank coffer walls have at least one plank course." } } }
      : {}),
    pieces: dressPieces(
      {
        ...bodyPieces,
        hingeLeft: hingeBarrel(barrelX),
        hingeRight: hingeBarrel(scaled<string>(-1, barrelX)),
        ...(params.lid === undefined
          ? {
              lidTop: boxPiece([width, board, depth], {
                ...carried,
                at: [0, difference<string>(height, scaled<string>(0.5, board)), 0],
              }),
              lidFront: boxPiece(across, { ...carried, at: [0, skirtMiddle, z] }),
              lidBack: boxPiece(across, {
                ...carried,
                at: [0, skirtMiddle, scaled<string>(-1, z)],
              }),
              lidLeft: boxPiece(along, { ...carried, at: [x, skirtMiddle, 0] }),
              lidRight: boxPiece(along, {
                ...carried,
                at: [scaled<string>(-1, x), skirtMiddle, 0],
              }),
            }
          : {}),
      },
      [
        [/^lidTop$/, framed("y", 0.03, false, [1, 9])],
        [/./, JOINERY_DRESSES.board],
      ],
    ),
    moves: {
      lid: {
        type: "hinge",
        at: [0, rim, back],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        range: [0, params.opening ?? build.opening],
      },
    },
    components:
      params.lid === undefined
        ? {}
        : {
            lidPart: {
              part: params.lid,
              on: "lid",
              at: [0, rim, back],
              sites: { lidGrip: "grip", top: "top" },
            },
          },
    sites: {
      ...boxSites(box, matter),
      ...(params.lid === undefined
        ? {
            top: {
              on: "lid",
              at: [0, height, 0],
              surface: { type: "rectangle", width, depth },
              matter,
            },
            lidGrip: {
              on: "lid",
              at: [0, skirtMiddle, scaled<string>(0.5, depth)],
              turn: OBJECT_TURNS.Y_TO_POS_Z,
              surface: { type: "rectangle", width, depth: skirt },
              matter,
            },
          }
        : {}),
    },
  });
}
