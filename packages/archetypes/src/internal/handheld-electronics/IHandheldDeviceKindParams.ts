import type { HandheldDeviceDimension } from "./HandheldDeviceDimension";
import type { HandheldDeviceKind } from "./HandheldDeviceKind";
import type { IHandheldDeviceKindModels } from "./IHandheldDeviceKindModels";

/** One kind's parameters, offering only the models that kind reads. */
export interface IHandheldDeviceKindParams<K extends HandheldDeviceKind> extends Partial<
  Record<HandheldDeviceDimension, number>
> {
  /** Selects the producer and its bands or catalogue. */
  kind: K;

  /**
   * Catalogue choice for camera, tablet or radio. Saved phone and remote
   * recipes ignore this field. Their named inputs require its omission.
   */
  model?: IHandheldDeviceKindModels[K];

  /** Scene object ID, defaulting to `device`. */
  id?: string;
}
