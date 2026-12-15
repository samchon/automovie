import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { prepareQuadrupedFrames } from "./prepareQuadrupedFrames";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

function length(part: IAutoMovieModelPart): number {
  assert.equal(part.geometry.type, "primitive");
  if (part.geometry.type !== "primitive") return NaN;
  const shape = part.geometry.shape;
  assert.ok(shape.type === "capsule" || shape.type === "cylinder");
  return "height" in shape ? shape.height : NaN;
}

describe("prepareQuadrupedFrames", (): void => {
  const horse = requireArchetypeFixture(AutoMovieArchetypeHorse.create());
  const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
    "leftForeHumerus",
    "leftForeRadius",
    "leftForeCannon",
    "leftForePastern",
  ];

  test("puts each bar's frame at its upper joint, where the bar above it ends", (): void => {
    const frames = prepareQuadrupedFrames(horse, chain)(horse);
    assert.equal(frames.length, chain.length);
    for (let k = 1; k < chain.length; k++) {
      const above = horse.parts.find((part) => part.id === chain[k - 1]);
      const upper = frames[k - 1];
      const lower = frames[k];
      assert.ok(above !== undefined && upper !== undefined && lower !== undefined, `${chain[k]} is framed`);
      const end = AutoMovieCoreQuaternion.rotateVector(upper.rotation, {
        x: 0,
        y: length(above),
        z: 0,
      });
      const joint = lower.translation;
      const top = upper.translation;
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(Math.abs(top[axis] + end[axis] - joint[axis]) < 1e-9, `${chain[k]} ${axis}`);
    }
  });

  test("keeps each bar's displayed turn and scale", (): void => {
    const frames = prepareQuadrupedFrames(horse, chain)(horse);
    chain.forEach((bone, k): void => {
      const part = horse.parts.find((candidate) => candidate.id === bone)!;
      assert.deepEqual(frames[k]!.rotation, part.transform!.rotation);
      assert.deepEqual(frames[k]!.scale, part.transform!.scale);
    });
  });

  // Work-count guard: the bones' places are found in the source once, so a
  // pose reads the source never and only the framed parts of its own list,
  // not a search over every part, across repeated and interleaved poses.
  test("finds each bone's place once and reads only the framed parts of each pose", (): void => {
    let sourceReads: number = 0;
    const source = {
      get parts(): typeof horse.parts {
        ++sourceReads;
        return horse.parts;
      },
    };
    const reader = prepareQuadrupedFrames(source, chain);
    const prepared: number = sourceReads;
    assert.ok(prepared > 0);
    const rest = prepareQuadrupedFrames(horse, chain)(horse);
    const shifted = horse.parts.map((part: IAutoMovieModelPart): IAutoMovieModelPart =>
      part.transform === null ? part : { ...part, transform: { ...part.transform, translation: { ...part.transform.translation, z: part.transform.translation.z + 1 } } });
    for (const [k, parts] of [horse.parts, shifted, horse.parts, shifted, shifted].entries()) {
      let partReads: number = 0;
      const listed: IAutoMovieModelPart[] = new Proxy([...parts], {
        get(target: IAutoMovieModelPart[], prop: string | symbol, receiver: unknown): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++partReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const frames = reader({ archetype: horse.archetype, record: horse.record, parts: listed });
      assert.equal(partReads, chain.length, `pose ${k}`);
      // A rigid shift of every part shifts every frame by the same metre.
      const dz: number = parts === shifted ? 1 : 0;
      frames.forEach((frame, j): void => {
        const at = rest[j]!.translation;
        assert.ok(frame !== undefined && Math.hypot(frame.translation.x - at.x, frame.translation.y - at.y, frame.translation.z - at.z - dz) <= 1e-12, `pose ${k} bone ${j}`);
      });
    }
    assert.equal(sourceReads, prepared);
  });

  test("refuses a bone part with no transform", (): void => {
    const bare = {
      archetype: horse.archetype,
      record: horse.record,
      parts: horse.parts.map((part) => (part.id === "leftForeRadius" ? { ...part, transform: null } : part)),
    };
    assert.throws(
      () => prepareQuadrupedFrames(horse, chain)(bare),
      (error: unknown) =>
        error instanceof RangeError && error.message === "The quadruped has no transformed leftForeRadius part",
    );
  });
});
