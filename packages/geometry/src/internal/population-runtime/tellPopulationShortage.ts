import type { IAutoMoviePopulationLayout } from "@automovie/interface";

import type { IPopulationFinding } from "./IPopulationFinding";

/** The finding of a layout with places for fewer members than it is to hold. */
export function tellPopulationShortage(
  name: string,
  layout: IAutoMoviePopulationLayout,
  count: number,
  room: number,
  path: string,
): IPopulationFinding {
  const kind: IPopulationFinding["kind"] = room === 0 ? "coverage" : "range";
  switch (layout.kind) {
    case "explicit":
      return {
        kind: "coverage",
        path: `${path}layout.transforms`,
        message: `${name} has ${count} members, and slot ${room} has no explicit transform. ${room} are placed.`,
        value: room,
      };
    case "grid":
      return {
        kind,
        path: `${path}layout.outline`,
        message: `${name} has ${count} members and a grid with ${room} places within its outline. The others are left out.`,
        value: room,
      };
    case "scatter":
      return {
        kind,
        path: `${path}layout.over`,
        message: `${name} strews its members over a region that has no extent or whose rings cross.`,
        value: layout.over,
      };
    case "path": {
      const { along } = layout;
      const course: string =
        "route" in along ? `route "${along.route}"` : "course";
      return {
        kind,
        path: `${path}layout.along${"route" in along ? ".route" : ""}`,
        message:
          room === 0
            ? `${name} references unavailable ${course}. It has no place for ${count} members.`
            : layout.spacing === undefined
              ? `${name} ${course} must have non-zero length. One member stands on its point.`
              : `${name} ${course} has ${room} places ${layout.spacing} m apart for ${count} members. The others are left out.`,
        value: "route" in along ? along.route : along,
      };
    }
  }
}
