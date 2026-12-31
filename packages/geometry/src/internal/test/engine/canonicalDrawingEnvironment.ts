import type { IAutoMovieSpaceLayer } from "@automovie/interface";

import { canonicalDrawingCell } from "./canonicalDrawingCell";

const NO_ROTATION = { x: 0, y: 0, z: 0, w: 1 };

/**
 * An atelier: a hall and a roof deck above it, joined by a stair and a ramp.
 *
 * The openings in the hall's wall include a rectangular door, a two-arc oculus
 * and one without a stated void.
 */
export function canonicalDrawingEnvironment(): IAutoMovieSpaceLayer {
  return {
    id: "atelier",
    units: [{ id: "unit-a", spaces: ["site"] }],
    elements: [
      { id: "north-wall", kind: "wall", space: null },
      { id: "door-leaf", kind: "door", space: "hall" },
    ],
    spaces: [
      { id: "site", kind: "building", parent: null, cells: [] },
      {
        id: "hall",
        kind: "room",
        parent: "site",
        cells: [
          canonicalDrawingCell("hall-cell", { x: 0, y: 0, z: 0 }, { x: 10, y: 3, z: 6 }),
        ],
        surfaces: ["hall-floor"],
      },
      {
        id: "roof-deck",
        kind: "roof-deck",
        parent: "site",
        cells: [
          canonicalDrawingCell(
            "deck-cell",
            { x: 0, y: 3, z: 0 },
            { x: 10, y: 3.5, z: 6 },
          ),
        ],
      },
    ],
    boundaries: [
      {
        id: "north",
        kind: "wall",
        spaces: ["hall"],
        elements: ["north-wall"],
        face: {
          origin: { x: 0, y: 0, z: 0 },
          rotation: NO_ROTATION,
          outline: [
            { x: 0, y: 0 },
            { x: 6, y: 0 },
            { x: 6, y: 3 },
            { x: 0, y: 3 },
          ],
          thickness: 0.2,
        },
      },
      {
        id: "parapet",
        kind: "parapet",
        spaces: ["roof-deck"],
        elements: [],
        face: {
          origin: { x: 0, y: 3, z: 0 },
          rotation: NO_ROTATION,
          outline: [
            { x: 0, y: 0 },
            { x: 10, y: 0 },
            { x: 10, y: 0.5 },
            { x: 0, y: 0.5 },
          ],
          thickness: 0.2,
        },
      },
    ],
    openings: [
      {
        id: "front-door",
        kind: "door",
        boundary: "north",
        fill: "door-leaf",
        profile: {
          outline: [
            { x: 1.05, y: 0 },
            { x: 1.95, y: 0 },
            { x: 1.95, y: 2.1 },
            { x: 1.05, y: 2.1 },
          ],
        },
      },
      {
        id: "oculus",
        kind: "window",
        boundary: "north",
        fill: null,
        profile: {
          outline: [
            { x: 3, y: 2 },
            { x: 3.6, y: 2 },
          ],
          bulges: [1, 1],
        },
      },
      { id: "vent", kind: "vent", boundary: "north", fill: null },
    ],
    connectors: [
      { id: "roof-stair", kind: "stair", spaces: ["hall", "roof-deck"], elements: [] },
      { id: "service-ramp", kind: "ramp", spaces: ["hall", "roof-deck"], elements: [] },
    ],
  };
}
