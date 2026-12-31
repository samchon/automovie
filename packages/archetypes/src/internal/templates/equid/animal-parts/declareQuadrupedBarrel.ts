import { larger } from "../authored-measures/larger";
import { MEASURE } from "../authored-measures/MEASURE";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IBoneTree } from "../part-templates/IBoneTree";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { domedRod } from "../part-templates/domedRod";
import { turnedFrame } from "../part-templates/turnedFrame";
import { EQUID_AIMS } from "../tack/EQUID_AIMS";
import { ANIMAL_FLESH_DENSITY } from "./ANIMAL_FLESH_DENSITY";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { IQuadrupedPartInput } from "./IQuadrupedPartInput";
import { QUADRUPED_RUMP_LEAN } from "./QUADRUPED_RUMP_LEAN";
import { declareQuadrupedAxes } from "./declareQuadrupedAxes";

type Measure = IStandingBodies.Measure;

/** Half an ellipsoid holds this share of the cylinder round it. */
const DOME: Measure = MEASURE.over(2, 3);

/** Smoothly tapered barrel profile for high-detail quadruped trunks when no bespoke drawing is supplied. */
const BARREL_DRESS = turnedForm([
  [0, 0],
  [0.55, 0.03],
  [0.86, 0.1],
  [0.97, 0.22],
  [1, 0.42],
  [0.98, 0.65],
  [0.92, 0.85],
  [0.76, 0.94],
  [0.45, 0.985],
  [0, 1],
]);

/**
 * The trunk, in the coordinates of the model, and the hindquarters behind the hip joints.
 *
 * Both are bundles of round bars whose common outline is an oval: one bar, or three where the
 * oval is deeper than it is wide or wider than it is deep. The trunk ends ahead and the
 * hindquarters behind in a dome.
 */
export function declareQuadrupedBarrel(
  { directions, barrel, saddle, back, withers, hump }: IQuadrupedFigure,
  {
    joints,
    ranges,
    material,
    drawing,
    colors,
    aims: own,
    udder,
  }: IQuadrupedPartInput,
): Readonly<Record<"trunk" | "hindquarters", IBoneTree.IBone>> {
  const { across, along, axis, trunk, rump, wide, deep, radius, level, upright } = barrel;
  const aims = { ...EQUID_AIMS, ...own };
  const oval = larger<never>(wide, deep);
  const flesh = material !== undefined ? { material } : {};
  /** One bundle; `place` puts a bar at its offsets to the left and up. */
  const bundle = (
    name: string,
    form: IStandingBodies.ISolid["shape"],
    share: Measure,
    place: (x: Measure, y: Measure) => IStandingBodies.IPlace,
  ): Pick<IBoneTree.IBone, "solids" | "solidGroups"> => {
    const bar = (sign: number): IStandingBodies.Solid => ({
      shape: form,
      ...place(MEASURE.times(sign, level), MEASURE.times(sign, upright)),
      ...flesh,
      color: colors.coat,
      share,
    });
    return {
      solids: { bar0: bar(0) },
      solidGroups: [{
        index: "section",
        enabled: oval,
        count: { name, value: 1, least: 1, reason: "An oval has one pair of offset bars." },
        solids: { bar1: bar(1), "bar-1": bar(-1) },
      }],
    };
  };
  /** A place along the trunk's axis, a share from the hip joints to the shoulders. */
  const station = (share: number): Measure => MEASURE.times(MEASURE.less(share, 0.5), trunk);
  const bars = bundle(
    "trunkSection",
    domedRod(trunk, radius, along),
    MEASURE.plus(1, MEASURE.times(DOME, MEASURE.over(along, trunk))),
    (x, y) => ({ at: [x, MEASURE.plus(axis, y), station(0)], turn: PART_FRAMES.Y_TO_POS_Z }),
  );

  return {
    trunk: {
      solidGroups: bars.solidGroups,
      solids: {
        bar0: { ...bars.solids!.bar0!, drawing: drawing ?? BARREL_DRESS },
        withers: {
          // Its top is the height at the withers, just behind the neck's root.
          shape: { type: "sphere", radius: hump },
          at: [0, MEASURE.less(withers, hump), MEASURE.less(station(1), hump)],
          ...flesh,
          weight: { type: "density", kgPerM3: ANIMAL_FLESH_DENSITY },
        },
      },
      ports: {
        saddleMount: { at: [0, back, saddle] },
        hitchMount: { at: [0, back, station(1)], turn: PART_FRAMES.Y_TO_POS_Z },
        leftLoadMount: { at: [across, axis, saddle], turn: PART_FRAMES.Y_TO_POS_X },
        rightLoadMount: {
          at: [MEASURE.times(-1, across), axis, saddle],
          turn: PART_FRAMES.Y_TO_NEG_X,
        },
      },
      sites: {
        saddle: { at: [0, back, saddle], holds: {}, surface: { type: "point" } },
        sternum: {
          at: [0, MEASURE.less(axis, along), station(1)],
          turn: PART_FRAMES.Y_TO_NEG_Y,
          holds: {},
          surface: { type: "point" },
        },
        leftFlank: {
          at: [across, axis, 0],
          turn: PART_FRAMES.Y_TO_POS_X,
          holds: {},
          surface: { type: "point" },
        },
        rightFlank: {
          at: [MEASURE.times(-1, across), axis, 0],
          turn: PART_FRAMES.Y_TO_NEG_X,
          holds: {},
          surface: { type: "point" },
        },
        // A brush strokes backward along the coat, over a strip as deep as the barrel's half.
        leftGroom: {
          at: [across, axis, 0],
          turn: [0.5, 0.5, -0.5, 0.5],
          holds: {},
          surface: { type: "rectangle", width: trunk, depth: along },
        },
        rightGroom: {
          at: [MEASURE.times(-1, across), axis, 0],
          turn: [-0.5, 0.5, 0.5, 0.5],
          holds: {},
          surface: { type: "rectangle", width: trunk, depth: along },
        },
        aimShoulder: {
          at: [0, axis, station(aims.aimShoulder)],
          turn: PART_FRAMES.Y_TO_POS_Z,
          holds: {},
          surface: { type: "point" },
        },
        aimBarrel: {
          at: [0, axis, station(aims.aimBarrel)],
          turn: PART_FRAMES.Y_TO_POS_Z,
          holds: {},
          surface: { type: "point" },
        },
        ...(udder !== undefined
          ? {
              udder: {
                at: [
                  0,
                  MEASURE.less(MEASURE.less(axis, along), udder.drop),
                  station(udder.station),
                ],
                holds: {},
                surface: { type: "point" },
              },
            }
          : {}),
      },
    },
    hindquarters: {
      parent: "trunk",
      at: [0, axis, station(0)],
      turn: PART_FRAMES.Y_TO_NEG_Z,
      axes: declareQuadrupedAxes(
        directions,
        "hindquarters",
        false,
        { ...joints.loin, ...ranges?.hindquarters },
        QUADRUPED_RUMP_LEAN,
        QUADRUPED_RUMP_LEAN,
      ),
      ...bundle(
        "rumpSection",
        domedRod(0, radius, rump),
        MEASURE.times(DOME, MEASURE.over(rump, trunk)),
        (x, y) => ({ at: [x, 0, y] }),
      ),
      sites: {
        // Where the dome turns half down, which meets the floor first in a sit.
        haunches: {
          at: [0, MEASURE.times(0.8, rump), MEASURE.less(MEASURE.times(0.4, radius), along)],
          turn: turnedFrame("x", -45),
          holds: {},
          surface: { type: "point" },
        },
        aimHindquarters: {
          at: [0, MEASURE.times(aims.aimHindquarters, rump), 0],
          holds: {},
          surface: { type: "point" },
        },
      },
    },
  };
}
