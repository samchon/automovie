import { CHANNEL_BOUNDS } from "./CHANNEL_BOUNDS";
import type { IChannelField } from "./IChannelField";
import { heldChannel } from "./heldChannel";

/** The fields that the records of a camera, a light and a material share. */
export const CHANNEL_VALUES: {
  readonly color: IChannelField.IValue<"color">;
  readonly flag: IChannelField.IValue<"flag">;

  /** The place in a `transform`. */
  readonly position: IChannelField.IValue<"vector">;

  /** The turn in a `transform`. */
  readonly rotation: IChannelField.IValue<"rotation">;
  readonly id: IChannelField.IHeld;
  readonly picture: IChannelField.IHeld;
  readonly frame: IChannelField.IHeld;
} = {
  color: {
    type: "value",
    value: "color",
    unit: "",
    bounds: CHANNEL_BOUNDS.share,
  },
  flag: { type: "value", value: "flag", unit: "", bounds: CHANNEL_BOUNDS.share },
  position: {
    type: "value",
    value: "vector",
    unit: "m",
    bounds: CHANNEL_BOUNDS.any,
    at: ["transform", "translation"],
  },
  rotation: {
    type: "value",
    value: "rotation",
    unit: "",
    bounds: { min: -1, max: 1, inclusiveMin: true },
    at: ["transform", "rotation"],
  },
  id: heldChannel("a name"),
  picture: heldChannel("a picture"),
  frame: heldChannel(
    "a frame, of which only the position and the rotation have an address",
  ),
};
