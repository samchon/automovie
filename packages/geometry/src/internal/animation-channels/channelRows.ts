import type { IAutoMovieLightChannelBounds } from "@automovie/interface";

import type { IChannelField } from "./IChannelField";

/** Any number. */
export const ANY: IAutoMovieLightChannelBounds = { min: -Infinity, max: Infinity, inclusiveMin: true };

/** Zero or more. */
export const FROM_ZERO: IAutoMovieLightChannelBounds = { min: 0, max: Infinity, inclusiveMin: true };

/** More than zero. */
export const ABOVE_ZERO: IAutoMovieLightChannelBounds = { min: 0, max: Infinity, inclusiveMin: false };

/** A share from none to all. */
export const SHARE: IAutoMovieLightChannelBounds = { min: 0, max: 1, inclusiveMin: true };

export const COLOR: IChannelField.IValue<"color"> = { type: "value", value: "color", unit: "", bounds: SHARE };

export const FLAG: IChannelField.IValue<"flag"> = { type: "value", value: "flag", unit: "", bounds: SHARE };

/** The place in a `transform`. */
export const POSITION: IChannelField.IValue<"vector"> = {
  type: "value", value: "vector", unit: "m", bounds: ANY, at: ["transform", "translation"],
};

/** The turn in a `transform`. */
export const ROTATION: IChannelField.IValue<"rotation"> = {
  type: "value", value: "rotation", unit: "", bounds: { min: -1, max: 1, inclusiveMin: true }, at: ["transform", "rotation"],
};

export const ID: IChannelField.IHeld = held("a name");
export const PICTURE: IChannelField.IHeld = held("a picture");
export const FRAME: IChannelField.IHeld = held("a frame, of which only the position and the rotation have an address");

export function held(kind: string): IChannelField.IHeld {
  return { type: "held", kind };
}

export function number(
  unit: string,
  bounds: IAutoMovieLightChannelBounds,
): IChannelField.IValue<"number"> {
  return { type: "value", value: "number", unit, bounds };
}
