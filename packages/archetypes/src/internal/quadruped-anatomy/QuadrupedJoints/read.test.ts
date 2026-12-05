import type {
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
} from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import {
  AutoMovieArchetypeDog,
  AutoMovieArchetypeQuadrupedBody,
} from "../../../index";
import type { IReadResult } from "./IReadResult";
import { read } from "./read";

test("admits a positive subnormal tail radius without changing the four limb chains", (): void => {
  const dog: ReturnType<typeof AutoMovieArchetypeDog.create> =
    AutoMovieArchetypeDog.create(
      {
        mass: 22,
        cohort: "pet",
        collar: {
          width: 0.02,
          thickness: 0.003,
          leadLength: 0.6,
          leadRadius: 0.004,
        },
      },
      43,
    );

  // The 32 collar cells supplement the two barrel cells.
  assert.equal(dog.convexCells.size, 34);
  assert.ok(dog.convexCells.has("trunk"));
  assert.ok(dog.convexCells.has("hindquarters"));
  assert.equal(dog.affordances[0]?.id, "lead");

  const original: IReadResult = read(dog);
  const parts: IAutoMovieModelPart[] = structuredClone(dog.parts);
  const tail: IAutoMovieModelPart | undefined = parts.find(
    (part: IAutoMovieModelPart): boolean => part.id === "tail",
  );
  assert.ok(tail?.geometry.type === "primitive");
  const shape: IAutoMoviePrimitiveShape = tail.geometry.shape;
  assert.ok(shape.type === "capsule" || shape.type === "cylinder");

  const modified: Parameters<typeof read>[0] = {
    archetype: dog.archetype,
    record: dog.record,
    parts,
  };
  shape.radius = 0;
  assert.throws(
    () => read(modified),
    /Quadruped tail requires positive dimensions/,
  );
  shape.radius = Number.MIN_VALUE;
  const subnormal: IReadResult = read(modified);

  for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
    assert.equal(subnormal.limbs[limb].length, 5, limb);
    assert.deepEqual(subnormal.limbs[limb], original.limbs[limb], limb);
    assert.deepEqual(
      subnormal.attachments[limb],
      original.attachments[limb],
      limb,
    );
  }
});
