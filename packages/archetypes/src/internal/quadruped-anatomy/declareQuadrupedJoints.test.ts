import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EQUID_INPUTS } from "../../executable/cases/internal/EQUID_INPUTS";
import { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { QUADRUPED_SKELETON_BONES } from "./QUADRUPED_SKELETON_BONES";

const LOCKED = { min: 0, max: 0 } as const;
const FILE = "src/internal/quadruped-anatomy/declareQuadrupedJoints.test.ts";

/**
 * The flexions that the acts of the face ask for, degrees: ears pinned flat back
 * and pricked flat ahead, a curled lip, a yawn and a chewing jaw, and a head
 * lowered in a threat. No act turns these joints about another axis.
 */
const FACE: Readonly<Record<string, readonly number[]>> = {
  leftEar: [-90, 90],
  rightEar: [-90, 90],
  lip: [-45],
  jaw: [3, 18],
  head: [-5],
};

const balls = (declaration: IAutoMovieModelDeclaration) =>
  new Map(
    (declaration.joints ?? []).flatMap((joint) =>
      joint.kind === "ball" ? [[joint.id as string, joint] as const] : [],
    ),
  );

const animals = {
  dog: balls(
    AutoMovieArchetypeDog.create(
      { location: { file: FILE, line: 24, column: 5 }, mass: 22, cohort: "pet" },
      43,
    ),
  ),
  horse: balls(AutoMovieArchetypeHorse.create(EQUID_INPUTS.horse, 1)),
};

describe.each(Object.entries(animals))("the joints of a %s", (_, joints) => {
  test("leave no axis without a range", (): void => {
    assert.ok(joints.size > 20);
    for (const [id, { flexion, abduction, twist }] of joints) {
      assert.ok(QUADRUPED_SKELETON_BONES.some((bone) => bone === id), id);
      assert.ok(flexion !== undefined, `${id} flexes within a range`);
      assert.ok(abduction !== undefined, `${id} swings aside within a range`);
      assert.ok(twist !== undefined, `${id} twists within a range`);
    }
  });

  test("let the face do what its acts ask", (): void => {
    const face = Object.entries(FACE).filter(([id]) => joints.has(id));
    assert.ok(face.length >= 3);
    for (const [id, angles] of face) {
      const range = joints.get(id)?.flexion as { min: number; max: number };
      for (const angle of angles)
        assert.ok(range.min <= angle && angle <= range.max, `${id} at ${angle}`);
    }
  });

  test("bend the lower limbs in one plane", (): void => {
    for (const id of [
      "leftForeRadius",
      "rightForeCannon",
      "leftForePastern",
      "rightHindCannon",
      "leftHindPastern",
      "head",
    ]) {
      assert.deepEqual(joints.get(id)?.abduction, LOCKED, id);
      assert.deepEqual(joints.get(id)?.twist, LOCKED, id);
    }
  });

  test("turn both stifles by mirrored ranges", (): void => {
    const left = joints.get("leftHindTibia")!;
    const right = joints.get("rightHindTibia")!;
    const mirrored = (
      range: Readonly<{ min?: unknown; max?: unknown }> | undefined,
    ) => [-Number(range?.max), -Number(range?.min)];
    assert.deepEqual(
      [Number(left.twist?.min), Number(left.twist?.max)],
      mirrored(right.twist).map((value) => value + 0),
    );
    assert.deepEqual(
      [Number(left.abduction?.min), Number(left.abduction?.max)],
      mirrored(right.abduction).map((value) => value + 0),
    );
    assert.ok(Number(left.twist?.max) > 20 && Number(left.twist?.max) < 21);
  });
});
