import { localMeshPlace } from "../../internal/mesh-follow/localMeshPlace";

/**
 * Descend the incident faces from a retained face, without jumping between
 * disconnected sheets. Supply one mark per face and a fresh nonzero stamp.
 * Equal gaps prefer the earlier face. Offsets affect ordering only.
 */
export function local(...args: Parameters<typeof localMeshPlace>): ReturnType<typeof localMeshPlace> {
  return localMeshPlace(...args);
}
