import { HANDHELD_DEVICE_UNITS } from "./HANDHELD_DEVICE_UNITS";

/** Units of a camera, which has a depth with its lens. */
export const CAMERA_UNITS = { ...HANDHELD_DEVICE_UNITS, depth: "m" } as const;
