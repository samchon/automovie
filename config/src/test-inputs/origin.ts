import { identityRotation } from "./identityRotation.ts";

/** Keep the transform local to the trial that owns it. */
export function origin() {
  return {
    position: { x: 0, y: 0, z: 0 },
    rotation: identityRotation(),
  };
}
