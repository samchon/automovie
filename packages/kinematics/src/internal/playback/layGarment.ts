import type {
  AutoMoviePhysicsGarmentMotion as Garment,
  AutoMoviePhysicsSoftBody as Soft,
} from "@automovie/physics";

import type { IReplayInput } from "./IReplayInput";

/**
 * Draw a solved garment as the surface that the next one outward rests on, with the cuts
 * made in it. Null for any other cloth.
 */
export function layGarment(
  { domain, worn }: IReplayInput,
  history: Soft.IHistory | Garment.IHistory,
): Garment.ILayer | null {
  if (!worn || domain.type !== "indexed-cloth" || !("approach" in
    history))
    return null;
  const { indices, rest } = history.cut?.domain ?? domain;
  return {
    id: domain.id,
    indices,
    thickness: worn.fabric.thickness,
    start: rest,
    history,
  };
}
