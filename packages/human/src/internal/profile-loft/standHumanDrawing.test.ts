import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanParameters,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { F_AVERAGE_PARAMETERS } from "../../executable/F_AVERAGE_PARAMETERS";
import { AutoMovieHumanBodyAnatomy } from "../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { humanCanonicalBindOf } from "../canonical-body/canonical-bind/humanCanonicalBindOf";
import { humanCalibrationRig } from "../model/humanCalibrationRig";
import { HUMAN_DRAWN_JOINTS } from "../rest-pose/drawn/HUMAN_DRAWN_JOINTS";
import { standHumanDrawing } from "./standHumanDrawing";

const parameters: IAutoMovieHumanParameters = structuredClone(F_AVERAGE_PARAMETERS) as IAutoMovieHumanParameters;
parameters.body.anatomy = AutoMovieHumanBodyAnatomy.resolve(parameters);
const known: readonly IAutoMovieHumanCalibrationBone[] = humanCanonicalBindOf(parameters).bones;
const landmarks: Parameters<typeof standHumanDrawing>[1] = {
  tragion: [72, 1562, 24], exocanthion: [47, 1590, 94], menton: [0, 1479, 95], vertex: [0, 1694, 15],
};
const drawn: readonly IAutoMovieHumanCalibrationBone[] = standHumanDrawing(HUMAN_DRAWN_JOINTS, landmarks, known);
const at: ReadonlyMap<string, IAutoMovieHumanCalibrationBone> = new Map(drawn.map((bone) => [bone.bone, bone]));

describe("a person standing on the drawing", (): void => {
  test("holds every drawn joint in place", (): void => {
    for (const [name, [left, up, forward]] of Object.entries(HUMAN_DRAWN_JOINTS))
      assert.deepEqual(at.get(name)!.position, [forward, up, left], name);
  });

  test("keeps the bones and their parents", (): void => {
    assert.deepEqual(
      drawn.map(({ bone, parent }) => [bone, parent]),
      known.map(({ bone, parent }) => [bone, parent]),
    );
  });

  test("reflects the left side on the right", (): void => {
    const mirror = ([x, y, z]: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => [x, y, -z];
    for (const { bone, position, toward } of drawn) {
      if (!bone.startsWith("right")) continue;
      const left: IAutoMovieHumanCalibrationBone = at.get(bone.replace(/^right/, "left"))!;
      assert.deepEqual([position, toward], [mirror(left.position), mirror(left.toward)], bone);
    }
  });

  test("ends every bone at the joint it ends at on the other skeleton", (): void => {
    for (const { bone, toward } of known) {
      const next: IAutoMovieHumanCalibrationBone | undefined =
        known.find(({ position }) => position.join() === toward.join());
      if (next) assert.deepEqual(at.get(bone)!.toward, at.get(next.bone)!.position, bone);
    }
  });

  test("gives a skeleton and a bind", (): void => {
    const rig: ReturnType<typeof humanCalibrationRig> = humanCalibrationRig(drawn, "test");
    assert.ok(rig.success);
    assert.equal(rig.value.skeleton.bones.length, drawn.length);
  });

  test("returns the skeleton that it already stands on", (): void => {
    const again: readonly IAutoMovieHumanCalibrationBone[] = standHumanDrawing(HUMAN_DRAWN_JOINTS, landmarks, drawn);
    again.forEach(({ bone, position, toward }, i): void => {
      position.forEach((value, axis) => assert.ok(Math.abs(value - drawn[i]!.position[axis]!) < 1e-9, bone));
      toward.forEach((value, axis) => assert.ok(Math.abs(value - drawn[i]!.toward[axis]!) < 1e-9, bone));
    });
  });
});
