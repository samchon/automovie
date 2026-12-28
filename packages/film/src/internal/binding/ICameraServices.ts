import type { exposure } from "../camera/exposure";
import type { placeCamera } from "../camera/placeCamera";
import type { projection } from "../camera/projection";

/** Public camera service entry points injected into the film query registry. */
export interface ICameraServices {
  readonly projection: typeof projection;
  readonly exposure: typeof exposure;
  readonly frame: typeof placeCamera;
}
