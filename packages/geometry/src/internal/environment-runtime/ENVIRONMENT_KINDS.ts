import type {
  IAutoMovieEnvironmentBuiltInContent,
  IAutoMovieEnvironmentPassage,
} from "@automovie/interface";

import type { IEnvironmentKind } from "./IEnvironmentKind";
import { carrierAnchors } from "./carrierAnchors";
import { enclosedRegionKind } from "./enclosedRegionKind";
import { environmentBuilding } from "./environmentBuilding";
import { environmentCarrier } from "./environmentCarrier";
import { environmentFurnishing } from "./environmentFurnishing";
import { environmentObject } from "./environmentObject";
import { environmentTerrain } from "./environmentTerrain";
import { furnishedRooms } from "./furnishedRooms";
import { layMass } from "./layMass";

type Content = IAutoMovieEnvironmentBuiltInContent | IAutoMovieEnvironmentPassage;

/** The traits of each kind of content. A new kind is a new row. */
export const ENVIRONMENT_KINDS: {
  readonly [Type in Content["type"]]: IEnvironmentKind<Extract<Content, { type: Type }>>;
} = {
  object: {
    obstacle: true,
    models: ({ model }) => [{ model }],
    anchors: (builder, id, { model, anchors = {} }) => new Map([
      ...builder.modelSites(builder.lookup(id, model)),
      ...Object.entries(anchors).map(([name, frame]) =>
        [name, builder.unit(frame, ["entries", id, "content", "anchors", name])] as const),
    ]),
    lay: environmentObject,
  },
  mass: {
    finishes: ({ finish }) => [{ finish, path: ["finish"] }],
    lay: layMass,
  },
  passage: {
    finishes: ({ finish }) => [{ finish, path: ["finish"] }],
  },
  building: {
    finishes: ({ finish, floor, roofs = [], levels }) => [
      { finish, path: ["finish"] },
      { finish: floor, path: ["floor"] },
      ...roofs.map((roof) => ({ finish: roof.finish, path: ["roofs", roof.id, "finish"] })),
      ...levels.flatMap(({ id, walls = [] }) =>
        walls.map((wall, i) => ({ finish: wall.finish, path: ["levels", id, "walls", i, "finish"] }))),
    ],
    models: ({ levels }) => levels.flatMap(({ id: level, openings = [] }) => openings.flatMap((
      { id, fill }
    ) =>
      fill.type === "model"
        ? [{ model: fill.model, stands: { name: level + "/" + id, values: fill.values,
            path: ["levels", level, "openings", id, "fill"] } }]
        : [])),
    lay: (builder, id, body, { frame }) => environmentBuilding(builder, id, body, frame),
  },
  furnishing: {
    obstacle: true,
    models: ({ pieces = [], rows = [] }) =>
      [...pieces, ...rows.flatMap((row) => row.pieces)].map(({ model }) => ({ model })),
    rooms: furnishedRooms,
    lay: (builder, id, body, { frame, room }) =>
      environmentFurnishing(builder, id, body, frame, room && builder.rooms.get(builder.qualify(room))),
  },
  terrain: {
    still: true,
    finishes: (
      { finish, paths = [], water = [], streams = [], regions = [] }
    ) => [
      { finish, path: ["finish"] },
      ...Object.entries({ paths, water, streams, regions }).flatMap((
        [field, rows]
      ) =>
        rows.map((row) => ({ finish: row.finish, path: [field, row.id, "finish"] }))),
    ],
    models: ({ plantings = [] }) => plantings.flatMap(({ id: planting, species }) =>
      species.map(({ id, model }) => ({
        model,
        stands: { name: "", path: ["plantings", planting, "species", id] },
      })),
    ),
    lay: (builder, id, body, { frame }) => environmentTerrain(builder, id, body, frame),
  },
  carrier: {
    finishes: ({ casing, sections = [], stops = [] }) => [
      { finish: casing?.finish, path: ["casing", "finish"] },
      ...sections.map(({ id, finish }) => ({ finish, path: ["sections", id, "finish"] })),
      ...stops.map(({ id, landing }) => ({ finish: landing?.finish, path: ["stops", id, "landing", "finish"] })),
    ],
    models: ({ cars, stops = [] }) => [
      ...cars.map(({ id, model, joints = [], values }) =>
        ({ model, stands: { name: "cars/" + id, path: ["cars", id], open: joints, values } })),
      ...stops.flatMap(({ id, doors, fittings = [] }) => [
        ...(doors ? [{ model: doors.fill.model, stands: { name: "stops/" + id + "/doors", path: ["stops", id, "doors", "fill"],
          open: doors.fill.joints ?? [], values: doors.fill.values } }] : []),
        ...fittings.map((fitting) =>
          ({ model: fitting.model, stands: { name: "", path: ["stops", id, "fittings", fitting.id] } })),
      ]),
    ],
    anchors: (builder, id, body, asked) => asked ? carrierAnchors(builder, id, body) : new Map(),
    lay: (builder, id, body, { frame }) => environmentCarrier(builder, id, body, frame),
  },
  enclosed: enclosedRegionKind,
  light: {},
};
