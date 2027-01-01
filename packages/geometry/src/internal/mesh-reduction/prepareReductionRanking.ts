import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { scaleByPowerOfTwo } from "../binary64/scaleByPowerOfTwo";
import { fillQuadrics } from "./fillQuadrics";

interface IReductionRanking {
  readonly positions: ArrayLike<number>;
  readonly quadrics: Float64Array;
  readonly roots: readonly (readonly number[])[];
}

// Plane sums contain fourth powers. Leave room for coordinate differences,
// three-component sums and one term per face in a signed index buffer.
const LOW: number = powerOfTwo(-230);
const HIGH: number = powerOfTwo(230);

/** Share the initial vertex stars and plane sums across all candidate meshes. */
export function prepareReductionRanking(
  positions: ArrayLike<number>,
  source: Int32Array,
  count: number,
  reserve?: (bytes: number) => void,
): IReductionRanking {
  const roots: number[][] = Array.from({ length: count }, () => []);
  if (count === 0) return { positions, quadrics: new Float64Array(0), roots };
  for (let i: number = 0; i < source.length; ++i)
    roots[source[i]!]!.push(Math.floor(i / 3));

  // The ranking is homogeneous. Scale it alone, keeping the source vertices
  // intact for all decisions about distance, orientation and topology.
  const origin: [number, number, number] = [
    positions[0]!, positions[1]!, positions[2]!,
  ];
  let reach: number = Math.max(Math.abs(origin[0]), Math.abs(origin[1]), Math.abs(origin[2]));
  for (let i: number = 3; i < positions.length; ++i)
    reach = Math.max(reach, Math.abs(positions[i]!));
  if (reach > HIGH || (reach > 0 && reach < LOW)) {
    const shift: number = -decomposeFiniteBinary64(reach).exponent - 52;
    reserve?.(Float64Array.BYTES_PER_ELEMENT * positions.length);
    const scaled: Float64Array = new Float64Array(positions.length);
    for (let i: number = 0; i < positions.length; ++i)
      scaled[i] = scaleByPowerOfTwo(positions[i]!, shift);
    positions = scaled;
    for (let i: number = 0; i < 3; ++i) origin[i] = scaled[i]!;
  }
  return { positions, quadrics: fillQuadrics(positions, source, count, origin), roots };
}
