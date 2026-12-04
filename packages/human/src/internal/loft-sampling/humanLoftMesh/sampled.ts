import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { IAutoMovieHumanLoftMesh, IAutoMovieLoftChain } from "@automovie/interface";

import { create } from "./create";
import { fans } from "./fans";

export function sampled(
  chain: IAutoMovieLoftChain,
  stations: readonly number[],
  phases: number,
): IAutoMovieHumanLoftMesh.IContext {
  const mesh: IAutoMovieHumanLoftMesh.IContext = create();
  const around: number[] = Array.from(
    { length: phases },
    (_: unknown, k: number): number => (2 * Math.PI * k) / phases,
  );
  for (const station of stations)
    for (const p of AutoMovieEngineLoftChain.ring(chain, station, around))
      mesh.positions.push(p[0]!, p[1]!, p[2]!);
  for (let i: number = 0; i + 1 < stations.length; ++i)
    for (let k: number = 0; k < phases; ++k) {
      const a: number = i * phases + k;
      const c: number = i * phases + ((k + 1) % phases);
      mesh.indices.push(a, a + phases, c + phases, a, c + phases, c);
    }
  fans(
    [chain.pole, chain.opposite],
    stations.length,
    phases,
    mesh.positions,
    mesh.indices,
  );
  return mesh;
}
