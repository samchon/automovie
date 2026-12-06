import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addBuildingThreshold } from "./addBuildingThreshold";
import { buildingFrame } from "./buildingFrame";
import type { IBuildingAssembly } from "./IBuildingAssembly";

function assembly(): IBuildingAssembly {
  return {
    environment: {
      id: "house",
      version: 1,
      units: "meter",
      buildings: [],
      models: [],
      modelReferences: [],
      elements: [],
      spaces: [],
      surfaces: [],
      walkable: [],
      boundaries: [],
      openings: [],
      connectors: [],
    },
    anchors: {},
    props: [],
    clips: [],
  };
}

function near(actual: IAutoMovieVector3 | undefined, x: number, y: number, z: number): void {
  assert.ok(
    actual !== undefined && nclose(actual.x, x, 1e-12) && nclose(actual.y, y, 1e-12) && nclose(actual.z, z, 1e-12),
    `${JSON.stringify(actual)} != ${JSON.stringify({ x, y, z })}`,
  );
}

test("lays a walkable floor strip through the wall and a two-way passage between rooms", (): void => {
  const target: IBuildingAssembly = assembly();
  addBuildingThreshold(target, "ground/door", "ground", "hall", "study", buildingFrame({ x: 1, y: 0.5, z: 2 }), 0.2, 0.9, 1.5, 2.1, undefined);
  const [record] = target.environment.surfaces;
  assert.equal(record?.space, "ground/hall");
  assert.equal(record?.surface.id, "house/ground/door/threshold");
  assert.equal(record?.surface.kind, "floor");
  assert.deepEqual(record?.surface.height, { kind: "constant", value: 0.5 });
  near(record?.surface.polygon[0], 1 + 1.05, 0.5, 2 - 0.1);
  near(record?.surface.polygon[2], 1 + 1.95, 0.5, 2 + 0.1);
  assert.equal(record?.surface.availableStart, undefined);
  assert.deepEqual(target.environment.walkable, ["house/ground/door/threshold"]);
  const [connector] = target.environment.connectors;
  assert.equal(connector?.id, "ground/door");
  assert.equal(connector?.from, "ground/hall");
  assert.equal(connector?.to, "ground/study");
  assert.equal(connector?.bidirectional, true);
  assert.equal(connector?.width, 0.9);
  assert.equal(connector?.clearHeight, 2.1);
  near(connector?.route[0], 2.5, 0.5, 1.9);
  near(connector?.route[1], 2.5, 0.5, 2.1);
  assert.equal(connector?.availableFrom, undefined);
});

test("turns the strip with the wall frame", (): void => {
  const target: IBuildingAssembly = assembly();
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle(AutoMovieEngineVector3.create(0, 1, 0))(90);
  addBuildingThreshold(target, "door", "ground", "hall", null, buildingFrame({ x: 0, y: 0, z: 0 }, turn), 0.2, 1, 0, 2, undefined);
  // Local (x, z) turns a quarter about +Y to (z, -x).
  near(target.environment.surfaces[0]?.surface.polygon[0], -0.1, 0, 0.5);
});

test("opens both records only from the given second", (): void => {
  const target: IBuildingAssembly = assembly();
  addBuildingThreshold(target, "door", "ground", "hall", "study", buildingFrame({ x: 0, y: 0, z: 0 }), 0.2, 1, 0, 2, 1.25);
  assert.equal(target.environment.surfaces[0]?.surface.availableStart, 1.25);
  assert.equal(target.environment.connectors[0]?.availableFrom, 1.25);
});

test("adds no connector for an outdoor opening", (): void => {
  const target: IBuildingAssembly = assembly();
  addBuildingThreshold(target, "front", "ground", "hall", null, buildingFrame({ x: 0, y: 0, z: 0 }), 0.2, 1, 0, 2, undefined);
  assert.equal(target.environment.surfaces.length, 1);
  assert.deepEqual(target.environment.connectors, []);
});
