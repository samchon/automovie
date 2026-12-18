import type { IAutoMovieModelShapeGrowth } from "@automovie/interface";

import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type { IPlantingLimb } from "../../planting-mesh/IPlantingLimb";
import { meshPlantingWood } from "../../planting-mesh/meshPlantingWood";
import type { IModelForm } from "../IModelForm";
import type { IModelGrownLimb } from "./IModelGrownLimb";
import type { IModelGrowth } from "./IModelGrowth";
import { growModelLimbs } from "./growModelLimbs";

/**
 * The drawn wood of a grown plant: the limbs of {@link growModelLimbs} swept by
 * the service that draws a planting's. A limb and those a `fork` carries it on
 * as are one tube with no cap between them: ez-tree `dcf309bd86` (MIT,
 * `src/lib/tree.js`) grows a deciduous terminal branch from its parent's last
 * section in `#growBranch`, and `#meshBranch` sweeps each as a cylinder without
 * end caps. Any other limb starts on the axis of the one that bears it and is
 * no thicker, so its first ring lies inside that one.
 *
 * @throws {Error} If the plant cannot grow or be drawn.
 */
export function formModelGrowth(shape: IAutoMovieModelShapeGrowth): IModelForm {
  const grown: IModelGrowth = growModelLimbs(shape);
  const growth: readonly IModelGrownLimb[] = grown.limbs;
  const known: Map<number, IModelGrownLimb> = new Map(
    growth.map((limb: IModelGrownLimb): [number, IModelGrownLimb] => [limb.key, limb]),
  );
  const carried: Set<number> = new Set(
    growth.flatMap(({ next }: IModelGrownLimb): number[] => (next === null ? [] : [next])),
  );
  const limbs: IPlantingLimb[] = growth
    .filter(({ key }: IModelGrownLimb): boolean => !carried.has(key))
    .map((first: IModelGrownLimb): IPlantingLimb => {
      const chain: IModelGrownLimb[] = [first];
      for (let at: IModelGrownLimb = first; at.next !== null; chain.push(at))
        at = known.get(at.next)!;
      // Each limb carried on starts on the last ring of the one before it.
      const rings: IModelGrownLimb.IRing[] = chain.flatMap(
        ({ rings }: IModelGrownLimb, i: number): IModelGrownLimb.IRing[] =>
          i === 0 ? [...rings] : rings.slice(1),
      );
      return {
        branches: chain.map(({ key, parent, level, rings }: IModelGrownLimb) => ({
          id: String(key),
          parent: parent === null ? null : String(parent),
          level,
          start: rings[0]!.position,
          end: rings.at(-1)!.position,
          radiusStart: rings[0]!.radius,
          radiusEnd: rings.at(-1)!.radius,
          pruned: false,
        })),
        sides: first.sides,
        points: rings.map((ring) => ring.position),
        radii: rings.map((ring) => ring.radius),
        rooted: first.parent === null,
      };
    });
  const count = { vertices: 0, triangles: 0 };
  for (const { sides, points, rooted } of limbs) {
    const ends: number = rooted ? 2 : 1;
    count.vertices += points.length * (sides + 1) + ends * sides;
    count.triangles += 2 * sides * (points.length - 1) + ends * (sides - 2);
  }
  const mesh = meshPlantingWood(limbs, count);
  if (!mesh.success) throw new Error(readGeometryFailureReason(mesh));
  return {
    solids: [],
    drawn: { type: "mesh", mesh: mesh.value },
    surface: null,
    nested: null,
    growth: grown,
  };
}
