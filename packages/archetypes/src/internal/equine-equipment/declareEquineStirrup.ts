import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { EQUINE_HARNESS_ESTIMATES } from "./EQUINE_HARNESS_ESTIMATES";
import { EQUINE_STIRRUP_FILLIS } from "./EQUINE_STIRRUP_FILLIS";
import { EQUINE_STIRRUP_HANG } from "./EQUINE_STIRRUP_HANG";
import { EQUINE_STIRRUP_LEATHER_RADIUS } from "./EQUINE_STIRRUP_LEATHER_RADIUS";
import { EQUINE_STIRRUP_STEEL_RADIUS } from "./EQUINE_STIRRUP_STEEL_RADIUS";
import { EQUINE_STIRRUP_TREAD } from "./EQUINE_STIRRUP_TREAD";
import { EQUINE_TACK_METAL } from "./EQUINE_TACK_METAL";
import type { IDeclareEquineStirrupProps } from "./IDeclareEquineStirrupProps";
import type { IEquineTackForm } from "./IEquineTackForm";

/**
 * The tread, arch, eye and leather of one conventional stirrup.
 *
 * WO2007052127A1, figures 1 and 2, shows the tread at the bases of the arch and
 * opening 301 for the leather above the foot. AJ Tack's Fillis iron gives the
 * overall height and eye width
 * (ajtack.com/products/aj-tack-stainless-steel-fillis-stirrup-irons). An
 * elliptical arch and round stock approximate the outline and thickness. The
 * leather's two runs lie on the barrel from the saddle's bar and close under the
 * eye's lower rail. The drop places the tread, including the iron.
 *
 * The iron hangs on its leather. `StirrupSwing`, where the leather leaves the
 * barrel, swings its free run and the iron out, as a rider's leg pushes them;
 * `StirrupLeather` lets the leather out or takes it up; `StirrupLevel` at the
 * eye follows the swing back, so the iron hangs plumb.
 */
export function declareEquineStirrup({
  side,
  bar,
  tread,
  ahead,
  width,
  drop,
  leathers,
  color,
}: IDeclareEquineStirrupProps): IEquineTackForm {
  const steel: number = EQUINE_STIRRUP_STEEL_RADIUS;
  const sign: number = side === "left" ? 1 : -1;
  const prefix: string = `stirrup-${side}`;
  const { depth, thickness } = EQUINE_STIRRUP_TREAD;
  const wrap: number = sumArchetypeTerms([1, steel], [1, EQUINE_STIRRUP_LEATHER_RADIUS]);
  const eye: number = sumArchetypeTerms([0.5, EQUINE_STIRRUP_FILLIS.eye], [1, steel]);
  const above: number = sumArchetypeTerms(
    [1, EQUINE_STIRRUP_FILLIS.height],
    [-1, thickness],
    [-1, steel],
  );
  const lower: number = sumArchetypeTerms([1, above], [-2, wrap]);
  const negWrap: number = sumArchetypeTerms([-1, wrap]);
  const negEye: number = sumArchetypeTerms([-1, eye]);
  const negSteel: number = sumArchetypeTerms([-1, steel]);
  const turn: number = sumArchetypeTerms([1, lower], [-1, wrap]);
  const arch: number = sumArchetypeTerms([1, lower], [-1, steel]);
  const eyeCentre: number = sumArchetypeTerms([1, eye], [-0.5, steel]);
  const half: number = sumArchetypeTerms([0.5, width], [steel]);
  const metal = { color: EQUINE_TACK_METAL, share: 0 } as const;
  const leather = { color, share: 0 } as const;
  const last: number = EQUINE_HARNESS_ESTIMATES.arc - 1;
  const bearing: string = `${prefix}-bearing`;
  // A drop authored outside the read leathers widens their range to it: the
  // leather lets out by the longest leather over the drop, or not at all.
  const letOut: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -1, powers: { short: 1 } }] },
    {
      short: AutoMovieCoreModelCompiler.derive(
        {
          terms: [
            { factor: 1, powers: { drop: 1 } },
            { factor: -1, powers: { longest: 1 } },
          ],
          most: 0,
        },
        { drop, longest: leathers[1] },
      ),
    },
  );
  const up: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { drop: 1 } },
        { factor: -1, powers: { shortest: 1 } },
      ],
    },
    { drop, shortest: leathers[0] },
  );

  /** A place on the iron from the middle of the tread's top. */
  const iron = (x: number, y: number): IAutoMovieModelAnchor => ({
    part: prefix,
    align: { y: "max" },
    offset: { x, y },
  });
  const rail = (id: string, from: IPlace, to: IPlace): IBarRow => ({
    id,
    ...metal,
    radius: steel,
    round: true,
    from: iron(...from),
    to: iron(...to),
  });
  const runs = [
    { run: `leather-${side}-aft`, z: negWrap, align: { y: "min" } },
    { run: `leather-${side}-fore`, z: wrap, align: { y: "max" } },
  ] as const;

  const hung: IAutoMovieModelElement[] = [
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
        width: sumArchetypeTerms([2, half]),
        height: thickness / 2,
        depth,
      },
    },
    // Each branch's half stock lies inside the rim, clear of the tread.
    ...([1, -1] as const).map(
      (end): IAutoMovieModelElement => ({
        id: `${prefix}-arch-${end}`,
        ...metal,
        shape: {
          type: "path",
          radius: steel / 2,
          round: true,
          points: [
            {
              x: sumArchetypeTerms([end, half], [-end / 2, steel]),
              y: negSteel,
              z: 0,
            },
            {
              center: { x: sumArchetypeTerms([end, eyeCentre]), y: steel },
              radii: {
                x: sumArchetypeTerms([1, half], [-eye]),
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
          [sumArchetypeTerms([end, eye]), lower],
          [sumArchetypeTerms([end, eye]), above],
        ),
      ),
      rail(bearing, [negEye, lower], [eye, lower]),
      rail(`${prefix}-crown`, [negEye, above], [eye, above]),
    ]),
    // The two runs meet under the round rail.
    {
      id: `leather-${side}-turn`,
      ...leather,
      shape: {
        type: "path",
        radius: EQUINE_STIRRUP_LEATHER_RADIUS,
        round: true,
        points: [
          { x: 0, y: lower, z: negWrap },
          { x: 0, y: turn, z: negWrap },
          { x: 0, y: turn, z: wrap },
          { x: 0, y: lower, z: wrap },
        ],
      },
    },
  ];

  /** Where the leather leaves the barrel, midway between its two runs. */
  const leaves: IAutoMovieModelAnchor = {
    part: `${runs[0].run}-${last}`,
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
          from: bar(sumArchetypeTerms([1, ahead], [-1, wrap])),
          to: bar(sumArchetypeTerms([1, ahead], [1, wrap])),
        },
      ]),
      ...runs.map(
        ({ run, z, align }): IAutoMovieModelElement => ({
          id: run,
          ...leather,
          shape: {
            type: "strap",
            round: "trunk",
            plane: {
              ...tread(sumArchetypeTerms([1, ahead], [1, z])),
              facing: { out: { x: 0, y: 0, z: 1 } },
            },
            toward: along,
            from: { part: `${prefix}-bar`, align },
            to: { part: bearing, axes: "model", offset: { z } },
            radius: EQUINE_STIRRUP_LEATHER_RADIUS,
            segments: EQUINE_HARNESS_ESTIMATES.arc,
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
    lines: runs.map(({ run, z }) => ({
      id: `${run}-free`,
      ...leather,
      from: { part: `${run}-${last}`, align: { y: "max" } },
      to: { part: bearing, axes: "model", offset: { z } },
      radius: EQUINE_STIRRUP_LEATHER_RADIUS,
    })),
    joints: [
      {
        id: `${side}StirrupSwing`,
        kind: "hinge",
        at: { ...leaves, facing: { out, along } },
        carries: [],
        travel: EQUINE_STIRRUP_HANG,
        rides: null,
      },
      {
        id: `${side}StirrupLeather`,
        kind: "slider",
        at: { ...leaves, facing: { out, along: { to: { part: bearing } } } },
        carries: [],
        travel: letOut,
        ...(up > 0 ? { reverse: up } : {}),
        rides: `${side}StirrupSwing`,
      },
      {
        id: `${side}StirrupLevel`,
        kind: "hinge",
        at: { part: bearing, axes: "model", facing: { out, along } },
        carries: hung.map(({ id }) => id),
        travel: EQUINE_STIRRUP_HANG,
        reverse: EQUINE_STIRRUP_HANG,
        rides: `${side}StirrupLeather`,
        follows: { type: "ratio", id: `${side}StirrupSwing`, ratio: -1 },
      },
    ],
    sites: [
      {
        id: `${side}Stirrup`,
        kind: "stirrup",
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
type IPlace = readonly [x: number, y: number];
