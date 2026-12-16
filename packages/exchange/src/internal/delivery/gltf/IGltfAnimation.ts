import type { IGltfChannel } from "./IGltfChannel";
import type { IGltfAnimationSampler } from "./IGltfAnimationSampler";

/** Independent clip in seconds from zero. */
export interface IGltfAnimation {
  /** Output ID chosen by the request. */
  readonly name: string;
  /** Node property bindings. */
  readonly channels: IGltfChannel[];
  /** Time and output accessor associations. */
  readonly samplers: IGltfAnimationSampler[];
}
