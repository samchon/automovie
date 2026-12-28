import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { RITUAL_PROPS_COLORS } from "../ritual-props/RITUAL_PROPS_COLORS";

type Measure = IObjectPart.Measure;
type Corner = Readonly<{ x: Measure; y: Measure }>;

/** Density of an open pile on a thin ground, kilograms per cubic metre. Estimated. */
const PILE: number = 162;

/** How thick the woven figures are drawn and how much of that stands over the mat, of its thickness. */
const FIGURE = { thick: 0.1, over: 0.05 } as const;

/** The places on the mat by the size that tells how far from its near end each lies. */
const ZONES = {
  kneeZone: "kneeDistance",
  palmZone: "palmDistance",
  foreheadZone: "foreheadDistance",
} as const;

/** A mat along `+Z` with a woven border and arch, and a row of tassels on both ends. */
export function declarePrayerMatPart(
  params: AutoMovieArchetypeRitualProps.IPrayerMatPartParams,
  reference: (typeof AutoMovieArchetypeRitualProps.REFERENCE)["prayerMat"],
  stock: AutoMovieArchetypeRitualProps.IMatBuild,
): IAutoMoviePartAssembly {
  // The places tell who uses the mat and change nothing of its mass.
  const { size, kg } = ownSizes(
    {
      width: reference.width,
      length: reference.length,
      thickness: reference.thickness,
      mass: reference.mass,
    },
    params,
    [params.build],
  );
  const { border, arch, tassels } = { ...stock, ...params.build };
  const colors = { ...RITUAL_PROPS_COLORS, ...params.colors };
  const { width, length, thickness } = size;
  const half: Measure = scaled<string>(0.5, length);
  const pile = { matter: "fabric", kgPerM3: PILE } as const;

  // A figure lies on its back, so the far end of the mat is at the lower end of its own plane.
  const figure = (
    outer: readonly Corner[],
    color: string,
    holes?: readonly (readonly Corner[])[],
  ): IObjectPart.IPiece => ({
    ...pile,
    color,
    drawn: true,
    at: [0, scaled<string>(1 + FIGURE.over - 0.5 * FIGURE.thick, thickness), 0],
    turn: OBJECT_TURNS.Y_TO_NEG_Z,
    shape: {
      type: "extrusion",
      outer,
      ...(holes !== undefined ? { holes } : {}),
      depth: scaled<string>(FIGURE.thick, thickness),
    },
    volume: 0,
  });
  const inset = (share: number): readonly Corner[] => {
    const x: Measure = scaled<string>(0.5 - share, width);
    const y: Measure = difference<string>(half, scaled<string>(share, width));
    const [left, near]: readonly [Measure, Measure] = [scaled<string>(-1, x), scaled<string>(-1, y)];
    return [
      { x: left, y: near },
      { x, y: near },
      { x, y },
      { x: left, y },
    ];
  };

  // The tassels hang from a narrow woven edge, X across and Y outward.
  const root: Measure = scaled<string>(tassels.root * tassels.length, length);
  const tip: Measure = scaled<string>(tassels.length, length);
  const comb: readonly Corner[] = [
    { x: scaled<string>(-0.5, width), y: 0 },
    { x: scaled<string>(0.5, width), y: 0 },
    ...Array.from({ length: tassels.count }).flatMap((_, index): readonly Corner[] => {
      const middle: number = 0.5 - (index + 0.5) / tassels.count;
      const reach: number = (0.5 * tassels.width) / tassels.count;
      const [right, left]: readonly [Measure, Measure] = [
        scaled<string>(middle + reach, width),
        scaled<string>(middle - reach, width),
      ];
      return [
        { x: right, y: root },
        { x: right, y: tip },
        { x: left, y: tip },
        { x: left, y: root },
      ];
    }),
  ];
  const fringe = (side: 1 | -1): IObjectPart.IPiece => ({
    ...pile,
    color: colors.tassels,
    at: [0, scaled<string>(0.5 * tassels.thickness, thickness), scaled<string>(side, half)],
    turn: side === 1 ? OBJECT_TURNS.Y_TO_POS_Z : OBJECT_TURNS.Y_TO_NEG_Z,
    shape: { type: "extrusion", outer: comb, depth: scaled<string>(tassels.thickness, thickness) },
    volume: product<string>(
      tassels.length * tassels.thickness * (tassels.root + (1 - tassels.root) * tassels.width),
      width,
      length,
      thickness,
    ),
  });

  return declareObjectPart({
    kg,
    pieces: {
      mat: {
        ...boxPiece([width, thickness, length], {
          ...pile,
          color: colors.mat,
          at: [0, scaled<string>(0.5, thickness), 0],
        }),
        drawing: APPARATUS_DRESSES.matY,
      },
      border: figure(inset(border.from), colors.border, [inset(border.to)]),
      arch: figure(
        arch
          .map(({ across, along }) => ({
            x: scaled<string>(across, width),
            y: scaled<string>(-along, length),
          }))
          .reverse(),
        colors.arch,
      ),
      fringeNear: fringe(-1),
      fringeFar: fringe(1),
    },
    sites: {
      top: {
        at: [0, thickness, 0],
        surface: { type: "rectangle", width, depth: length },
        matter: "fabric",
      },
      ...Object.fromEntries(
        Object.entries(ZONES).map(([name, distance]) => [
          name,
          {
            at: [0, thickness, difference<string>(params[distance] ?? reference[distance], half)],
            surface: {
              type: "rectangle",
              width: params.zoneWidth ?? reference.zoneWidth,
              depth: params.zoneDepth ?? reference.zoneDepth,
            },
            matter: "fabric",
          } satisfies IObjectPart.ISite,
        ]),
      ),
    },
  });
}
