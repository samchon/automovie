import type { IAutoMovieEnvironmentDeclaration } from "@automovie/interface";

import { AutoMovieEnvironmentDefaults, AutoMovieEnvironmentFeature, AutoMovieEnvironmentLayout, AutoMovieEnvironmentRoom } from "../../index";
import { plainDoor } from "../../internal/test/place-changes/plainDoor";
import { ROOM_INPUTS } from "../cases/internal/ROOM_INPUTS";

/** The plans of both storeys, metres. */
const PLANS = {
  hall: { type: "rectangle", value: { x: 0, z: 0, width: 4, depth: 9 } },
  front: { type: "rectangle", value: { x: 4, z: 0, width: 6, depth: 5 } },
  back: { type: "rectangle", value: { x: 4, z: 5, width: 6, depth: 4 } },
} as const;

/** A window of 1.4 by 1.3 m in a stretch of an outer wall. */
function window(
  id: string,
  room: string,
  from: { readonly x: number; readonly z: number },
  to: { readonly x: number; readonly z: number },
): AutoMovieEnvironmentLayout.IBuildingBareOpening {
  return {
    id,
    kind: "window",
    between: { from: room, to: null },
    edge: { from, to },
    offset: 0,
    width: 1.4,
    height: 1.3,
    sill: 0.9,
  };
}

/** A plain door that stands open by `degrees`. */
function doorFill(
  degrees: number,
): AutoMovieEnvironmentLayout.IBuildingFilledOpening["fill"] {
  return {
    type: "model",
    model: { part: plainDoor() },
    aperture: "way",
    joints: ["swing"],
    values: { swing: degrees },
  };
}

export const CAPTURE_HOUSE: IAutoMovieEnvironmentDeclaration = {
  type: "environment",
  id: "site",
  seed: 5,
  entries: [
    {
      id: "land",
      place: { offset: { x: -5, y: 0, z: -5 } },
      // The ground is open under the house, up to the outer faces of its walls.
      type: "place", content:
        AutoMovieEnvironmentFeature.terrain({
          width: 20,
          depth: 20,
          tolerance: 0.01,
          relief: { type: "plane" },
          finish: { color: "#85846a" },
          pads: [
            {
              id: "house",
              area: {
                type: "outline",
                outline: {
                  type: "polygon",
                  vertices: [
                    { x: 4.925, z: 4.925 },
                    { x: 15.075, z: 4.925 },
                    { x: 15.075, z: 14.075 },
                    { x: 4.925, z: 14.075 },
                  ],
                },
              },
              height: { type: "local", height: 0 },
              grade: {
                margin: 0.5,
                cut: AutoMovieEnvironmentDefaults.GRADED_SLOPE,
                fill: AutoMovieEnvironmentDefaults.GRADED_SLOPE,
              },
              open: true,
            },
          ],
        }),
    },
    {
      id: "house",
      type: "place", content: AutoMovieEnvironmentLayout.building(
          {
            color: "#c1b7a5",
            wallThickness: 0.15,
            slabThickness: 0.18,
            levels: [
              {
                id: "ground",
                height: 2.8,
                rooms: {
                  hall: PLANS.hall,
                  living: PLANS.front,
                  kitchen: PLANS.back,
                },
                openings: [
                  {
                    id: "entrance",
                    kind: "door",
                    fill: doorFill(70),
                    between: { from: "hall", to: null },
                    edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } },
                    offset: -0.8,
                  },
                  {
                    id: "arch",
                    kind: "passage",
                    between: { from: "hall", to: "living" },
                    offset: -1.6,
                    width: 1.4,
                    height: 2.2,
                  },
                  {
                    id: "service",
                    kind: "door",
                    fill: doorFill(90),
                    between: { from: "hall", to: "kitchen" },
                    offset: 0,
                  },
                  window("living-view", "living", { x: 10, z: 0 }, { x: 10, z: 5 }),
                  window("kitchen-view", "kitchen", { x: 10, z: 5 }, { x: 10, z: 9 }),
                ],
              },
              {
                id: "upper",
                height: 2.8,
                rooms: {
                  landing: PLANS.hall,
                  bedroom: PLANS.front,
                  study: PLANS.back,
                },
                openings: [
                  {
                    id: "bedroom-door",
                    kind: "door",
                    fill: doorFill(0),
                    between: { from: "landing", to: "bedroom" },
                    offset: 0,
                  },
                  {
                    id: "study-door",
                    kind: "door",
                    fill: doorFill(90),
                    between: { from: "landing", to: "study" },
                    // The wall's +X points away from the filing cabinet.
                    offset: 1.3,
                  },
                  window("bedroom-view", "bedroom", { x: 10, z: 0 }, { x: 10, z: 5 }),
                  window("study-view", "study", { x: 10, z: 5 }, { x: 10, z: 9 }),
                ],
              },
            ],
            stairs: [
              {
                id: "main",
                from: { level: "ground", room: "hall" },
                to: { level: "upper", room: "landing" },
                run: { type: "between", from: { x: 0.7, z: 1.5 }, to: { x: 0.7, z: 6.26 } },
                width: 1,
                steps: { count: 17 },
              },
            ],
          },
        ),
    },
    {
      id: "living",
      type: "place", content: AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "room", room: ["house", "ground", "living"] },
        keepClear: [{
          id: "archway", threshold: ["house", "ground", "arch"], side: "to", depth: 0.5,
        }],
        pieces: ROOM_INPUTS.living,
      }),
    },
    {
      id: "kitchen",
      type: "place", content: AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "room", room: ["house", "ground", "kitchen"] },
        pieces: ROOM_INPUTS.kitchen,
      }),
    },
    {
      id: "bedroom",
      type: "place", content: AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "room", room: ["house", "upper", "bedroom"] },
        pieces: ROOM_INPUTS.bedroom,
      }),
    },
    {
      id: "study",
      type: "place", content: AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "room", room: ["house", "upper", "study"] },
        pieces: ROOM_INPUTS.office,
      }),
    },
  ],
};
