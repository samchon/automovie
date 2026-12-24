import type { AutoMovieArchetypeCamera } from "../../models/props/instrument/AutoMovieArchetypeCamera";

/** The build of a compact camera. All of it is authored: none was measured. */
export const CAMERA_BUILD: AutoMovieArchetypeCamera.IBuild = {
  shoulder: 0.8,
  shoulderWidth: 0.25,
  lens: { diameter: 0.7, glass: 0.72, set: 0.3 },
  shutter: { diameter: 0.4, depth: 0.2, travel: 0.04, key: 0.94, room: 1.5 },
  display: { width: 0.6, height: 0.8 },
  viewfinder: null,
};
