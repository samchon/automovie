import { AutoMovieEngineEntity, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createBird } from "./createBird";

/** The model's own placement: the entity's root at the world origin. */
const ROOT: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** The wings, each mirrored. */
const SIDES = ["left", "right"] as const;

test("draws the rock pigeon's band middles unseeded and lays the arm wing on Johnston's humerus and ulna", (): void => {
  const bird = createBird({});
  // All About Birds: length 0.30 to 0.36 m, wingspan 0.50 to 0.67 m, 265 to 380 g.
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(bird.dimensions).map(([k, v]) => [k, Math.round(v * 1e6) / 1e6]),
    ),
    { length: 0.33, span: 0.585, mass: 0.3225 },
  );
  // At the band's middle the bones are Johnston's means: 45.4 mm and 54.9 mm.
  for (const side of SIDES) {
    const shoulder: IAutoMovieVector3 = bird.affordance(`${side}Shoulder`).frame.translation;
    const wrist: IAutoMovieVector3 = bird.affordance(`${side}Wrist`).frame.translation;
    assert.ok(Math.abs(Math.abs(wrist.x - shoulder.x) - (0.0454 + 0.0549)) <= 1e-12);
  }
});

test("is an entity whose shoulders swing 90 degrees each way and whose wrists ride them", (): void => {
  const entity: IAutoMovieEntity = AutoMovieEngineEntity.fromModel(createBird({}));
  const bone = (id: string): IAutoMovieArticulatedRig.IBone<string> =>
    entity.rig.bones.find(({ bone }) => bone === id)!;
  for (const side of SIDES) {
    const shoulder = bone(`${side}Shoulder`);
    const wrist = bone(`${side}Wrist`);
    assert.deepEqual(
      [shoulder.joint.type, shoulder.joint.type === "revolute" ? shoulder.joint.limit : null],
      ["revolute", { type: "range", min: -90, max: 90 }],
    );
    assert.deepEqual(
      [wrist.parent, wrist.joint.type, wrist.joint.type === "revolute" ? wrist.joint.limit : null],
      [`${side}Shoulder`, "revolute", { type: "range", min: 0, max: 90 }],
    );
  }
});

test("raises each wing on a positive shoulder travel and sweeps each hand back on a positive wrist travel", (): void => {
  const prepared = AutoMovieEngineEntity.prepare(AutoMovieEngineEntity.fromModel(createBird({})));
  const rest = prepared.pose({ root: ROOT, links: {}, travels: {} }).links;
  for (const side of SIDES) {
    const raised = prepared.pose({
      root: ROOT,
      links: {},
      travels: { [`${side}Shoulder`]: 40 },
    }).links;
    assert.ok(
      raised[`${side}Wrist`]!.position.y > rest[`${side}Wrist`]!.position.y + 0.05,
      `${side} wrist rises`,
    );
    const tucked = prepared.pose({
      root: ROOT,
      links: {},
      travels: { [`${side}Wrist`]: 60 },
    }).links;
    // The wrist frame's +X runs out along the hand; tucked, it points back.
    const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      tucked[`${side}Wrist`]!.rotation,
      { x: 1, y: 0, z: 0 },
    );
    assert.ok(along.z < -0.8, `${side} hand sweeps back: ${along.z}`);
  }
});
