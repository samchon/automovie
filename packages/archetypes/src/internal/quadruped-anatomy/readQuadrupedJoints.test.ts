import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieArchetypeDog } from "../../animals/AutoMovieArchetypeDog";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedJointsReadResult } from "./IQuadrupedJointsReadResult";
import { readQuadrupedJoints } from "./readQuadrupedJoints";

/** A collared pet dog: barrel cells plus collar cells beside its rigid bars. */
function dog(): ReturnType<typeof AutoMovieArchetypeDog.create> {
  return AutoMovieArchetypeDog.create(
    {
      mass: 22,
      cohort: "pet",
      collar: { width: 0.02, thickness: 0.003, leadLength: 0.6, leadRadius: 0.004 },
    },
    43,
  );
}

/** The dog's parts as an editable copy with one bar changed. */
function edited(
  source: ReturnType<typeof dog>,
  id: string,
  edit: (part: IAutoMovieModelPart) => void,
): Parameters<typeof readQuadrupedJoints>[0] {
  const parts: IAutoMovieModelPart[] = structuredClone(source.parts);
  edit(parts.find((part: IAutoMovieModelPart): boolean => part.id === id)!);
  return { archetype: source.archetype, record: source.record, parts };
}

function shapeHeight(part: IAutoMovieModelPart): number {
  assert.ok(part.geometry.type === "primitive");
  const shape = part.geometry.shape;
  assert.ok(shape.type === "capsule" || shape.type === "cylinder");
  return shape.height;
}

describe("QuadrupedJoints.read", (): void => {
  test("reads five joints per limb, each link as long as its bar's span", (): void => {
    const animal: ReturnType<typeof dog> = dog();
    const result: IQuadrupedJointsReadResult = readQuadrupedJoints(animal);
    for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
      const points: readonly IAutoMovieVector3[] = result.limbs[limb];
      assert.equal(points.length, 5, limb);
      AutoMovieArchetypeQuadrupedBody.BONES[limb].forEach(
        (bone: string, index: number): void => {
          const span: number = Math.hypot(
            points[index + 1]!.x - points[index]!.x,
            points[index + 1]!.y - points[index]!.y,
            points[index + 1]!.z - points[index]!.z,
          );
          const part: IAutoMovieModelPart = animal.parts.find(
            (candidate: IAutoMovieModelPart): boolean => candidate.id === bone,
          )!;
          assert.ok(Math.abs(span - shapeHeight(part)) <= 1e-12, bone);
        },
      );
    }
  });

  test("admits a positive subnormal bar radius without moving any joint", (): void => {
    // Cap radius never changes a joint, so only its sign is admitted.
    const animal: ReturnType<typeof dog> = dog();
    const original: IQuadrupedJointsReadResult = readQuadrupedJoints(animal);
    const subnormal: IQuadrupedJointsReadResult = readQuadrupedJoints(
      edited(animal, "tail", (part: IAutoMovieModelPart): void => {
        if (part.geometry.type === "primitive" && part.geometry.shape.type !== "box")
          (part.geometry.shape as { radius: number }).radius = Number.MIN_VALUE;
      }),
    );
    assert.deepEqual(subnormal.limbs, original.limbs);
    assert.deepEqual(subnormal.attachments, original.attachments);
  });

  test("refuses a bar without positive dimensions", (): void => {
    const animal: ReturnType<typeof dog> = dog();
    assert.throws(
      (): unknown =>
        readQuadrupedJoints(
          edited(animal, "tail", (part: IAutoMovieModelPart): void => {
            (part.geometry as { shape: { radius: number } }).shape.radius = 0;
          }),
        ),
      /Quadruped tail requires positive dimensions/,
    );
  });

  test("refuses repeated, missing or detached bars", (): void => {
    const animal: ReturnType<typeof dog> = dog();
    const humerus: IAutoMovieModelPart = animal.parts.find(
      (part: IAutoMovieModelPart): boolean => part.id === "leftForeHumerus",
    )!;
    assert.throws(
      (): unknown => readQuadrupedJoints({ archetype: animal.archetype, record: animal.record, parts: [...animal.parts, humerus] }),
      /Repeated quadruped part: leftForeHumerus/,
    );
    assert.throws(
      (): unknown =>
        readQuadrupedJoints({
          archetype: animal.archetype,
          record: animal.record,
          parts: animal.parts.filter(
            (part: IAutoMovieModelPart): boolean => part !== humerus,
          ),
        }),
      /Missing actual quadruped bar: leftForeHumerus/,
    );
    assert.throws(
      (): unknown =>
        readQuadrupedJoints(
          edited(animal, "leftForeRadius", (part: IAutoMovieModelPart): void => {
            part.transform!.translation.y += 0.01;
          }),
        ),
      /junction leftFore\/1 has a gap/,
    );
  });
});
