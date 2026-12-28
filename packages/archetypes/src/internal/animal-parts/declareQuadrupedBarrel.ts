import { MEASURE as M } from "../authored-measures/MEASURE";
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
const DOME: number = 2 / 3;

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
  { barrel, saddle, back, withers, hump }: IQuadrupedFigure,
  {
    joints,
    ranges,
    material,
    drawing,
    aims: own,
    udder,
  }: IQuadrupedPartInput,
): Readonly<Record<"trunk" | "hindquarters", IBoneTree.IBone>> {
  const { across, along, axis, trunk, rump, shape } = barrel;
  const aims = { ...EQUID_AIMS, ...own };
  const radius: Measure = shape === "wide" ? along : across;
  const aside: Measure = shape === "wide" ? M.less(across, along) : M.less(along, across);
  const signs: readonly number[] = shape === "round" ? [0] : [0, 1, -1];
  const flesh = material !== undefined ? { material } : {};
  /** One bundle; `place` puts a bar at its offsets to the left and up. */
  const bundle = (
    form: IStandingBodies.ISolid["shape"],
    share: Measure,
    place: (x: Measure, y: Measure) => IStandingBodies.IPlace,
  ): Record<string, IStandingBodies.Solid> =>
    Object.fromEntries(
      signs.map((sign): [string, IStandingBodies.Solid] => {
        const offset: Measure = M.times(sign, aside);
        return [
          `bar${sign}`,
          {
            shape: form,
            ...place(shape === "wide" ? offset : 0, shape === "wide" ? 0 : offset),
            ...flesh,
            share,
          },
        ];
      }),
    );
  /** A place along the trunk's axis, a share from the hip joints to the shoulders. */
  const station = (share: number): Measure => M.times(share - 0.5, trunk);
  const bars = bundle(
    domedRod(trunk, radius, along),
    M.plus(1, M.times(DOME, M.over(along, trunk))),
    (x, y) => ({ at: [x, M.plus(axis, y), station(0)], turn: PART_FRAMES.Y_TO_POS_Z }),
  );

  return {
    trunk: {
      solids: {
        ...bars,
        bar0: { ...bars["bar0"]!, drawing: drawing ?? BARREL_DRESS },
        withers: {
          // Its top is the height at the withers, just behind the neck's root.
          shape: { type: "sphere", radius: hump },
          at: [0, M.less(withers, hump), M.less(station(1), hump)],
          ...flesh,
          weight: { type: "density", kgPerM3: ANIMAL_FLESH_DENSITY },
        },
      },
      ports: {
        saddleMount: { at: [0, back, saddle] },
        hitchMount: { at: [0, back, station(1)], turn: PART_FRAMES.Y_TO_POS_Z },
        leftLoadMount: { at: [across, axis, saddle], turn: PART_FRAMES.Y_TO_POS_X },
        rightLoadMount: {
          at: [M.times(-1, across), axis, saddle],
          turn: PART_FRAMES.Y_TO_NEG_X,
        },
      },
      sites: {
        saddle: { at: [0, back, saddle], surface: { type: "point" } },
        sternum: {
          at: [0, M.less(axis, along), station(1)],
          turn: PART_FRAMES.Y_TO_NEG_Y,
          surface: { type: "point" },
        },
        leftFlank: {
          at: [across, axis, 0],
          turn: PART_FRAMES.Y_TO_POS_X,
          surface: { type: "point" },
        },
        rightFlank: {
          at: [M.times(-1, across), axis, 0],
          turn: PART_FRAMES.Y_TO_NEG_X,
          surface: { type: "point" },
        },
        // A brush strokes backward along the coat, over a strip as deep as the barrel's half.
        leftGroom: {
          at: [across, axis, 0],
          turn: [0.5, 0.5, -0.5, 0.5],
          surface: { type: "rectangle", width: trunk, depth: along },
        },
        rightGroom: {
          at: [M.times(-1, across), axis, 0],
          turn: [-0.5, 0.5, 0.5, 0.5],
          surface: { type: "rectangle", width: trunk, depth: along },
        },
        aimShoulder: {
          at: [0, axis, station(aims.aimShoulder)],
          turn: PART_FRAMES.Y_TO_POS_Z,
          surface: { type: "point" },
        },
        aimBarrel: {
          at: [0, axis, station(aims.aimBarrel)],
          turn: PART_FRAMES.Y_TO_POS_Z,
          surface: { type: "point" },
        },
        ...(udder !== undefined
          ? {
              udder: {
                at: [
                  0,
                  M.less(M.less(axis, along), udder.drop),
                  station(udder.station),
                ],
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
        "hindquarters",
        false,
        { ...joints.loin, ...ranges?.hindquarters },
        QUADRUPED_RUMP_LEAN,
        QUADRUPED_RUMP_LEAN,
      ),
      solids: bundle(
        domedRod(0, radius, rump),
        M.times(DOME, M.over(rump, trunk)),
        (x, y) => ({ at: [x, 0, y] }),
      ),
      sites: {
        // Where the dome turns half down, which meets the floor first in a sit.
        haunches: {
          at: [0, M.times(0.8, rump), M.less(M.times(0.4, radius), along)],
          turn: turnedFrame("x", -45),
          surface: { type: "point" },
        },
        aimHindquarters: {
          at: [0, M.times(aims.aimHindquarters, rump), 0],
          surface: { type: "point" },
        },
      },
    },
  };
}
