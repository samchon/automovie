import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";

/** The build of each tool. The sizes are estimates that an author can state over. */
export const PRESENTATION_BUILD: AutoMovieArchetypePresentationTools.IBuild = {
  plug: 0.7,
  neck: 0.4,
  nibBase: 0.4,
  nibEnd: 0.25,
  bore: 0.8,
  capEnd: 0.12,
  corner: 0.1,
  edge: 0.15,
  backing: 0.3,
  ridge: { length: 0.94, width: 0.8 },
  nose: 0.3,
  lens: { diameter: 0.5, length: 0.4 },
  button: 0.2,
  key: { proud: 1.5, foot: 0.2 },
};
