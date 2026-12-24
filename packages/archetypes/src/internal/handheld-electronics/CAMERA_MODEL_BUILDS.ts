import type { AutoMovieArchetypeCamera } from "../../models/props/instrument/AutoMovieArchetypeCamera";

/**
 * What a published camera has otherwise than `CAMERA_BUILD`. Of the two read bodies only the
 * X100VI has a viewfinder. The place of its window is authored and not measured.
 */
export const CAMERA_MODEL_BUILDS: Readonly<
  Partial<Record<AutoMovieArchetypeCamera.Model, Partial<AutoMovieArchetypeCamera.IBuild>>>
> = {
  x100vi: { viewfinder: { x: 0.28, y: 0.945, width: 0.12, height: 0.07 } },
};
