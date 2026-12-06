import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { QUADRUPED_SKELETON_BONES } from "../quadruped-anatomy/QUADRUPED_SKELETON_BONES";
import { speciesQuadrupedArchetype } from "../quadruped-anatomy/speciesQuadrupedArchetype";
import { prepareQuadrupedFrames } from "../quadruped-placement/prepareQuadrupedFrames";
import type { IEquineExpressionPoseChannels } from "./IEquineExpressionPoseChannels";
import { prepareEquineExpressionPose } from "./prepareEquineExpressionPose";
import { preparePoseEquineExpressionPose } from "./preparePoseEquineExpressionPose";

describe("preparePoseEquineExpressionPose", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "bare" }, 83);
  const species = speciesQuadrupedArchetype(horse);
  const framesOf = prepareQuadrupedFrames(horse, QUADRUPED_SKELETON_BONES);
  const rest: readonly IAutoMovieTransform[] = framesOf(horse);
  const prepared = prepareEquineExpressionPose(horse, species.nodding, species.noddingContacts ?? [], rest);
  const pose = preparePoseEquineExpressionPose(prepared);
  const sample = {
    archetype: horse,
    placement: { translation: { x: 2, y: 0, z: 1 }, rotation: AutoMovieEngineQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } },
  };
  const still: IEquineExpressionPoseChannels = { ears: {}, jaw: 0, lip: 0, roll: 0, tail: { raise: 0, swing: 0 } };
  /** The part ids whose transform changed from the source. */
  function moved(model: typeof horse): string[] {
    return model.parts
      .filter((part: IAutoMovieModelPart, index: number): boolean => {
        const was = horse.parts[index]?.transform;
        if (part.transform === null || was === null || was === undefined) return false;
        return AutoMovieEngineVector3.distance(part.transform.translation, was.translation) > 1e-9 || Math.abs(Math.abs(AutoMovieEngineQuaternion.multiply(part.transform.rotation, AutoMovieEngineQuaternion.inverse(was.rotation)).w) - 1) > 1e-9;
      })
      .map((part: IAutoMovieModelPart): string => part.id);
  }

  test("keeps the sample's placement and, with every channel still, its parts", (): void => {
    const posed = pose(sample, rest, still);
    assert.deepEqual(posed.placement, sample.placement);
    assert.deepEqual(moved(posed.archetype), []);
  });

  test("opens the jaw on the jaw channel, moving nothing above it", (): void => {
    const changed: string[] = moved(pose(sample, rest, { ...still, jaw: 12 }).archetype);
    assert.ok(changed.includes("jaw"));
    for (const id of changed) assert.ok(id === "jaw" || id === "lip", id);
  });

  test("raises the tail without moving the trunk, the head or the limbs", (): void => {
    const changed: string[] = moved(pose(sample, rest, { ...still, tail: { raise: 25, swing: 0 } }).archetype);
    assert.ok(changed.includes("tail"));
    for (const id of changed) assert.ok(!["trunk", "neck", "head", "jaw", ...QUADRUPED_SKELETON_BONES.filter((bone): boolean => bone.endsWith("Fore") || bone.endsWith("Hind"))].includes(id), id);
  });
});
