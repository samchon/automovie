import type { AutoMovieArchetypeStylus } from "../../models/props/instrument/AutoMovieArchetypeStylus";

/** One authored layout of the nose, the eraser and the side button. */
export const STYLUS_REFERENCE: Readonly<
  Record<AutoMovieArchetypeStylus.Authored, number>
> = {
  noseLength: 0.012,
  eraserLength: 0.012,
  buttonLength: 0.02,
  buttonWidth: 0.003,
  buttonRise: 0.0006,
  buttonSetback: 0.045,
};
