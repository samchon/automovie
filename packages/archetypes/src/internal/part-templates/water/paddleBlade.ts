import type { IPaddleBlade } from "../../watercraft-geometry/IPaddleBlade";
import { product } from "../mechanism/product";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";

/**
 * The two halves of a paddle's blade along `X`, of even thickness, which meet at a centre ridge.
 *
 * @param outline Its stations from the shaft to its tip.
 * @param size The place of its root along `X` and its sizes, metres.
 * @param way The way it points along `X`.
 */
export function paddleBlade(
  material: IPartSolid["material"],
  outline: IPaddleBlade,
  size: Readonly<
    Record<
      "root" | "bladeLength" | "bladeWidth" | "bladeThickness" | "bladeRidge" | "shaftDiameter",
      PartMeasure
    >
  >,
  way: -1 | 1,
): Readonly<Record<"bladeFront" | "bladeBack", IPartSolid>> {
  const stations: readonly (readonly [x: PartMeasure, half: PartMeasure, rise: PartMeasure])[] = [
    [size.root, times(outline.root, size.shaftDiameter), 0],
    ...[outline.shoulder, outline.round, { along: 1, ...outline.tip }].map(
      ({ along, half, rise }) =>
        [
          plus(size.root, product(times(way, along), size.bladeLength)),
          times(half, size.bladeWidth),
          times(rise, size.bladeRidge),
        ] as const,
    ),
  ];
  const half = (side: -1 | 1): IPartSolid => ({
    ...BY_VOLUME,
    material,
    at: [0, 0, 0],
    shape: {
      type: "loft",
      outer: stations.map(([x, reach, rise]) => {
        const z: PartMeasure = times(side, reach);
        return [
          { x, y: rise, z: 0 },
          { x, y: 0, z },
          { x, y: times(-1, size.bladeThickness), z },
          { x, y: minus(rise, size.bladeThickness), z: 0 },
        ];
      }),
    },
  });
  return { bladeFront: half(1), bladeBack: half(-1) };
}
