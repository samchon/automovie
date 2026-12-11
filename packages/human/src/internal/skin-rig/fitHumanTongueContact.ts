import { AutoMovieEngineSolidVector as Vector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshMorphTarget,
  IAutoMovieSignedMeshQueryHit,
} from "@automovie/interface";

import { HUMAN_MOUTH_CLOSED } from "../head/mouth/HUMAN_MOUTH_CLOSED";
import type { IHumanTongueContactFit } from "./IHumanTongueContactFit";

/**
 * Fit a voiced tongue to its contact and the air side of the posed lining.
 *
 * Correct the miss of the nearest material sample over one tongue thickness.
 * The squared distance profile is cubic smoothstep, flat at both ends.
 * This footprint is an estimate. Project penetrating samples onto the
 * lining (Engwall 2001, section 5), leaving the same numerical clearance
 * as the closed lips. Invert each vertex's skin map to store the resulting
 * field and its normals before skinning. Jaw slides are dense rest deltas.
 */
export function fitHumanTongueContact(input: IHumanTongueContactFit): IAutoMovieMeshMorphTarget {
  const { tongue, posed, matrices, point, target, radius }: IHumanTongueContactFit = input;
  const count: number = posed.length / 3;
  const rest: number[] = tongue.positions;
  let nearest: number = 0;
  let minimum: number = Infinity;
  const distance: Float64Array = new Float64Array(count);
  for (let v: number = 0; v < count; ++v) {
    const i: number = 3 * v;
    const square: number = (rest[i]! - point[0]) ** 2 +
      (rest[i + 1]! - point[1]) ** 2 + (rest[i + 2]! - point[2]) ** 2;
    distance[v] = square;
    if (square < minimum) {
      nearest = i;
      minimum = square;
    }
  }
  const miss: AutoMovieVector3Tuple = [
    target[0] - posed[nearest]!, target[1] - posed[nearest + 1]!, target[2] - posed[nearest + 2]!,
  ];
  function back(v: number, delta: readonly number[], out: number[]): void {
    const m: number = 9 * v;
    const solved: AutoMovieVector3Tuple | null = Vector.solve3(
      [matrices[m]!, matrices[m + 3]!, matrices[m + 6]!],
      [matrices[m + 1]!, matrices[m + 4]!, matrices[m + 7]!],
      [matrices[m + 2]!, matrices[m + 5]!, matrices[m + 8]!],
      [delta[0]!, delta[1]!, delta[2]!],
    );
    if (solved === null) throw new Error(`Singular tongue skin at vertex ${v}`);
    for (let k: number = 0; k < 3; ++k) out[k] = solved[k]!;
  }
  const shift: Float64Array = new Float64Array(posed.length);
  const solved: number[] = [];
  const clearance: number = HUMAN_MOUTH_CLOSED / 1000;
  for (let v: number = 0; v < count; ++v) {
    const i: number = 3 * v;
    const t: number = Math.max(0, 1 - distance[v]! / (radius * radius));
    const w: number = t * t * (3 - 2 * t);
    const p: AutoMovieVector3Tuple = [
      posed[i]! + w * miss[0], posed[i + 1]! + w * miss[1], posed[i + 2]! + w * miss[2],
    ];
    const hit: IAutoMovieSignedMeshQueryHit = input.query(p);
    if (!hit.boundary && hit.signedDistance < clearance)
      for (let k: number = 0; k < 3; ++k) p[k] = hit.point[k]! + clearance * hit.normal[k]!;
    back(v, [p[0] - posed[i]!, p[1] - posed[i + 1]!, p[2] - posed[i + 2]!], solved);
    for (let k: number = 0; k < 3; ++k) {
      shift[i + k] = solved[k]! + (input.original?.positions[i + k] ?? 0);
      posed[i + k] = p[k]!;
    }
  }
  const { positions, normals }: ReturnType<IHumanTongueContactFit["shape"]> = input.shape(shift, input.vertices, {
    at: (v: number, out: number[]): void => {
      for (let k: number = 0; k < 3; ++k) out[k] = posed[3 * v + k]!;
    },
    back,
  });
  return { name: input.name, positions, normals };
}
