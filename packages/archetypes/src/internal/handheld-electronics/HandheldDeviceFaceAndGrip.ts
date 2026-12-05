import type { HandheldDeviceFaceContact } from "./HandheldDeviceFaceContact";

/** The full-height back grip and its companion front-face ID. */
export type HandheldDeviceFaceAndGrip<Face extends HandheldDeviceFaceContact> = "grip" | Face;
