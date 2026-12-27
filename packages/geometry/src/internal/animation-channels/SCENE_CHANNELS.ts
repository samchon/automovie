import { CAMERA_CHANNELS } from "./CAMERA_CHANNELS";
import type { IChannelField } from "./IChannelField";
import { LIGHT_CHANNELS } from "./LIGHT_CHANNELS";
import { MATERIAL_CHANNELS } from "./MATERIAL_CHANNELS";

/** A scene as an animation addresses it, such as `/lights/<id>/intensity`. */
export const SCENE_CHANNELS: IChannelField.IRecord = {
  type: "record",
  fields: {
    lights: {
      type: "members",
      item: { type: "variants", variants: LIGHT_CHANNELS },
    },
    cameras: {
      type: "members",
      item: { type: "record", fields: CAMERA_CHANNELS },
    },
    materials: {
      type: "members",
      item: { type: "record", fields: MATERIAL_CHANNELS },
    },
  },
};
