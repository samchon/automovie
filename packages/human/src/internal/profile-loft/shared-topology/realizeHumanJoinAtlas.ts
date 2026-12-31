import { AutoMovieGeometryBicubicAtlasOperations } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { boundHumanPatch } from "./boundHumanPatch";
import { prepareHumanJoinBand } from "./prepareHumanJoinBand";

/**
 * A periodic band from the actual meridians used to fit the skin.
 * Differentiate the four complete controls around the section. Thus the
 * two inner controls differentiate L D, including both L' D and L D'.
 * One physical cubic owns both sides of every meridian, including wrap.
 */
export function realizeHumanJoinAtlas(
  name: string,
  lines: readonly (readonly AutoMovieVector3Tuple[])[],
  tolerance: number,
  maxCells: number,
  stepMm: number,
  maxDepth: number,
): {
  readonly surface: ReturnType<typeof AutoMovieGeometryBicubicAtlasOperations.realizeBicubicAtlas64>;
  readonly bounds: readonly ReturnType<typeof boundHumanPatch>[];
} {
  const n: number = lines.length;
  const band = prepareHumanJoinBand(lines);
  const controls: IAutoMovieVector3[] = band.controls.map(([x, y, z]) => ({ x: x / 1000, y: y / 1000, z: z / 1000 }));
  const patches: IAutoMovieBicubicAtlasGeometry["patches"] = [];
  const boundaryAuthorities: NonNullable<IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]> = [];
  const boundaryBindings: NonNullable<IAutoMovieBicubicAtlasGeometry["boundaryBindings"]> = [];
  const sides = [[0, 1, 2, 3], [3, 7, 11, 15], [12, 13, 14, 15], [0, 4, 8, 12]] as const;
  for (let i: number = 0; i < n; ++i) {
    const id: string = `${name}.${i}`;
    const controlIds = band.ids(i);
    patches.push({ id, controlIds });
    for (const side of [0, 1, 2, 3] as const) {
      const authority: string = side === 1 ? `${name}.${(i + 1) % n}.3` : `${id}.${side}`;
      if (side !== 1) {
        const [a, b, c, d] = sides[side];
        boundaryAuthorities.push({
          id: authority, controlIds: [controlIds[a]!, controlIds[b]!, controlIds[c]!, controlIds[d]!],
        });
      }
      boundaryBindings.push({ patch: id, side, authority, normalFan: name, start: 0, end: 1 });
    }
  }
  const bounds = patches.map(({ controlIds }) =>
    boundHumanPatch(controlIds.map((id): AutoMovieVector3Tuple => {
      const { x, y, z } = controls[id]!;
      return [x * 1000, y * 1000, z * 1000];
    }), tolerance * 1000, stepMm, maxDepth));
  const surface = AutoMovieGeometryBicubicAtlasOperations.realizeBicubicAtlas64({
    type: "bicubic-atlas", topologyDomain: name, controls, patches, boundaryAuthorities,
    boundaryBindings, tolerance, maxCells, maxVertices: 4 * maxCells,
  }, { retainTriangleParameters: true, retainPatchCoefficients: true });
  return { surface, bounds };
}
