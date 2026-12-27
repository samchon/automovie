import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoat as Coat } from "../../models/garment/AutoMovieArchetypeCoat";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import { defaultBeltBuckle } from "../garment-pattern/defaultBeltBuckle";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";
import { solidAt } from "../garment-pattern/solidAt";

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;

const SIDES = [
  ["left", "Left"],
  ["right", "Right"],
] as const;

/**
 * A belt of a strip behind the coat, as wide as both backs, and one strip from
 * each side seam to the centre front. The back strip is sewn down along its lower
 * edge at a loop on each side, one belt's width long, and hangs free elsewhere.
 *
 * It reads the figure `<side>.hem.back` that `declareShirt` states.
 */
export function coatBelt(
  belt: Coat.IBelt,
  allowance: number,
  hemDepth: number = 0,
): IGarmentPart {
  const { level, width, girth, loop = 1 / 2, buckle } = belt;
  const solid = buckle === null
    ? undefined
    : (buckle ?? (width > 0 ? defaultBeltBuckle(width) : undefined));
  const open = { allowance, opening: "belt" };
  const back = (side: string, share: number, at: number = 0): Coordinate => ({
    at,
    plus: { [`${side}.hem.back`]: share },
  });
  const height = (stand: number) => ({
    y: { at: level, plus: { hemLevel: 1 } },
    z: stand,
  });
  return {
    figures: SIDES.map(([side]) => ({
      id: `${side}.belt`,
      value: {
        type: "sum",
        values: [girth / 2, { type: "product", values: [-1, `${side}.hem.back`] }],
      },
    })),
    pieces: [
      // Its right end lies at positive `X`, as behind the neck in `backCollar`.
      {
        id: "belt",
        grain: { x: 1, y: 0 },
        placement: {
          translation: { x: 0, ...height(GARMENT_STAND.bodice.back - GARMENT_STAND.hood) },
          turn: { y: 180 },
          around: "trunk",
          layer: 1,
        },
        runs: [
          { id: "bottom.left", from: { x: back("left", -1), y: 0 }, ...open },
          { id: "loop.left", from: { x: back("left", -loop, -width / 2), y: 0 }, allowance },
          { id: "bottom", from: { x: back("left", -loop, width / 2), y: 0 }, ...open },
          { id: "loop.right", from: { x: back("right", loop, -width / 2), y: 0 }, allowance },
          { id: "bottom.right", from: { x: back("right", loop, width / 2), y: 0 }, ...open },
          { id: "right", from: { x: back("right", 1), y: 0 }, allowance },
          { id: "top", from: { x: back("right", 1), y: width }, ...open },
          { id: "left", from: { x: back("left", -1), y: width }, allowance },
        ],
      },
      ...SIDES.map(([side]): IAutoMovieGarmentDeclaration.IPiece => {
        const end: Coordinate = { at: 0, plus: { [`${side}.belt`]: 1 } };
        return {
          id: `${side}.belt`,
          grain: { x: 1, y: 0 },
          mirror: side === "right",
          placement: {
            translation: {
              x: (side === "left" ? 1 : -1) * GARMENT_STAND.middle,
              ...height(GARMENT_STAND.lapel),
            },
            around: "trunk",
            layer: 1,
          },
          runs: [
            { id: "bottom", from: { x: 0, y: 0 }, ...open },
            { id: "side", from: { x: end, y: 0 }, allowance },
            { id: "top", from: { x: end, y: width }, ...open },
            { id: "end", from: { x: 0, y: width }, ...open },
          ],
        };
      }),
    ],
    seams: [
      sewRuns("left.belt", "left.belt", "belt", ["side"], ["left"]),
      sewRuns("right.belt", "belt", "right.belt", ["right"], ["side"]),
    ],
    overlays: SIDES.map(([side]) => {
      const inner = { x: back(side, loop, -width / 2), y: level };
      const outer = { x: back(side, loop, width / 2), y: level };
      return {
        id: `${side}.loop`,
        runs: [{ panel: "belt", edge: `loop.${side}`, from: 0, to: 1 }],
        onto: { piece: `${side}.back`, points: side === "left" ? [outer, inner] : [inner, outer] },
      };
    }),
    // A buckle holds the ends over their whole width. By one point they would turn about it.
    closures: ([["belt", width], ["belt.lower", 0]] as const).map(([id, y]) => ({
      id,
      left: { panel: "left.belt", point: { x: 0, y } },
      right: { panel: "right.belt", point: { x: 0, y } },
    })),
    sites: SIDES.map(
      ([side]): IAutoMovieGarmentSite => ({
        type: "ledge",
        id: `${side}Belt`,
        at: { type: "run", piece: `${side}.belt`, run: "end" },
      }),
    ),
    ...(solid && { solids: [solidAt("leftBelt", solid)] }),
    limits: [
      ...garmentLimits("belt", belt, ["width"], {
        above: 0,
        reason: "a measure is positive",
      }),
      {
        path: "belt.level",
        value: level,
        above: hemDepth,
        below: "underarm",
        reason: "the belt lies between the hem and the armhole",
      },
      ...SIDES.flatMap(([side]) => [
        {
          path: "belt.girth",
          value: { at: 0, plus: { [`${side}.belt`]: 1 } },
          above: 0,
          reason: "the belt reaches round to the front",
        },
        {
          path: "belt.width",
          value: width,
          below: `${side}.hem.back`,
          reason: "a loop as long as the belt is wide lies on each back",
        },
        ...(belt.loop === undefined
          ? []
          : [
              { path: "belt.loop", value: back(side, loop, -width / 2), above: 0, reason: "a loop lies on its own back" },
              { path: "belt.loop", value: back(side, loop, width / 2), below: `${side}.hem.back`, reason: "a loop lies on its own back" },
            ]),
      ]),
    ],
  };
}
