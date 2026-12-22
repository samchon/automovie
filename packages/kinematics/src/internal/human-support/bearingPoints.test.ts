import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { bearingPoints } from "./bearingPoints";
import { FOOT_BEARING } from "./FOOT_BEARING";

type IContact = Parameters<typeof bearingPoints>[0]["contact"];
const FLOOR: Frame = { position: { x: 0, y: 0.2, z: 0 }, rotation: Q.identity() };
const PLANT: IContact = { kind: "plant", part: "leftFoot", support: { kind: "ground", height: 0.2 } };
const HEEL: Vector = { x: 1, y: 0.2, z: -0.06 }, BALL: Vector = { x: 1, y: 0.2, z: 0.13 };
const material = (patch?: readonly Vector[]): Reader.IContact["material"] =>
  ({ bone: "leftFoot", point: { x: 0.1, y: 0, z: 0.2 }, normal: { x: 0, y: 1, z: 0 }, clearance: 0, patch });

describe("bearingPoints", () => {
  it("takes the part of a planted sole that is down, at the height of the ground", () => {
    const near: Vector = { ...BALL, y: 0.2 + FOOT_BEARING / 2 }, raised: Vector = { x: 1, y: 0.2 + 2 * FOOT_BEARING, z: 0.19 };
    const read = (contact: IContact) => bearingPoints({ contact, frame: FLOOR, point: HEEL, sole: [HEEL, near, raised] });
    assert.deepEqual(read(PLANT), [HEEL, BALL]);
    assert.deepEqual(read({ ...PLANT, kind: "pivot" }), [HEEL, BALL]);
    // A foot that slides touches where it is lowest.
    assert.deepEqual(read({ ...PLANT, kind: "bear" }), [HEEL]);
  });

  it("bears at one point where no part of the sole is down or the ground is tilted", () => {
    const above: Vector = { ...BALL, y: 0.4 };
    assert.deepEqual(bearingPoints({ contact: PLANT, frame: FLOOR, point: above, sole: [above] }), [above]);
    const tilted: Frame = { ...FLOOR, rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(20) };
    assert.deepEqual(bearingPoints({ contact: PLANT, frame: tilted, point: HEEL, sole: [HEEL, BALL] }), [HEEL]);
  });

  it("puts what the contact states before the sole", () => {
    const sole = [HEEL, BALL];
    const read = (contact: IContact) => bearingPoints({ contact, frame: FLOOR, point: HEEL, sole });
    assert.deepEqual(read({ ...PLANT, material: material([{ x: 0, y: 0, z: 0 }, { x: 0.5, y: 0, z: 0 }]) }),
      [{ x: 0, y: 0.2, z: 0 }, { x: 0.5, y: 0.2, z: 0 }]);
    assert.deepEqual(read({ ...PLANT, material: material() }), [{ x: 0.1, y: 0.2, z: 0.2 }]);
    assert.deepEqual(read({ ...PLANT, support: { kind: "ground", frame: FLOOR, point: { x: 0.3, y: 0, z: 0 } } }),
      [{ x: 0.3, y: 0.2, z: 0 }]);
  });

  it("lets the lowest point of the sole stand for a surface that is not known", () => {
    const raised: Vector = { ...BALL, y: 0.3 };
    const contact: IContact = { ...PLANT, support: { kind: "prop", subject: "board" } };
    assert.deepEqual(bearingPoints({ contact, frame: null, point: HEEL, sole: [HEEL, raised] }), [HEEL]);
    assert.deepEqual(bearingPoints({ contact, frame: null, point: HEEL, sole: [HEEL, BALL] }), [HEEL, BALL]);
    assert.deepEqual(bearingPoints({ contact, frame: null, point: null, sole: null }), []);
  });
});
