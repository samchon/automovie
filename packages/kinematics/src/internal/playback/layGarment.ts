import type { AutoMoviePhysicsGarmentMotion as Garment, AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import type { IReplayInput } from "./IReplayInput";

/** Draw a solved garment as the surface that the next one outward rests on. Null for any other cloth. */
export function layGarment(
  { domain, worn }: IReplayInput,
  history: Soft.IHistory | Garment.IHistory,
): Garment.ILayer | null {
  if (!worn || domain.type !== "indexed-cloth" || !("approach" in history)) return null;
  return { id: domain.id, indices: domain.indices, thickness: worn.fabric.thickness, start: domain.rest, history };
}
