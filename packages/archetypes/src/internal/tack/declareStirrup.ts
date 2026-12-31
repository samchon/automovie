import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import type { IDeclareStirrupProps } from "./IDeclareStirrupProps";
import type { ITackForm } from "./ITackForm";
import { placeTackBack } from "./placeTackBack";
import { placeTackBeside } from "./placeTackBeside";

/**
 * The tread, arch, eye and leather of one conventional stirrup.
 *
 * WO2007052127A1, figures 1 and 2, shows the tread at the bases of the arch and
 * opening 301 for the leather above the foot. An
 * elliptical arch and round stock approximate the outline and thickness. The
 * leather's two runs lie on the barrel from the saddle's bar and close under the
 * eye's lower rail. The drop places the tread, including the iron.
 *
 * The iron hangs on its leather. `StirrupSwing`, where the leather leaves the
 * barrel, swings its free run and the iron out, as a rider's leg pushes them;
 * `StirrupLeather` lets the leather out or takes it up; `StirrupLevel` at the
 * eye follows the swing back, so the iron hangs plumb.
 */
export function declareStirrup({
  side,
  fit,
  across,
  barHeight,
  treadHeight,
  ahead,
  stirrupWidth: width,
  stirrupDrop: drop,
  letOut, takeUp, swing, segments,
  color,
  metal: metalColor,
}: IDeclareStirrupProps): ITackForm {
  const { height, depth, thickness, base, steel, leather: cord, clear } = fit;
  const sign: number = side === "left" ? 1 : -1;
  const prefix: string = `stirrup-${side}`;
  const wrap = MEASURE.plus(steel, cord);
  const eye = MEASURE.plus(MEASURE.times(0.5, fit.eye), steel);
  const above = MEASURE.less(MEASURE.less(height, thickness), steel);
  const lower = MEASURE.less(above, MEASURE.times(2, wrap));
  const turn = MEASURE.less(lower, wrap);
  const arch = MEASURE.less(lower, steel);
  const eyeCentre = MEASURE.less(eye, MEASURE.times(0.5, steel));
  const half = MEASURE.plus(MEASURE.times(0.5, width), steel);
  /** The bar, over the edge of the saddle's twist. */
  const bar = (z: Measure): ITackForm.Bound<IAutoMovieModelAnchor> =>
    placeTackBack({
      x: MEASURE.times(sign, MEASURE.times(0.5, across)),
      y: barHeight,
      z,
    });
  /** The middle of the tread's top, clear of the barrel. */
  const tread = (z: Measure): ITackForm.Bound<IAutoMovieModelAnchor> =>
    placeTackBeside(placeTackBack({ y: treadHeight, z }), sign, clear);
  const metal = { color: metalColor, share: 0 } as const;
  const leather = { color, share: 0 } as const;
  const last = MEASURE.less(segments, 1);
  const bearing: string = `${prefix}-bearing`;
  /** A place on the iron from the middle of the tread's top. */
  const iron = (x: Measure, y: Measure): ITackForm.Bound<IAutoMovieModelAnchor> => ({
    part: prefix,
    align: { y: "max" },
    offset: { x, y },
  });
  const rail = (id: string, from: IPlace, to: IPlace): ITackForm.Bound<IBarRow> => ({
    id,
    ...metal,
    radius: steel,
    round: true,
    from: iron(...from),
    to: iron(...to),
  });
  const runs = [
    { run: `leather-${side}-aft`, z: MEASURE.times(-1, wrap), align: { y: "min" } },
    { run: `leather-${side}-fore`, z: wrap, align: { y: "max" } },
  ] as const;

  const hung: ITackForm.Bound<IAutoMovieModelElement>[] = [
    {
      id: prefix,
      ...metal,
      shape: { type: "box", width, height: thickness, depth },
    },
    {
      id: `${prefix}-base`,
      ...metal,
      shape: {
        type: "box",
        width: MEASURE.times(2, half),
        height: MEASURE.times(base, thickness),
        depth,
      },
    },
    // Each branch's half stock lies inside the rim, clear of the tread.
    ...([1, -1] as const).map(
      (end): ITackForm.Bound<IAutoMovieModelElement> => ({
        id: `${prefix}-arch-${end}`,
        ...metal,
        shape: {
          type: "path",
          radius: MEASURE.times(0.5, steel),
          round: true,
          points: [
            {
              x: MEASURE.times(end, MEASURE.less(half, MEASURE.times(0.5, steel))),
              y: MEASURE.times(-1, steel),
              z: 0,
            },
            {
              center: { x: MEASURE.times(end, eyeCentre), y: steel },
              radii: {
                x: MEASURE.less(half, eye),
                y: arch,
              },
              from: end > 0 ? 0 : 180,
              to: 90,
              segments: 3,
            },
          ],
        },
      }),
    ),
    ...declareBars([
      ...([1, -1] as const).map((end) =>
        rail(
          `${prefix}-eye-${end}`,
          [MEASURE.times(end, eye), lower],
          [MEASURE.times(end, eye), above],
        ),
      ),
      rail(bearing, [MEASURE.times(-1, eye), lower], [eye, lower]),
      rail(`${prefix}-crown`, [MEASURE.times(-1, eye), above], [eye, above]),
    ]),
    // The two runs meet under the round rail.
    {
      id: `leather-${side}-turn`,
      ...leather,
      shape: {
        type: "path",
        radius: cord,
        round: true,
        points: [
          { x: 0, y: lower, z: MEASURE.times(-1, wrap) },
          { x: 0, y: turn, z: MEASURE.times(-1, wrap) },
          { x: 0, y: turn, z: wrap },
          { x: 0, y: lower, z: wrap },
        ],
      },
    },
  ];

  /** Where the leather leaves the barrel, midway between its two runs. */
  const leaves: ITackForm.Bound<IAutoMovieModelAnchor> = {
    part: { path: [runs[0].run], feature: last },
    align: { y: "max" },
    axes: "model",
    offset: { z: wrap },
  };
  const out = { x: 0, y: 0, z: sign };
  const along = { x: sign, y: 0, z: 0 };
  return {
    parts: [
      ...hung,
      ...declareBars([
        {
          id: `${prefix}-bar`,
          ...metal,
          radius: steel,
          round: true,
          from: bar(MEASURE.less(ahead, wrap)),
          to: bar(MEASURE.plus(ahead, wrap)),
        },
      ]),
      ...runs.map(
        ({ run, z, align }): ITackForm.Bound<IAutoMovieModelElement> => ({
          id: run,
          ...leather,
          shape: {
            type: "strap",
            round: "trunk",
            plane: {
              ...tread(MEASURE.plus(ahead, z)),
              facing: { out: { x: 0, y: 0, z: 1 } },
            },
            toward: along,
            from: { part: `${prefix}-bar`, align },
            to: { part: bearing, axes: "model", offset: { z } },
            radius: cord,
            segments,
            loose: true,
          },
        }),
      ),
    ],
    connections: [
      {
        parent: tread(ahead),
        child: { part: prefix, align: { y: "max" } },
      },
      {
        parent: { part: prefix, align: { y: "min" } },
        child: { part: `${prefix}-base`, align: { y: "min" } },
      },
      ...[
        `${prefix}-arch-1`,
        `${prefix}-arch--1`,
        `leather-${side}-turn`,
      ].map((part) => ({ parent: iron(0, 0), child: { part } })),
    ],
    fits: [
      { parts: [prefix, `${prefix}-base`], depth: MEASURE.times(base, thickness) },
      {
        parts: [
          prefix,
          `${prefix}-base`,
          `${prefix}-arch-1`,
          `${prefix}-arch--1`,
          `${prefix}-eye-1`,
          `${prefix}-eye--1`,
          bearing,
        ],
        depth: steel,
      },
      {
        parts: [`${prefix}-eye-1`, `${prefix}-eye--1`, bearing, `${prefix}-crown`],
        depth: MEASURE.times(2, steel),
      },
    ],
    lines: runs.map(({ run, z }) => ({
      id: `${run}-free`,
      ...leather,
      from: { part: { path: [run], feature: last }, align: { y: "max" } },
      to: { part: bearing, axes: "model", offset: { z } },
      radius: cord,
    })),
    joints: [
      {
        id: `${side}StirrupSwing`,
        kind: "hinge",
        at: { ...leaves, facing: { out, along } },
        carries: [],
        travel: swing,
        rides: null,
      },
      {
        id: `${side}StirrupLeather`,
        kind: "slider",
        at: { ...leaves, facing: { out, along: { to: { part: bearing } } } },
        carries: [],
        travel: letOut,
        reverse: takeUp,
        rides: `${side}StirrupSwing`,
      },
      {
        id: `${side}StirrupLevel`,
        kind: "hinge",
        at: { part: bearing, axes: "model", facing: { out, along } },
        carries: hung.map(({ id }) => id),
        travel: swing,
        reverse: swing,
        rides: `${side}StirrupLeather`,
      },
    ],
    couplings: [
      {
        type: "sum",
        id: `${side}StirrupPlumb`,
        terms: [`${side}StirrupLevel`, `${side}StirrupSwing`].map((of) => ({ coordinate: { of }, factor: 1 })),
        range: { least: 0, most: 0 },
      },
    ],
    sites: [
      {
        id: `${side}Stirrup`,
        materialPart: prefix,
        at: iron(0, 0),
        width,
        depth,
        length: drop,
      },
    ],
  };
}

/** A place on the iron, metres across and above the middle of the tread's top. */
type Measure = ITackForm.Bound<number>;
type IPlace = readonly [x: Measure, y: Measure];
