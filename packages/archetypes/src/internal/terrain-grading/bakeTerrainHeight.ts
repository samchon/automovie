import { AutoMovieEngineWorld } from "@automovie/engine";
import type {
  IAutoMovieHeightRule,
  IAutoMovieTerrainRecipe,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * Bake one bounded lattice with a checked vertical mesh approximation error.
 *
 * @param id Stable terrain identity for diagnostics.
 * @param origin Column-zero and row-zero world XZ coordinates in metres.
 * @param size Width and depth in metres.
 * @param pitch Largest allowed spacing in either direction, in metres.
 * @param tolerance Largest permitted vertical error against the bilinear
 *   surface, in metres.
 * @param height Shared grade evaluator in world metres.
 * @param advice Optional sentence the sample-budget refusal gives as its fix,
 *   naming what in the relief drives the lattice and which fields lower it.
 * @returns The canonical sampled support rule used by both scene and world
 *   records.
 * @throws {AutoMovieArchetypeRefusal} At `samples`, valued at the lattice's
 *   sample count, whose feasible maximum is the sample budget.
 * @throws {Error} If the sample spacing is unrepresentable at this world
 *   position or the bake yields no canonical heightfield.
 */
export function bakeTerrainHeight(
  id: string,
  origin: IAutoMovieVector3,
  size: IAutoMovieTerrainRecipe.ISize,
  pitch: number,
  tolerance: number,
  height: (point: IBakeTerrainHeightPoint) => number,
  advice?: string,
): IHeightfield {
  let columns: number = Math.ceil(size.width / pitch);
  let rows: number = Math.ceil(size.depth / pitch);
  let previous: IHeightfield | undefined;
  for (;;) {
    if ((columns + 1) * (rows + 1) > MAX_SAMPLES)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: id,
        axis: "samples",
        value: (columns + 1) * (rows + 1),
        feasible: {
          kind: "range",
          minimum: null,
          maximum: MAX_SAMPLES,
          unit: "samples",
        },
        reason: `Terrain "${id}" needs more than ${MAX_SAMPLES} samples for its feature widths and ${tolerance} m mesh tolerance.`,
        fix:
          advice ??
          "A larger meshTolerance or wider aprons and paths lower the lattice.",
      });
    const x: number =
      previous === undefined ? size.width / columns : previous.spacingX / 2;
    const z: number =
      previous === undefined ? size.depth / rows : previous.spacingZ / 2;
    if (
      origin.x + x === origin.x ||
      origin.z + z === origin.z ||
      origin.x + columns * x - x === origin.x + columns * x ||
      origin.z + rows * z - z === origin.z + rows * z
    )
      throw new Error(
        `Terrain "${id}" has unrepresentable sample spacing at this world position.`,
      );
    let index: number = 0;
    const coarse: IHeightfield | undefined = previous;
    const candidate: IAutoMovieHeightRule = AutoMovieEngineWorld.heightfield({
      id,
      polygon: [],
      origin,
      spacing: { x, z },
      columns: columns + 1,
      rows: rows + 1,
      height: (point: IBakeTerrainHeightPointShape): number => {
        const row: number = Math.floor(index / (columns + 1));
        const column: number = index % (columns + 1);
        ++index;
        return coarse !== undefined && row % 2 === 0 && column % 2 === 0
          ? coarse.samples[(row / 2) * coarse.columns + column / 2]!
          : height(point);
      },
      walkable: true,
    }).height;
    if (candidate.kind !== "heightfield")
      throw new Error(`Terrain "${id}" did not bake a canonical heightfield.`);
    if (maximumBilinearError(candidate) <= tolerance) return candidate;
    previous = candidate;
    columns *= 2;
    rows *= 2;
  }
}

/**
 * Memory budget for one regularly sampled terrain height record.
 */
const MAX_SAMPLES: number = 1_000_000;

/**
 * A stored bilinear terrain lattice.
 */
type IHeightfield = IAutoMovieHeightRule.IHeightfield;

/**
 * Conservative maximum linear-interpolation error over all complete lattice
 * cells.
 */
function maximumBilinearError(rule: IHeightfield): number {
  let error: number = 0;
  for (let row: number = 0; row + 1 < rule.rows; row += 1)
    for (let column: number = 0; column + 1 < rule.columns; column += 1) {
      const near: number = row * rule.columns + column;
      const far: number = near + rule.columns;
      const mixed: number =
        rule.samples[far + 1]! -
        rule.samples[far]! -
        (rule.samples[near + 1]! - rule.samples[near]!);
      error = Math.max(error, Math.abs(mixed) / 4);
    }
  return error;
}

interface IBakeTerrainHeightPoint {
  x: number;
  z: number;
}

interface IBakeTerrainHeightPointShape {
  x: number;
  z: number;
}
