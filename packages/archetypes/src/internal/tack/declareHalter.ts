import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeHalter } from "../../models/animals/equid/AutoMovieArchetypeHalter";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { sheetOf } from "../yielding-parts/sheetOf";
import { HALTER_BUILD } from "./HALTER_BUILD";
import { HALTER_COLORS } from "./HALTER_COLORS";
import { TACK_DRESSES } from "./TACK_DRESSES";

/**
 * Two strap loops round the head and a cheek strap down each side. The crown's
 * top strap unbuckles on the left and turns back about its right end. Straps of
 * a measured `sheet` yield as limp leather webbing.
 */
export function declareHalter(
  { length, radius }: AutoMovieArchetypeHalter.IHead,
  params: AutoMovieArchetypeHalter.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHalter.Affordance,
  AutoMovieArchetypeHalter.Dimension
> {
  const { width, thickness, noseband, buckle, open, mass } = {
    ...HALTER_BUILD,
    ...params.build,
  };
  type Dim = AutoMovieArchetypeHalter.Dimension;
  type Row = IAutoMovieModelDeclaration.IBind<IBoxRow, Dim>;
  const nose = scaled<Dim>(noseband, { dimension: "length" });
  const across = (layers: number) => sum<Dim>(scaled(2, { dimension: "radius" }), scaled(layers, thickness));
  const out = (sign: number) => scaled<Dim>(sign, { dimension: "radius" });
  const colors = { ...HALTER_COLORS, ...params.colors };
  const color: string = colors.strap;
  /** The strap's inner face meets the head's radius on its side. */
  const face = (
    sign: number,
    axis: "x" | "z",
    y: IAutoMovieModelDeclaration.IExpression<Dim>,
  ): Pick<Row, "on" | "by"> => {
    const side = sign > 0 ? "min" : "max";
    const reach = out(sign);
    return axis === "x"
      ? { on: { part: null, offset: { x: reach, y } }, by: { x: side } }
      : { on: { part: null, offset: { y, z: reach } }, by: { z: side } };
  };
  const straps: readonly Row[] = [
    ...(
      [
        ["crown", 0],
        ["noseband", nose],
      ] as const
    ).flatMap(([loop, y]) =>
      ([1, -1] as const).flatMap(
        (sign): Row[] => {
          const top: boolean = loop === "crown" && sign < 0;
          return [
            {
              id: `${loop}-${sign > 0 ? "ventral" : "dorsal"}`,
              color,
              size: [across(2), width, thickness],
              ...face(sign, "z", y),
              ...sheetOf(
                params.sheet,
                "x",
                [top ? "grip" : "seat"],
                top ? { carries: ["buckle"] } : undefined,
              ),
            },
            {
              id: `${loop}-${sign > 0 ? "left" : "right"}`,
              color,
              size: [thickness, width, across(0)],
              ...face(sign, "x", y),
              ...sheetOf(params.sheet, "z", ["seat"]),
            },
          ];
        },
      ),
    ),
    ...([1, -1] as const).map(
      (sign): Row => ({
        id: `cheek-${sign > 0 ? "left" : "right"}`,
        color,
        size: [thickness, difference(nose, width), width],
        on: { part: null, offset: { x: out(sign), y: scaled(0.5, width) } },
        by: { x: sign > 0 ? "min" : "max", y: "min" },
        ...sheetOf(params.sheet, "y", ["seat"]),
      }),
    ),
    {
      // On the crown's top strap, at its left end.
      id: "buckle",
      color: colors.buckle,
      size: [buckle.length, buckle.width, buckle.thickness],
      on: { part: "crown-dorsal", align: { x: "max", z: "min" } },
      by: { x: "max", z: "max" },
    },
  ];
  const { parts, connections } = declareBoxes<Dim>(straps);
  return dressModel<AutoMovieArchetypeHalter.Affordance, AutoMovieArchetypeHalter.Dimension>({
    type: "model",
    location: params.location,
    id: params.id ?? "halter",
    name: "halter",
    draw: {
      family: "halter",
      units: { length: "m", radius: "m", width: "m", loopLength: "m", halfWidth: "m" },
      fixed: { length, radius, width },
      laws: {
        loopLength: { operator: "/", left: { dimension: "width" }, right: noseband },
        halfWidth: scaled(0.5, { dimension: "width" }),
      },
      limits: {
        length: {
          unit: "m", minimum: "loopLength", maximum: null,
          required: true, open: "minimum", source: "The cheek has positive length between both loops.",
        },
        radius: {
          unit: "m", minimum: "halfWidth", maximum: null, required: true,
          source: "The cheek strap fits within the side of the head.",
        },
      },
    },
    parts,
    connections,
    joints: [
      {
        id: "open",
        kind: "hinge",
        // Where the top strap meets the right one, so it turns away from the head.
        at: {
          part: null,
          offset: { x: scaled(-1, sum({ dimension: "radius" }, thickness)), z: scaled(-1, { dimension: "radius" }) },
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        carries: ["crown-dorsal", "buckle"],
        travel: open,
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "crown-dorsal",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        aperture: thickness,
      },
      { id: "seat", at: { part: null } },
    ]),
    physics: { mass, material: "leather" },
  }, params.detail, TACK_DRESSES.halter);
}
