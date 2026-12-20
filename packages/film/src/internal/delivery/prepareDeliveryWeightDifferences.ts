import type {
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieMeshPartSkin,
  IAutoMovieMeshSkin,
} from "@automovie/interface";


/**
 * Place each joint's signed change at its first positive source slot.
 * Source duplicates are combined in the same order as normalization.
 * The correspondence depends on geometry alone, never on instance or pose.
 */
export function prepareDeliveryWeightDifferences(
  source: IAutoMovieMeshSkin | IAutoMovieMeshPartSkin,
  packed: Pick<IAutoMovieFilmDeliveryGeneration.IInfluence, "weights" | "indices">,
): Float64Array {
  const width: number = "influences" in source ? (source.influences ?? 4) : 4;
  const differences: Float64Array = new Float64Array(source.weights.length);
  for (let start: number = 0; start < differences.length; start += width) {
    for (let row: number = start; row < start + width; ++row) {
      const value: number = source.weights[row]!;
      if (value === 0) continue;
      const id: number = source.boneIndices[row]!;
      let slot: number = start;
      while (
        slot < row &&
        (source.boneIndices[slot] !== id ||
        source.weights[slot] === 0)
      )
        ++slot;
      differences[slot] = differences[slot]! - value;
    }
    const offset: number = 4 * (start / width);
    for (let bank: number = 0; bank < packed.indices.length; ++bank)
      for (let i: number = offset; i < offset + 4; ++i) {
        const weight: number = packed.weights[bank]![i]!;
        if (weight === 0) continue;
        const id: number = packed.indices[bank]![i]!;
        for (let row: number = start; row < start + width; ++row)
          if (source.boneIndices[row] === id && source.weights[row] !== 0) {
            differences[row] = differences[row]! + weight;
            break;
          }
      }
  }
  return differences;
}
