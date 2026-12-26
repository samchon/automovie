import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeHalter } from "../../models/animals/equid/AutoMovieArchetypeHalter";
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
  const nose = length * noseband;
  const across = (layers: number) => 2 * radius + layers * thickness;
  const out = (sign: number) => sign * radius;
  const colors = { ...HALTER_COLORS, ...params.colors };
  const color: string = colors.strap;
  /** The strap's inner face meets the head's radius on its side. */
  const face = (
    sign: number,
    axis: "x" | "z",
    y: number,
  ): Pick<IBoxRow, "on" | "by"> => {
    const side = sign > 0 ? "min" : "max";
    const reach: number = out(sign);
    return axis === "x"
      ? { on: { part: null, offset: { x: reach, y } }, by: { x: side } }
      : { on: { part: null, offset: { y, z: reach } }, by: { z: side } };
  };
  const straps: readonly IBoxRow[] = [
    ...(
      [
        ["crown", 0],
        ["noseband", nose],
      ] as const
    ).flatMap(([loop, y]) =>
      ([1, -1] as const).flatMap(
        (sign): IBoxRow[] => {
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
      (sign): IBoxRow => ({
        id: `cheek-${sign > 0 ? "left" : "right"}`,
        color,
        size: [thickness, nose - width, width],
        on: { part: null, offset: { x: out(sign), y: width / 2 } },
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
  const { parts, connections } = declareBoxes(straps);
  return dressModel<AutoMovieArchetypeHalter.Affordance, AutoMovieArchetypeHalter.Dimension>({
    type: "model",
    location: params.location,
    id: params.id ?? "halter",
    name: "halter",
    draw: {
      family: "halter",
      units: { length: "m", radius: "m" },
      fixed: { length, radius },
      limits: {
        length: {
          unit: "m", minimum: width / noseband, maximum: null,
          required: true, open: "minimum", source: "The cheek has positive length between both loops.",
        },
        radius: {
          unit: "m", minimum: width / 2, maximum: null, required: true,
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
          offset: { x: -(radius + thickness), z: -radius },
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
