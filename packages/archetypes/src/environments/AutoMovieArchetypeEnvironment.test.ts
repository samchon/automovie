import { compileEnvironment } from "../internal/test/archetypes/compileEnvironment";
import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { environmentCompiler } from "../internal/test/archetypes/environmentCompiler";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePropBox,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieRenderInspectionCamera, AutoMovieRenderInspectionRequest, type IAutoMovieRenderDrawView } from "@automovie/render";
import * as THREE from "three";
import { describe, test } from "vitest";

import { FURNITURE_INPUTS } from "../executable/cases/internal/FURNITURE_INPUTS";
import { AutoMovieArchetypeStorage } from "../models/furniture/AutoMovieArchetypeStorage";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "./AutoMovieArchetypeEnvironmentFurnishing";
import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";

type Views = Readonly<Record<string, (seconds: number) => IAutoMovieRenderDrawView>>;

/** The plan distance from a point to a box's plan rectangle, zero inside it. */
function planDistance(box: IAutoMovieSubjectBox, point: IAutoMovieVector3): number {
  return Math.hypot(Math.max(box.min.x - point.x, 0, point.x - box.max.x), Math.max(box.min.z - point.z, 0, point.z - box.max.z));
}

/**
 * A stock building of a 5 by 4 m living room and a 4 by 4 m bedroom, joined by
 * a door, the living room also opening outdoors, with a wardrobe in the
 * bedroom's `+x -z` corner.
 */
function prepare() {
  const wardrobe = AutoMovieArchetypeStorage.create({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.test.ts", line: 34, column: 20 },  kind: "wardrobe", ...FURNITURE_INPUTS.storage.wardrobe }, 5);
  const rest: IAutoMoviePropBox = requireArchetypeFixture(environmentCompiler.model.product(wardrobe, { type: "restExtent" }));
  // The bedroom spans x 5 to 9 and z 0 to 4 on 0.15 m wall centrelines, so the
  // wardrobe's box meets the inner faces of the +x and -z walls.
  const corner: IAutoMovieVector3 = { x: 9 - 0.075 - rest.max.x, y: 0, z: 0.075 - rest.min.z };
  const declaration: Omit<IAutoMovieEnvironmentDeclaration, "type"> = {
    location: { file: "src/environments/AutoMovieArchetypeEnvironment.test.ts", line: 40, column: 9 },
    id: "set",
    seed: 5,
    entries: [
      {
        id: "land",
        place: { offset: { x: -10, y: 0, z: -10 } },
        type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.test.ts", line: 47, column: 9 }, content:
          AutoMovieArchetypeEnvironment.terrain({ file: "src/environments/AutoMovieArchetypeEnvironment.test.ts", line: 48, column: 11 },
            { size: { width: 30, depth: 30 }, meshTolerance: 0.01, relief: { kind: "level", height: 0 }, color: "#85846a" },

          ),
      },
      {
        id: "house",
        place: { offset: { x: 0, y: 0, z: 0 } },
        type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.test.ts", line: 57, column: 9 }, content: AutoMovieArchetypeEnvironment.building({ file: "src/environments/AutoMovieArchetypeEnvironment.test.ts", line: 55, column: 132 },
            {
              type: "levels",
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
                    { id: "inner", kind: "door", door: { hinge: "right", hardware: "lever" }, between: { from: "living", to: "bedroom" }, offset: 0 },
                    { id: "front", kind: "door", door: { hinge: "right", hardware: "lever" }, between: { from: "living", to: null }, offset: 0, edge: { from: { x: 0, z: 0 }, to: { x: 5, z: 0 } } },
                  ],
                },
              ],
            },
          ),
      },
      {
        id: "wardrobe",
        place: { offset: corner },
        type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.test.ts", line: 82, column: 9 }, content: AutoMovieArchetypeEnvironmentFurnishing.prop({ model: wardrobe }),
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
  const stations = (place: IAutoMovieCompiledEnvironment) =>
    ["ground/living", "ground/bedroom"].map((space) => {
      const room = place.spaces.find(({ path }) => path[0] === "house" && path.slice(1).join("/") === space);
      assert.ok(room);
      return {
        building: "set/house",
        space,
        stations: requireArchetypeFixture(
          environmentCompiler.environment.stations({ environment: place, spaceId: room.id }),
        ),
      };
    });
  const groups = stations(environment);
  const furnished = groups.flatMap((group) => group.stations);
  const bare = stations(empty).flatMap((group) => group.stations);
  const keys = groups.flatMap(({ space, stations }) =>
    stations.map(({ id }) => `station/${space}/${id}`),
  );
  return { groups, box, furnished, bare, keys, views: AutoMovieRenderInspectionCamera.stationViews(groups) };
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

describe("AutoMovieArchetypeEnvironment station views", (): void => {
  const fixture = Object.freeze(prepare());

  test("names ten living-room and nine bedroom views in code-unit order, each with a pose", (): void => {
    const names: string[] = Object.keys(fixture.views);
    assert.equal(fixture.furnished.length, 19);
    assert.equal(names.filter((key) => key.startsWith("station/ground/living/")).length, 10);
    assert.equal(names.filter((key) => key.startsWith("station/ground/bedroom/")).length, 9);
    assert.deepEqual(names, [...fixture.keys].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
    assert.ok(fixture.furnished.every(({ pose }) => pose !== null));
  });

  test("resolves each view to its station's eye looking at its target", (): void => {
    fixture.keys.forEach((key, index): void => {
      const pose = fixture.furnished[index]!.pose!;
      const camera: THREE.Camera = resolve(key, fixture.views);
      assert.ok(vclose(camera.position, pose.position), `${key} position`);
      assert.ok(vclose(camera.getWorldDirection(new THREE.Vector3()), pose.direction), `${key} direction`);
    });
  });

  test("stands each eye at the 1.4 m reading height where the wall centrelines and 0.25 m clearance put it", (): void => {
    for (const [key, position] of [
      ["station/ground/living/center-x-plus", { x: 2.5, y: 1.4, z: 2 }],
      // The -x -z corner walks (2.5t, 2t) until z reaches 0.25.
      ["station/ground/living/corner-x-minus-z-minus", { x: 0.3125, y: 1.4, z: 0.25 }],
      ["station/ground/living/threshold-ground/front", { x: 2.5, y: 1.4, z: 0.25 }],
      ["station/ground/living/threshold-ground/inner", { x: 4.75, y: 1.4, z: 2 }],
      ["station/ground/bedroom/center-z-minus", { x: 7, y: 1.4, z: 2 }],
      ["station/ground/bedroom/corner-x-minus-z-minus", { x: 5.25, y: 1.4, z: 0.25 }],
      ["station/ground/bedroom/threshold-ground/inner", { x: 5.25, y: 1.4, z: 2 }],
    ] as const) {
      const view = fixture.views[key];
      assert.ok(view !== undefined, key);
      assert.ok(vclose(view(0).position, position), `${key}: ${JSON.stringify(view(0).position)}`);
    }
  });

  test("puts the wardrobe corner's eye at the first point on its diagonal 0.3 m clear of the wardrobe", (): void => {
    const eye: IAutoMovieVector3 = fixture.views["station/ground/bedroom/corner-x-plus-z-minus"]!(0).position;
    // The walk from (9, 0) toward the anchor (7, 2) keeps x + z = 9.
    assert.ok(Math.abs(eye.x + eye.z - 9) <= 1e-9);
    assert.ok(Math.abs(planDistance(fixture.box, eye) - 0.3) <= 1e-9);
    assert.ok(planDistance(fixture.box, { x: eye.x + 1e-6, y: eye.y, z: eye.z - 1e-6 }) < 0.3);
  });

  test("moves only the wardrobe corner's eye off its bare-room place, the building's own pieces moving none", (): void => {
    fixture.furnished.forEach((station, index): void =>
      assert.equal(
        JSON.stringify(station) === JSON.stringify(fixture.bare[index]),
        fixture.keys[index] !== "station/ground/bedroom/corner-x-plus-z-minus",
        fixture.keys[index],
      ),
    );
  });

  test("lets a production view of the same key win once merged over the station views", (): void => {
    const own: IAutoMovieRenderDrawView = { position: { x: 1, y: 2, z: 3 }, target: { x: 1, y: 2, z: 0 } };
    const key: string = "station/ground/living/center-x-plus";
    assert.ok(vclose(resolve(key, { ...fixture.views, [key]: (): IAutoMovieRenderDrawView => own }).position, own.position));
  });

  test("refuses a space id holding a space, and one two buildings share, naming the space and station", (): void => {
    const [living, bedroom] = fixture.groups;
    assert.ok(living && bedroom);
    assert.throws(
      () => AutoMovieRenderInspectionCamera.stationViews([living, { ...bedroom, space: "ground/bed room" }]),
      /space "ground\/bed room" station "center-x-minus"/,
    );
    assert.throws(
      () => AutoMovieRenderInspectionCamera.stationViews([...fixture.groups, { ...living, building: "set/annex" }]),
      /space "ground\/living" station "center-x-minus"/,
    );
  });
});
