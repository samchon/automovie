import type { AutoMovieArchetypeSectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";

/** What a sectional door is made to where its author states nothing: authored. */
export const SECTIONAL_DOOR_BUILD: Readonly<AutoMovieArchetypeSectionalDoor.IBuild> = {
  panels: 4,
  joint: 0.004,
  radius: 0.3,
  track: 0.05,
  side: 0.01,
  handle: { above: 0.12, width: 0.16, height: 0.03, depth: 0.035 },
  panelColor: "#e2e0da",
  trackColor: "#a9aeb4",
  handleColor: "#2b2d30",
};
