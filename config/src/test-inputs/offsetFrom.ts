import type { IVector } from "./IVector.ts";
import { identityRotation } from "./identityRotation.ts";

/** A frame beside another one. */
export function offsetFrom<const Frame>(
  from: Frame,
  position: IVector,
  rotation: IVector & { readonly w: number } = identityRotation(),
) {
  return { type: "offset" as const, from, by: { position, rotation } };
}
