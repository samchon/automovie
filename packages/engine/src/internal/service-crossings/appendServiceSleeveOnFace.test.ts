import type { IAutoMovieServicePenetration } from "@automovie/interface";

import { serviceEnvironment } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/serviceEnvironment";
import { sleeve } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/sleeve";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { appendServiceSleeveOnFace } from "./appendServiceSleeveOnFace";

// The partition faces stand at x = 4 and x = 7; a face point (u, v) is world (x, v, -u).
const defects = (fields: Partial<IAutoMovieServicePenetration>): string[][] => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  appendServiceSleeveOnFace(serviceEnvironment(), sleeve({ id: "s", ...fields }), "p", out);
  return out.items.map(({ path, expected }): string[] => [path, expected]);
};

void test("admits a sleeve inside its boundary's face outline and thickness", (): void => {
  assert.deepEqual(defects({ boundary: "hall-plant", position: { x: 7, y: 1, z: 2 } }), []);
});

void test("refuses a sleeve standing off the face", (): void => {
  const found: string[][] = defects({ boundary: "hall-plant", position: { x: 7.5, y: 1, z: 2 } });
  assert.equal(found.length, 1);
  assert.equal(found[0]![0], "p.position");
  assert.match(found[0]![1]!, /^penetration "s" stands 0\.\d+ m off the face of boundary "hall-plant", which is only 0\.2 m thick$/);
});

void test("refuses a sleeve not wholly inside the face outline", (): void => {
  assert.deepEqual(defects({ boundary: "hall-plant", position: { x: 7, y: 1, z: 6 } }), [
    ["p.position", 'penetration "s" is not wholly inside the face of boundary "hall-plant"'],
  ]);
});

void test("refuses a sleeve that misses the void of the opening it cites", (): void => {
  assert.deepEqual(defects({ boundary: "bath-hall", opening: "service-chase", position: { x: 4, y: 0.3, z: 1 } }), []);
  assert.deepEqual(defects({ boundary: "bath-hall", opening: "service-chase", position: { x: 4, y: 2, z: 1 } }), [
    ["p.opening", 'penetration "s" does not pass through the void of opening "service-chase"'],
  ]);
});

void test("checks nothing on a faceless boundary or for a non-positive radius", (): void => {
  assert.deepEqual(defects({ boundary: "bath-shell", position: { x: 99, y: 0, z: 0 } }), []);
  assert.deepEqual(defects({ boundary: "hall-plant", radius: 0, position: { x: 99, y: 0, z: 0 } }), []);
});
