import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { taperedDrawing } from "../object-parts/taperedDrawing";
import { caseShell } from "./caseShell";

type Measure = IObjectPart.Measure;

/**
 * A measuring tape on its narrow side, its mouth low in the front.
 *
 * Its blade lies in the case as leaves, one on another. Each slides out by its own share of
 * the draw, so the blade runs whole from the mouth to the hook at every length.
 */
export function declareMeasuringTapePart(
  params: AutoMovieArchetypeWoodworkingTool.IMeasuringTapePartParams,
  reference: (typeof AutoMovieArchetypeWoodworkingTool.REFERENCE)["measuringTape"],
  build: AutoMovieArchetypeWoodworkingTool.ITapeBuild,
): IAutoMoviePartAssembly {
  const { leaves: count, ...sizes } = reference;
  const stated: number = params.leaves ?? count;
  const leaves = { dimension: "{leaf.count}" };
  const index = { dimension: "{leaf}" };
  const { size, kg } = ownSizes(sizes, params, [params.leaves]);
  const { caseLength, caseWidth, caseHeight, caseWall, travel } = size;
  const { leafLength, bladeWidth, bladeThickness, bladeCurve, hookDrop, hookThickness } = size;
  const { lockLength, lockPlace, buttonRise } = size;
  const { button } = build;
  const inside: Measure = difference<string>(caseWidth, scaled<string>(2, caseWall));
  const slot: Measure = scaled<string>(scaled<string>(0.5, button.slot), lockLength);
  const wide: Measure = scaled<string>(button.width, inside);
  const press: Measure = sum<string>(caseWall, buttonRise);
  const top: Measure = sum<string>(caseHeight, buttonRise);
  const hook: Measure = sum<string>(sum<string>(hookDrop, bladeCurve), bladeThickness);
  const shell = (leaves: Measure) => caseShell(size, build.back, {
    width: inside,
    mouthLow: difference<string>(hookDrop, bladeThickness),
    mouthHigh: sum<string>(
      sum<string>(hookDrop, bladeCurve),
      scaled<string>(sum<string>(leaves, 1), bladeThickness),
    ),
    slotBack: difference<string>(lockPlace, slot),
    slotFront: sum<string>(lockPlace, slot),
  });
  const pieces: Record<string, IObjectPart.IPiece> = {
    lockButton: {
      ...boxPiece([wide, press, lockLength], {
        matter: "plastic",
        on: "bladeLock",
        at: [0, difference<string>(top, scaled<string>(0.5, press)), lockPlace],
      }),
      drawing: taperedDrawing([
        { y: scaled<string>(-0.5, press), width: wide, depth: lockLength },
        {
          y: difference<string>(caseWall, scaled<string>(0.5, press)),
          width: wide,
          depth: lockLength,
        },
        {
          y: scaled<string>(0.5, press),
          width: scaled<string>(button.topWidth, wide),
          depth: scaled<string>(button.topLength, lockLength),
        },
      ]),
    },
  };
  const draw: IObjectPart.IMove = {
    type: "slide",
    range: [0, travel],
    at: [0, hookDrop, caseLength],
    turn: OBJECT_TURNS.Y_TO_POS_Z,
  };
  const moves: Record<string, IObjectPart.IMove> = {
    bladeLock: {
      type: "slide",
      range: [0, size.lockTravel],
      at: [0, top, lockPlace],
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
    },
  };
  const leaf = (on: string): IObjectPart.IPiece => ({
    ...boxPiece([bladeWidth, leafLength, bladeThickness], {
      matter: "steel",
      on,
      at: [
        0,
        // The hook's leaf lies lowest.
        sum<string>(hookDrop, scaled<string>(difference<string>(leaves, sum<string>(0.5, index)), bladeThickness)),
        difference<string>(caseLength, scaled<string>(0.5, leafLength)),
      ],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    }),
    drawing: bladeOf(leafLength, bladeWidth, bladeThickness, bladeCurve),
  });
  return declareObjectPart({
    groups: [{
      index: "leaf",
      count: { name: "leaves", value: stated, least: 1, reason: "The hook hangs on the last leaf." },
      empty: { pieces: shell(0) },
      atFirst: { pieces: shell(leaves) },
      beforeLast: {
        pieces: { "leaf{leaf}Blade": leaf("leaf{leaf}") },
        moves: { "leaf{leaf}": { ...draw, drive: "follower" } },
        rig: {
          couplings: [{
            type: "sum",
            id: "leaf{leaf}Follows",
            terms: [
              { coordinate: { of: "leaf{leaf}" }, factor: 1 },
              { coordinate: { of: "bladeExtension" }, factor: quotient<string>(difference<string>(-1, index), leaves) },
            ],
            range: { least: 0, most: 0 },
          }],
        },
      },
      atLast: {
        pieces: {
          blade: leaf("bladeExtension"),
          hook: boxPiece([bladeWidth, hook, hookThickness], {
            matter: "steel",
            on: "bladeExtension",
            at: [
              0,
              scaled<string>(0.5, hook),
              sum<string>(caseLength, scaled<string>(0.5, hookThickness)),
            ],
          }),
        },
        moves: { bladeExtension: draw },
        sites: {
          hookTip: {
            on: "bladeExtension",
            at: [0, 0, caseLength],
            turn: OBJECT_TURNS.Y_TO_NEG_Z,
            surface: { type: "point" },
            matter: "steel",
          },
        },
        rig: {
          couplings: [{
            type: "latch",
            id: "bladeCatch",
            locked: { of: "bladeExtension" },
            by: { of: "bladeLock" },
            free: { least: 0, most: 0 },
          }],
        },
      },
    }],
    kg,
    pieces,
    moves,
    sites: {
      bladeLockPush: {
        on: "bladeLock",
        at: [0, top, lockPlace],
        surface: {
          type: "rectangle",
          width: scaled<string>(button.topWidth, wide),
          depth: scaled<string>(button.topLength, lockLength),
        },
        matter: "plastic",
      },
      caseGrip: {
        at: [
          scaled<string>(0.5, caseWidth),
          scaled<string>(0.5, caseHeight),
          scaled<string>(0.5, caseLength),
        ],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "rectangle", width: caseLength, depth: caseHeight },
        matter: "plastic",
      },
    },
  });
}

/** A leaf whose two edges stand up, its own `+Y` along it and its `+Z` down. */
function bladeOf(
  length: Measure,
  width: Measure,
  thickness: Measure,
  curve: Measure,
): IObjectPart.IPiece["drawing"] {
  const row = (side: 1 | -1): AutoMovieArchetypeSketch.ISection["outline"] =>
    CURVE.map(([across, up]) => ({
      point: [
        scaled<string>(across, width),
        difference<string>(scaled<string>(scaled<string>(0.5, side), thickness), scaled<string>(up, curve)),
      ],
      corner: true,
    }));
  const outline: AutoMovieArchetypeSketch.ISection["outline"] = [...[...row(1)].reverse(), ...row(-1)];
  return AutoMovieArchetypeSketch.loft<string>([
    AutoMovieArchetypeSketch.section<string>(scaled<string>(-0.5, length), outline),
    AutoMovieArchetypeSketch.section<string>(scaled<string>(0.5, length), outline),
  ]);
}

/** The hollow section of a blade: places across, of its width, and their heights, of its curve. */
const CURVE = [
  [-0.5, 1],
  [-0.25, 0.25],
  [0, 0],
  [0.25, 0.25],
  [0.5, 1],
] as const;
