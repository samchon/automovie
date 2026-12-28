import { compileEnvironment } from "../internal/test/archetypes/compileEnvironment";
import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { environmentCompiler } from "../internal/test/archetypes/environmentCompiler";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentRoomViews,
  IAutoMoviePropBox,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import { AutoMovieRenderInspectionCamera, AutoMovieRenderInspectionRequest, type IAutoMovieRenderDrawView } from "@automovie/render";
import * as THREE from "three";
import { afterAll, describe, test } from "vitest";

afterAll(() => environmentCompiler.close());

import { FURNITURE_INPUTS } from "../executable/cases/internal/FURNITURE_INPUTS";
import { AutoMovieArchetypeDoor } from "../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypePart } from "../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeStorage } from "../models/furniture/AutoMovieArchetypeStorage";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "./AutoMovieArchetypeEnvironmentFurnishing";
import { requireArchetypeFixture } from "../internal/test/archetypes/requireArchetypeFixture";

type Views = Readonly<Record<string, (seconds: number) => IAutoMovieRenderDrawView>>;

/** What counts as reading a wall here: from 0.3 to 8 m, 75 degrees off its normal at most. */
const LIMITS: IAutoMovieEnvironmentRoomViews.ILimits = {
  spacing: 0.5, reach: { minimum: 0.3, maximum: 8 }, incidence: (75 * Math.PI) / 180,
  field: (35 * Math.PI) / 180, clearance: 0.25, candidates: 48,
};

/** A closed lever door. */
const DOOR: AutoMovieArchetypeEnvironment.IBuildingFilledOpening["fill"] = {
  type: "model",
  model: AutoMovieArchetypePart.use(AutoMovieArchetypeDoor.part({ hinge: "right", hardware: "lever" })),
  aperture: "aperture",
  joints: ["hinge"],
};

/** The distance from a point to a box, zero inside it. */
function boxDistance(box: IAutoMovieWorldBounds, point: IAutoMovieVector3): number {
  return Math.hypot(...(["x", "y", "z"] as const).map((axis) =>
    Math.max(box.min[axis] - point[axis], 0, point[axis] - box.max[axis])));
}

/**
 * A stock building of a 5 by 4 m living room and a 4 by 4 m bedroom, joined by
 * a door, the living room also opening outdoors, with a wardrobe in the
 * bedroom's `+x -z` corner.
 */
function prepare() {
  const wardrobe = AutoMovieArchetypeStorage.create({ kind: "wardrobe", ...FURNITURE_INPUTS.storage.wardrobe }, 5);
  const rest: IAutoMoviePropBox = requireArchetypeFixture(environmentCompiler.model.product(wardrobe, { type: "restExtent" }));
  // The bedroom spans x 5 to 9 and z 0 to 4 on 0.15 m wall centrelines, so the
  // wardrobe's box meets the inner faces of the +x and -z walls.
  const corner: IAutoMovieVector3 = { x: 9 - 0.075 - rest.max.x, y: 0, z: 0.075 - rest.min.z };
  const declaration: Omit<IAutoMovieEnvironmentDeclaration, "type"> = {
    id: "set",
    seed: 5,
    entries: [
      {
        id: "land",
        place: { offset: { x: -10, y: 0, z: -10 } },
        type: "place", content:
          AutoMovieArchetypeEnvironment.terrain({
            width: 30, depth: 30, tolerance: 0.01, relief: { type: "plane" }, finish: { color: "#85846a" },
          }),
      },
      {
        id: "house",
        place: { offset: { x: 0, y: 0, z: 0 } },
        type: "place", content: AutoMovieArchetypeEnvironment.building(
            {
              color: "#c1b7a5",
              wallThickness: 0.15,
              slabThickness: 0.18,
              levels: [
                {
                  id: "ground",
                  height: 2.8,
                  rooms: {
                    living: { type: "rectangle", value: { x: 0, z: 0, width: 5, depth: 4 } },
                    bedroom: { type: "rectangle", value: { x: 5, z: 0, width: 4, depth: 4 } },
                  },
                  openings: [
                    { id: "inner", kind: "door", fill: DOOR, between: { from: "living", to: "bedroom" }, offset: 0 },
                    { id: "front", kind: "door", fill: DOOR, between: { from: "living", to: null }, offset: 0, edge: { from: { x: 0, z: 0 }, to: { x: 5, z: 0 } } },
                  ],
                },
              ],
            },
          ),
      },
      {
        id: "wardrobe",
        place: { offset: corner },
        type: "place", content: AutoMovieArchetypeEnvironmentFurnishing.prop({ model: wardrobe }),
      },
    ],
  };
  const environment = requireArchetypeFixture(compileEnvironment(declaration));
  const empty = requireArchetypeFixture(compileEnvironment({
    ...declaration,
    entries: declaration.entries.filter(({ id }) => id !== "wardrobe"),
  }));
  const box = environment.placements.find(({ entryId }) => entryId === "wardrobe")?.bounds;
  assert.ok(box);
  const read = (place: IAutoMovieCompiledEnvironment) =>
    ["ground/living", "ground/bedroom"].map((space) => {
      const room = place.spaces.find(({ path }) => path[0] === "house" && path.slice(1).join("/") === space);
      assert.ok(room);
      const answer = requireArchetypeFixture(
        environmentCompiler.environment.roomViews({ environment: place, spaceId: room.id, ...LIMITS }),
      );
      const stations = answer.views.map((pose, index) => ({ id: String(index), pose }));
      return { building: "set/house", space, stations, answer };
    });
  const groups = read(environment);
  return { groups, box, bare: read(empty), views: AutoMovieRenderInspectionCamera.stationViews(groups) };
}

/** The camera a view key resolves to at 1.5 s on a 100 by 50 picture. */
function resolve(key: string, views: Views): THREE.Camera {
  return AutoMovieRenderInspectionCamera.resolveView({
    view: AutoMovieRenderInspectionRequest.parseView(key),
    text: key,
    bounds: null,
    camera: new THREE.PerspectiveCamera(40, 2, 0.1, 100),
    views,
    seconds: 1.5,
    width: 100,
    height: 50,
  }).camera;
}

describe("AutoMovieArchetypeEnvironment doors", (): void => {
  test("tells the turn at which a door meets a wall before it, and not the wall that holds it", (): void => {
    const block = (id: string, z: number): IAutoMovieEnvironmentDeclaration["entries"][number] => ({
      id, type: "place", content: {
        type: "mass", outline: { type: "rectangle", x: 1.5, z, width: 2, depth: 0.1 }, height: 1, finish: { color: "#c1b7a5" },
      },
    });
    const met = (blocks: IAutoMovieEnvironmentDeclaration["entries"]) => requireArchetypeFixture(
      environmentCompiler.environment.clearances(requireArchetypeFixture(compileEnvironment({
        id: "set",
        seed: 5,
        entries: [
          { id: "house", type: "place", content: AutoMovieArchetypeEnvironment.building({
            color: "#c1b7a5",
            wallThickness: 0.15,
            slabThickness: 0.18,
            levels: [{
              id: "ground",
              height: 2.8,
              rooms: { living: { type: "rectangle", value: { x: 0, z: 0, width: 5, depth: 4 } } },
              openings: [{ id: "front", kind: "door", fill: DOOR, between: { from: "living", to: null },
                offset: 0, edge: { from: { x: 0, z: 0 }, to: { x: 5, z: 0 } } }],
            }],
          }) },
          ...blocks,
        ],
      }))));
    assert.deepEqual(met([]), []);
    // One stands on either side, so the door meets one of them whichever way it opens.
    const rows = met([block("outside", -0.5), block("inside", 0.4)]);
    assert.ok(rows.length > 0);
    for (const row of rows) {
      assert.match(row.node, /^set\/(outside|inside)\/facade$/);
      assert.ok(row.basis === "exact" && Math.abs(row.blockedAt) > 0 && Math.abs(row.blockedAt) < 90, JSON.stringify(row));
    }
  });
});

describe("AutoMovieArchetypeEnvironment room views", (): void => {
  const fixture = Object.freeze(prepare());

  test("names every chosen view by its building and room in code-unit order", (): void => {
    const names: string[] = fixture.groups.flatMap(({ building, space, stations }) =>
      stations.map(({ id }) => `station/${building}/${space}/${id}`));
    assert.ok(fixture.groups.every(({ stations }) => stations.length > 0));
    assert.deepEqual(Object.keys(fixture.views), names.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
  });

  test("resolves each view to its eye looking at its target", (): void => {
    for (const { building, space, stations } of fixture.groups)
      for (const { id, pose } of stations) {
        const key: string = `station/${building}/${space}/${id}`;
        const camera: THREE.Camera = resolve(key, fixture.views);
        assert.ok(vclose(camera.position, pose.position, 1e-6), `${key} position`);
        assert.ok(vclose(camera.getWorldDirection(new THREE.Vector3()), pose.direction, 1e-6), `${key} direction`);
      }
  });

  test("keeps each eye clear of the wardrobe and tells the walls behind it as unread", (): void => {
    const bedroom = fixture.groups[1]!.answer;
    const bare = fixture.bare[1]!.answer;
    // The eye may come between the wardrobe's parts and its box, and no farther in.
    for (const { position } of bedroom.views) assert.ok(boxDistance(fixture.box, position) > 0);
    assert.equal(bedroom.area, bare.area);
    assert.ok(bedroom.read < bare.read);
    const hidden = bedroom.unread.filter(({ point }) => boxDistance(fixture.box, point) < LIMITS.spacing);
    assert.ok(new Set(hidden.map(({ face }) => face)).size >= 2);
  });

  test("puts a production's own view in the place of the station view of its name", (): void => {
    const own: IAutoMovieRenderDrawView = { position: { x: 1, y: 2, z: 3 }, target: { x: 1, y: 2, z: 0 } };
    const key: string = "station/set/house/ground/living/0";
    const views: Views = AutoMovieRenderInspectionCamera.stationViews(fixture.groups, { [key]: () => own });
    assert.deepEqual(Object.keys(views), Object.keys(fixture.views));
    assert.ok(vclose(resolve(key, views).position, own.position, 1e-6));
  });

  test("keeps the views of a space id holding a space, and of one two buildings share", (): void => {
    const [living, bedroom] = fixture.groups;
    assert.ok(living && bedroom);
    const views: Views = AutoMovieRenderInspectionCamera.stationViews([
      living, { ...bedroom, space: "ground/bed room" }, { ...living, building: "set/annex" },
    ]);
    for (const [key, group] of [
      ["station/set/house/ground/living/0", living],
      ["station/set/annex/ground/living/0", living],
      ["station/set/house/ground/bed%20room/0", bedroom],
    ] as const)
      assert.ok(vclose(resolve(key, views).position, group.stations[0]!.pose.position, 1e-6), key);
  });
});
