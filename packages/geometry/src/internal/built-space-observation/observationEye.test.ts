import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieBuiltSpace,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import { prepareBuiltSpaceContainment } from "../built-space-volume/prepareBuiltSpaceContainment";
import { observationEye } from "./observationEye";

/** A room four metres across on both plan axes and three metres high. */
const room: IAutoMovieBuiltSpace = {
  id: "room",
  kind: "room",
  parent: null,
  cells: [{
    id: "inside",
    planes: [
      { normal: { x: -1, y: 0, z: 0 }, offset: 0 },
      { normal: { x: 1, y: 0, z: 0 }, offset: 4 },
      { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
      { normal: { x: 0, y: 1, z: 0 }, offset: 3 },
      { normal: { x: 0, y: 0, z: -1 }, offset: 0 },
      { normal: { x: 0, y: 0, z: 1 }, offset: 4 },
    ],
  }],
};

/** A level walk from the west wall toward the room centre. */
const walk: Pick<Parameters<typeof observationEye>[0], "space" | "contains" | "from" | "to"> = {
  space: room,
  contains: prepareBuiltSpaceContainment(room),
  from: { x: 0, y: 1, z: 2 },
  to: { x: 2, y: 1, z: 2 },
};

void test("starts one quarter metre inside the wall and refuses a shorter reach", () => {
  assert.deepEqual(observationEye({ ...walk, reach: 0.125 }), {
    x: 0.25, y: 1, z: 2,
  });
  assert.equal(observationEye({ ...walk, reach: 0.12 }), null);
});

void test("walks thirty centimetres beyond an obstacle at the eye height", () => {
  const obstacle: IAutoMovieSubjectBox = {
    min: { x: 0.2, y: 1, z: 1 },
    max: { x: 0.75, y: 2, z: 3 },
  };
  const result = observationEye({ ...walk, obstacles: [obstacle], reach: 1 });
  assert.ok(result);
  assert.ok(Math.abs(result.x - 1.05) < 1e-12);
  assert.equal(result.y, 1);
  assert.equal(result.z, 2);
  assert.equal(observationEye({ ...walk, obstacles: [obstacle], reach: 0.5 }), null);
});

void test("ignores a box below the stationary eye and includes its top at eye height", () => {
  const position = { x: 1, y: 1, z: 2 };
  const probe: Parameters<typeof observationEye>[0] = { ...walk, from: position, to: position, reach: 0 };
  const box: IAutoMovieSubjectBox = {
    min: { x: 0.8, y: 0, z: 1.8 },
    max: { x: 1.2, y: 0.9, z: 2.2 },
  };
  assert.deepEqual(observationEye({ ...probe, obstacles: [box] }), position);
  assert.equal(observationEye({
    ...probe,
    obstacles: [{ ...box, max: { ...box.max, y: 1 } }],
  }), null);
});
