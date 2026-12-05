import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { QUADRUPED_SKELETON_BONES } from "../quadruped-anatomy/QUADRUPED_SKELETON_BONES";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { emitApplyQuadrupedCarrierPose } from "./emitApplyQuadrupedCarrierPose";
import { ofQuadrupedCarriage } from "./ofQuadrupedCarriage";
import { prepareQuadrupedFrames } from "./prepareQuadrupedFrames";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

describe("emitApplyQuadrupedCarrierPose", (): void => {
  const horse = AutoMovieArchetypeHorse.create();
  const rest = prepareQuadrupedFrames(horse, QUADRUPED_SKELETON_BONES)(horse);
  const carriage = ofQuadrupedCarriage(horse, AutoMovieArchetypeQuadruped.species(horse));

  test("moves every part and contact with its carrier, leaving the source as it was", (): void => {
    // Every bone lifted 0.5 m: every part and contact rises with it.
    const lifted: IAutoMovieTransform[] = rest.map((frame) => ({
      ...frame,
      translation: { ...frame.translation, y: frame.translation.y + 0.5 },
    }));
    const before = horse.parts.map((part) => part.transform!.translation.y);
    const moved = emitApplyQuadrupedCarrierPose(horse, rest, lifted, carriage.parts, carriage.contacts);
    assert.equal(moved.parts.length, horse.parts.length);
    moved.parts.forEach((part, k): void => {
      assert.equal(part.id, horse.parts[k]!.id);
      near(part.transform!.translation.y, before[k]! + 0.5);
      near(part.transform!.translation.x, horse.parts[k]!.transform!.translation.x);
    });
    moved.affordances.forEach((contact, k): void =>
      near(contact.frame.translation.y, horse.affordances[k]!.frame.translation.y + 0.5),
    );
    horse.parts.forEach((part, k): void => assert.equal(part.transform!.translation.y, before[k]));
  });

  test("moves a part by its own carrier, not the trunk's, when only that bone moves", (): void => {
    // Only the head moves; the trunk's carried parts stay and the head's follow.
    const head = QUADRUPED_SKELETON_BONES.indexOf("head");
    const posed: IAutoMovieTransform[] = rest.map((frame, k) =>
      k === head ? { ...frame, translation: { ...frame.translation, z: frame.translation.z + 0.25 } } : frame,
    );
    const moved = emitApplyQuadrupedCarrierPose(horse, rest, posed, carriage.parts, carriage.contacts);
    horse.parts.forEach((part, k): void => {
      const shift = part.id === "head" ? 0.25 : carriage.parts[k] === undefined ? 0 : null;
      if (shift === null) return;
      near(moved.parts[k]!.transform!.translation.z, part.transform!.translation.z + shift);
    });
  });
});
