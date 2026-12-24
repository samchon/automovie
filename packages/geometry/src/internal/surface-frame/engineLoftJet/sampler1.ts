import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { ISurfaceJet1 } from "./ISurfaceJet1";
import { prepareSampler1 } from "./prepareSampler1";

/**
 * Prepare a first-order station-scoped jet reader `(p, s, t)` for a
 * jet-carrying chain at station `s`, matching `sampler(chain, s)` bitwise on
 * `(p, s, t)` and warning/refusal parity while skipping unused second-order
 * derivatives.
 */
export function sampler1(
  chain: IAutoMovieLoftChain,
  s: number,
): IAutoMovieResult<
  (t: number) => IAutoMovieResult<ISurfaceJet1, IAutoMovieGeometryError, null>,
  IAutoMovieGeometryError,
  null
> {
  const prepared: ReturnType<typeof prepareSampler1> = prepareSampler1(
    chain,
    s,
    false,
  );
  if (!prepared.success) return prepared;
  return {
    ...prepared,
    value: prepared.value.read,
  };
}
