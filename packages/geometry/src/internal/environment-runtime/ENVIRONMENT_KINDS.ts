import type {
  IAutoMovieEnvironmentBuiltInContent,
  IAutoMovieEnvironmentPassage,
} from "@automovie/interface";

import type { IEnvironmentKind } from "./IEnvironmentKind";
import { bindOpeningSizes } from "./bindOpeningSizes";
import { carrierAnchors } from "./carrierAnchors";
import { carrierRestControls } from "./carrierRestControls";
import { enclosedRegionKind } from "./enclosedRegionKind";
import { environmentBuilding } from "./environmentBuilding";
import { environmentCarrier } from "./environmentCarrier";
import { environmentCopies } from "./environmentCopies";
import { environmentFurnishing } from "./environmentFurnishing";
import { environmentObject } from "./environmentObject";
import { environmentTerrain } from "./environmentTerrain";
import { furnishedRooms } from "./furnishedRooms";
import { layMass } from "./layMass";
import { prepareFurnitureMembers } from "./prepareFurnitureMembers";
import { selectFurnishing } from "./selectFurnishing";

type Content = IAutoMovieEnvironmentBuiltInContent | IAutoMovieEnvironmentPassage;

/** The traits of each kind of content. A new kind is a new row. */
export const ENVIRONMENT_KINDS: {
  readonly [Type in Content["type"]]: IEnvironmentKind<Extract<Content, { type: Type }>>;
} = {
  object: {
    obstacle: true,
    models: ({ model }) => environmentCopies(model)?.map(({ model: use, key, index }) => ({
      model: use, stands: { name: key, direct: true, path: ["model", "copies", index] },
    })) ?? [{ model }],
    anchors: (builder, id, { model, anchors = {} }) => new Map([
      ...(model && typeof model === "object" && "part" in model && model.copies !== undefined
        ? [] : builder.modelSites(builder.lookup(id, model))),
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
    select: bindOpeningSizes,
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
        ? [{ model: fill.model, stands: { name: JSON.stringify([level, id]), values: fill.values,
            path: ["levels", level, "openings", id, "fill"] } }]
        : [])),
    lay: (builder, id, body, { frame }) => environmentBuilding(builder, id, body, frame),
  },
  furnishing: {
    obstacle: true,
    select: (body, duplicate) => selectFurnishing(body, (index, id) =>
      duplicate(["absent", index], id,
        "A declared piece is also listed as absent. The declaration takes precedence.",
        "Remove the declared piece from the list of absent pieces.")),
    models: ({ pieces = [], rows = [], overrides }) => {
      const membersOf = prepareFurnitureMembers(rows);
      return [
        ...pieces.flatMap(({ id, model, relation }) => {
          const common = { model, stands: { name: "", path: ["pieces", id] } };
          if (relation.type !== "outline" || (overrides && Object.hasOwn(overrides, id) && !membersOf(id).length))
            return [common];
          const { keys, byKey } = relation;
          if (!byKey) return keys.length ? [common] : [];
          const uses = keys.flatMap((key) =>
            Object.hasOwn(byKey, key) ? [{ model: byKey[key]!,
              stands: { name: "", direct: true, path: ["pieces", id, "relation", "byKey", key] } }] : []);
          return uses.length === keys.length ? uses : [common, ...uses];
        }),
        ...rows.flatMap((row) => {
          const keys = row.keys && [...new Set(row.keys.filter((key) => key && key.trim()))];
          if (keys?.length === 0 && row.count === undefined) return [];
          return row.pieces.flatMap(({ id, model }) => {
            const common = { model, stands: { name: "", path: ["rows", row.id, "pieces", id] } };
            const { byKey } = row;
            if (!byKey || !keys) return [common];
            const uses = keys.flatMap((key) => {
              const byName = Object.hasOwn(byKey, key) ? byKey[key] : undefined;
              if (!byName || !Object.hasOwn(byName, id)) return [];
              return [{ model: byName[id]!,
                stands: { name: "", direct: true, path: ["rows", row.id, "byKey", key, id] } }];
            });
            return uses.length === keys.length ? uses : [common, ...uses];
          });
        }),
      ];
    },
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
      ...cars.map((car) => ({
        model: car.model,
        stands: {
          name: "cars/" + car.id, path: ["cars", car.id],
          open: carrierRestControls(car, stops), values: car.values,
        },
      })),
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
