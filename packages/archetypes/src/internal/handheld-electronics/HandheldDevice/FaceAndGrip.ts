import type { FaceContact } from "./FaceContact";

/** The full-height back grip and its companion front-face ID. */
export type FaceAndGrip<Face extends FaceContact> = "grip" | Face;
