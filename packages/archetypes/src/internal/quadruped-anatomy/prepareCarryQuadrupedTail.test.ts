import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { prepareQuadrupedFootingArchetype } from "../quadruped-footing/prepareQuadrupedFootingArchetype";
import { prepareCarryQuadrupedTail } from "./prepareCarryQuadrupedTail";
import { speciesQuadrupedArchetype } from "./speciesQuadrupedArchetype";

describe("prepareCarryQuadrupedTail", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "bare" }, 23);
  const species = speciesQuadrupedArchetype(horse);
  const identity: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  /** A level floor at a height under the whole horse. */
  function floor(height: number): AutoMovieArchetypeQuadrupedFooting.IPlan {
    const plan = prepareQuadrupedFootingArchetype(
      "horse",
      { planes: [{ id: "floor", origin: { x: 0, y: height, z: 0 }, x: [-10, 10], z: [-10, 10], slope: { x: 0, z: 0 } }] },
      false,
    );
    assert.ok(plan !== undefined);
    return plan;
  }
  /** The tail bar's lower end, in the world. */
  function low<Id extends string, D extends string>(model: AutoMovieArchetype<Id, D>): number {
    const tail: IAutoMovieModelPart | undefined = model.parts.find((part: IAutoMovieModelPart): boolean => part.id === "tail");
    assert.ok(tail !== undefined && tail.transform !== null);
    assert.ok(tail.geometry.type === "primitive" && (tail.geometry.shape.type === "capsule" || tail.geometry.shape.type === "cylinder"));
    const half = AutoMovieEngineQuaternion.rotateVector(tail.transform.rotation, { x: 0, y: tail.geometry.shape.height / 2, z: 0 });
    return Math.min(AutoMovieEngineVector3.add(tail.transform.translation, half).y, AutoMovieEngineVector3.subtract(tail.transform.translation, half).y);
  }

  test("leaves a tail that hangs clear of the ground untouched", (): void => {
    const carry = prepareCarryQuadrupedTail(horse, species, floor(0));
    assert.equal(carry(horse, identity), horse);
  });

  test("turns a tail its ground reaches up and back, off the ground", (): void => {
    // Ground raised to the tail's lower end: the end no longer keeps its rest clearance.
    const before: number = low(horse);
    const carried = prepareCarryQuadrupedTail(horse, species, floor(before))(horse, identity);
    assert.notEqual(carried, horse);
    assert.ok(low(carried) > before);
  });

  test("moves no part but the tail", (): void => {
    const carried = prepareCarryQuadrupedTail(horse, species, floor(low(horse)))(horse, identity);
    for (const part of horse.parts) {
      if (part.id === "tail" || part.transform === null) continue;
      const moved: IAutoMovieModelPart | undefined = carried.parts.find((each: IAutoMovieModelPart): boolean => each.id === part.id);
      assert.ok(moved !== undefined && moved.transform !== null);
      assert.ok(AutoMovieEngineVector3.distance(moved.transform.translation, part.transform.translation) <= 1e-9, part.id);
    }
  });
});
