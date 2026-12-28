import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IBoneTree } from "../part-templates/IBoneTree";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { strutBetween } from "../part-templates/strutBetween";
import type { ITackBearer } from "./ITackBearer";
import { measureBarrelBend } from "./measureBarrelBend";

type Measure = IStandingBodies.Measure;

/** Where a stirrup strap begins beside the back, degrees down its bend, estimated. */
const BAR: number = 15;

/**
 * One stirrup iron on its leather.
 *
 * The leather lies over the bend of the barrel and hangs plumb from where the flank turns
 * upright, `clear` outside it. `StirrupSwing` there swings its free run out, `StirrupLeather`
 * lets it out or takes it up, and `StirrupLevel` at the iron's eye follows the swing back, so
 * that the tread stays level.
 *
 * @param treadHeight Middle of the tread's top over the top of the back, metres.
 * @param ahead The stirrup's middle ahead of the saddle's.
 */
export function declareStirrupFitting(
  { figure, fit }: ITackBearer,
  side: "left" | "right",
  {
    stirrupWidth: width,
    letOut,
    takeUp,
    swing,
  }: Pick<AutoMovieArchetypeEquid.IRiding, "stirrupWidth" | "letOut" | "takeUp" | "swing">,
  treadHeight: number,
  ahead: number,
): IQuadrupedFitting {
  const { height, depth, thickness, steel, leather: cord, clear } = fit.stirrup;
  const sign: 1 | -1 = side === "left" ? 1 : -1;
  const eye: number = fit.stirrup.eye / 2 + steel;
  const wrap: number = steel + cord;
  /** The eye's lower rail over the tread, on which the iron hangs. */
  const rail: number = height - thickness - steel - 2 * wrap;
  const half: number = (width + steel) / 2;
  const bend = measureBarrelBend(figure);
  const along: Measure = M.plus(figure.saddle, ahead);
  const flank: IStandingBodies.Point = [
    M.times(sign, M.plus(figure.barrel.across, clear)),
    bend.height,
    along,
  ];
  const free: Measure = M.less(M.less(M.less(bend.height, figure.back), treadHeight), rail);
  const axis: IStandingBodies.Turn = sign > 0 ? PART_FRAMES.Y_TO_POS_Z : PART_FRAMES.Y_TO_NEG_Z;
  const metal = { material: "steel", weight: { type: "drawing" } } as const;
  const leather = { material: "leather", weight: { type: "drawing" } } as const;
  const [strap, iron] = [`${side}StirrupStrap`, `${side}StirrupIron`];
  const hung: IBoneTree.IBone = {
    parent: "trunk",
    at: flank,
    axes: { [`${side}StirrupSwing`]: { turn: axis, range: [0, swing] } },
    solids: {
      strap: {
        shape: { type: "box", width: 2 * cord, height: free, depth: 2 * (wrap + cord) },
        at: [0, M.times(-0.5, free), 0],
        ...leather,
      },
    },
  };
  const shoe: IBoneTree.IBone = {
    parent: strap,
    at: [0, M.times(-1, free), 0],
    axes: {
      [`${side}StirrupLeather`]: {
        type: "slide",
        turn: PART_FRAMES.Y_TO_NEG_Y,
        range: [-takeUp, letOut],
      },
      [`${side}StirrupLevel`]: { turn: axis, range: [-swing, swing], drive: "follower" },
    },
    solids: {
      tread: {
        shape: { type: "box", width: 2 * half + steel, height: thickness, depth },
        at: [0, -rail - thickness / 2, 0],
        ...metal,
      },
      ...Object.fromEntries(
        ([["Outer", 1], ["Inner", -1]] as const).map(([name, end]) => [
          `branch${name}`,
          { ...strutBetween([end * half, -rail, 0], [end * eye, 0, 0], steel), ...metal },
        ]),
      ),
      rail: { ...strutBetween([-eye, 0, 0], [eye, 0, 0], steel), ...metal },
    },
    sites: {
      [`${side}Stirrup`]: {
        at: [0, -rail, 0],
        surface: { type: "rectangle", width, depth },
        material: "steel",
      },
    },
  };
  return {
    on: {
      trunk: {
        solids: {
          [`stirrup/${side}`]: {
            shape: {
              type: "tube",
              stations: [-1, 1].map((edge) => ({
                y: edge * (wrap + cord),
                outer: M.plus(bend.radius, clear + cord),
                inner: M.plus(bend.radius, clear - cord),
              })),
              arc: sign > 0 ? { from: BAR - 90, to: 0 } : { from: 180, to: 270 - BAR },
            },
            at: [M.times(sign, bend.beside), bend.height, along],
            turn: PART_FRAMES.Y_TO_POS_Z,
            ...leather,
          },
        },
      },
    },
    bones: { [strap]: hung, [iron]: shoe },
    couplings: [
      {
        type: "sum",
        id: `${side}StirrupPlumb`,
        terms: [`${side}StirrupLevel`, `${side}StirrupSwing`].map((of) => ({
          coordinate: { of },
          factor: 1,
        })),
        range: { least: 0, most: 0 },
      },
    ],
  };
}
