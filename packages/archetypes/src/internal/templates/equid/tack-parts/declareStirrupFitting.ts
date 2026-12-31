import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { MEASURE } from "../authored-measures/MEASURE";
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
  treadHeight: Measure,
  ahead: number,
): IQuadrupedFitting {
  const { height, depth, thickness, steel, leather: cord, clear } = fit.stirrup;
  const sign: 1 | -1 = side === "left" ? 1 : -1;
  const eye: Measure = MEASURE.plus(MEASURE.times(0.5, fit.stirrup.eye), steel);
  const wrap: Measure = MEASURE.plus(steel, cord);
  /** The eye's lower rail over the tread, on which the iron hangs. */
  const rail: Measure = MEASURE.less(height, MEASURE.plus(thickness, steel, MEASURE.times(2, wrap)));
  const half: Measure = MEASURE.times(0.5, MEASURE.plus(width, steel));
  const bend = measureBarrelBend(figure);
  const along: Measure = MEASURE.plus(figure.saddle, ahead);
  const flank: IStandingBodies.Point = [
    MEASURE.times(sign, MEASURE.plus(figure.barrel.across, clear)),
    bend.height,
    along,
  ];
  const free: Measure = MEASURE.less(MEASURE.less(MEASURE.less(bend.height, figure.back), treadHeight), rail);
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
        shape: { type: "box", width: MEASURE.times(2, cord), height: free, depth: MEASURE.times(2, MEASURE.plus(wrap, cord)) },
        at: [0, MEASURE.times(-0.5, free), 0],
        ...leather,
      },
    },
  };
  const shoe: IBoneTree.IBone = {
    parent: strap,
    at: [0, MEASURE.times(-1, free), 0],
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
        shape: { type: "box", width: MEASURE.plus(MEASURE.times(2, half), steel), height: thickness, depth },
        at: [0, MEASURE.less(MEASURE.times(-1, rail), MEASURE.times(0.5, thickness)), 0],
        ...metal,
      },
      ...Object.fromEntries(
        ([["Outer", 1], ["Inner", -1]] as const).map(([name, end]) => [
          `branch${name}`,
          { ...strutBetween([MEASURE.times(end, half), MEASURE.times(-1, rail), 0], [MEASURE.times(end, eye), 0, 0], steel), ...metal },
        ]),
      ),
      rail: { ...strutBetween([MEASURE.times(-1, eye), 0, 0], [eye, 0, 0], steel), ...metal },
    },
    sites: {
      [`${side}Stirrup`]: {
        at: [0, MEASURE.times(-1, rail), 0],
        holds: {},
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
                y: MEASURE.times(edge, MEASURE.plus(wrap, cord)),
                outer: MEASURE.plus(bend.radius, MEASURE.plus(clear, cord)),
                inner: MEASURE.plus(bend.radius, MEASURE.less(clear, cord)),
              })),
              arc: sign > 0 ? { from: MEASURE.less(BAR, 90), to: 0 } : { from: 180, to: MEASURE.less(270, BAR) },
            },
            at: [MEASURE.times(sign, bend.beside), bend.height, along],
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
