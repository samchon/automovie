import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import { AutoMovieArchetypeGarmentClosure } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentClosure";
import type { AutoMovieArchetypeCoat } from "../../../../../templates/garments/AutoMovieArchetypeCoat";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import { garmentDifference } from "../garment-pattern/garmentDifference";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { defaultBeltBuckle } from "./defaultBeltBuckle";
import { BUCKLE_BAR } from "./BUCKLE_BAR";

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
  belt: AutoMovieArchetypeCoat.IBelt<IAutoMovieGarmentDeclaration.Formula>,
  allowance: number,
  hemDepth: number = 0,
): IGarmentPart {
  const { level, width, girth, loop = 1 / 2, buckle } = belt;
  const levelCoord: Coordinate = typeof level === "number" ? level : { at: 0, plus: { "belt.level": 1 } };
  const solid = buckle === null
    ? undefined
    : (buckle ?? defaultBeltBuckle());
  const open = { allowance, opening: "belt" };
  const back = (side: string, share: IAutoMovieGarmentDeclaration.Amount, edge: number = 0): Coordinate => ({
    at: 0,
    plus: { [`${side}.hem.back`]: share, "belt.width": edge },
  });
  const height = (stand: Coordinate): { readonly y: Coordinate; readonly z: Coordinate } => ({
    y: typeof level === "number"
      ? { at: level, plus: { hemLevel: 1 } }
      : { at: 0, plus: { "belt.level": 1, hemLevel: 1 } },
    z: stand,
  });
  const sites = SIDES.map(([side]): IAutoMovieGarmentSite.ILedge => ({
    type: "ledge",
    id: `${side}Belt`,
    at: { type: "run", piece: `${side}.belt`, run: "end" },
  }));
  return {
    figures: [
      ...(typeof level === "number" ? [] : [{ id: "belt.level", value: level }]),
      { id: "belt.width", value: width },
      { id: "belt.back", value: garmentDifference(GARMENT_STAND.bodice.back, GARMENT_STAND.hood) },
      { id: "belt.leftLoop", value: { type: "product", values: [-1, loop] } },
      { id: "belt.half", value: { type: "product", values: [girth, 0.5] } },
      ...(buckle === undefined ? [
        { id: "buckle.right", value: {
          type: "sum" as const, values: [BUCKLE_BAR, { type: "product" as const, values: [width, 0.5] }],
        } },
        { id: "buckle.left", value: { type: "product" as const, values: [-1, "buckle.right"] } },
      ] : []),
      ...SIDES.map(([side]) => ({
        id: `${side}.belt`,
        value: {
          type: "sum" as const,
          values: ["belt.half", { type: "product" as const, values: [-1, `${side}.hem.back`] }],
        },
      })),
    ],
    pieces: [
      // Its right end lies at positive `X`, as behind the neck in `backCollar`.
      {
        id: "belt",
        grain: { x: 1, y: 0 },
        placement: {
          translation: { x: 0, ...height({ at: 0, plus: { "belt.back": 1 } }) },
          turn: { y: 180 },
          around: "trunk",
          layer: 1,
        },
        runs: [
          { id: "bottom.left", from: { x: back("left", -1), y: 0 }, ...open },
          { id: "loop.left", from: { x: back("left", "belt.leftLoop", -0.5), y: 0 }, allowance },
          { id: "bottom", from: { x: back("left", "belt.leftLoop", 0.5), y: 0 }, ...open },
          { id: "loop.right", from: { x: back("right", loop, -0.5), y: 0 }, allowance },
          { id: "bottom.right", from: { x: back("right", loop, 0.5), y: 0 }, ...open },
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
              x: side === "left" ? GARMENT_STAND.middle : -GARMENT_STAND.middle,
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
      ...AutoMovieArchetypeGarmentSeam.sew({
        id: "left.belt",
        a: "left.belt",
        b: "belt",
        runs: ["side"],
        others: ["left"],
      }).seams!,
      ...AutoMovieArchetypeGarmentSeam.sew({
        id: "right.belt",
        a: "belt",
        b: "right.belt",
        runs: ["right"],
        others: ["side"],
      }).seams!,
    ],
    overlays: SIDES.map(([side]) => {
      const inner = { x: back(side, loop, -0.5), y: levelCoord };
      const outer = { x: back(side, loop, 0.5), y: levelCoord };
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
    sites,
    ...(solid && { solids: AutoMovieArchetypeGarmentClosure.hardware({ site: sites[0]!, body: solid }).solids }),
    limits: [
      ...garmentLimits("belt", belt, ["width"], {
        above: 0,
        reason: "a measure is positive",
      }),
      {
        path: "belt.level",
        value: levelCoord,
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
              { path: "belt.loop", value: back(side, loop, -0.5), above: 0, reason: "a loop lies on its own back" },
              { path: "belt.loop", value: back(side, loop, 0.5), below: `${side}.hem.back`, reason: "a loop lies on its own back" },
            ]),
      ]),
    ],
  };
}
