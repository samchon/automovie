import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IPaddleBladeBuild } from "./IPaddleBladeBuild";
import { listPaddleStations } from "./listPaddleStations";

/**
 * Round each face of the blade from its ridge to its edges and thin it toward
 * them. The ridge, the outline and the back of the edges stay where they are.
 */
export function drawPaddleBlade<D extends string>(
  blade: IPaddleBladeBuild<D>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] {
  const { id, thickness, direction } = blade;
  const stations = listPaddleStations(blade);
  return (
    [
      ["left", -1],
      ["right", 1],
    ] as const
  ).flatMap(([side, sign]) => {
    const sections = stations.map(({ x, half, rise }) => {
      const across = (share: number) => scaled(scaled<never>(sign, share), half);
      return AutoMovieArchetypeSketch.section<D>(x, [
        { point: [0, rise], corner: true },
        { point: [across(0.5), difference(scaled(0.75, rise), scaled(0.15, thickness))] },
        { point: [across(1), scaled(-0.6, thickness)], corner: true },
        { point: [across(1), scaled(-1, thickness)], corner: true },
        { point: [across(0.5), difference(scaled(0.75, rise), thickness)] },
        { point: [0, difference(rise, thickness)], corner: true },
      ]);
    });
    return sections.slice(1).map((outer, feature) => {
      const inner = sections[feature]!;
      return {
        part: { path: [`${id}-${side}`], feature },
        // The stations of a loft increase, whichever way the blade points.
        form: AutoMovieArchetypeSketch.loft<D>(direction === 1 ? [inner, outer] : [outer, inner], {
          type: "straight",
          origin: { x: 0, y: 0, z: 0 },
          u: { x: 0, y: 0, z: 1 },
          v: { x: 0, y: 1, z: 0 },
        }),
      };
    });
  });
}
