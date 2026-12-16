import assert from "node:assert/strict";

import type { AutoMovieVector3Tuple, IAutoMovieHumanDeltoidCap, IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanShoulderRing } from "../../../generation/arm/shoulder/AutoMovieHumanShoulderRing";
import { AutoMovieHumanArmRootOval } from "../../../generation/attachment/AutoMovieHumanArmRootOval";
import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";

test("the canonical shoulder and limb rest share an axis under independent girth and breadth edits", (): void => {
  const initial: Map<number, AutoMovieVector3Tuple> = new Map();
  for (const breadth of [350, 410])
    for (const girth of [250, 305]) {
      const params: IAutoMovieHumanParameters = createHumanParameterExample();
      params.body.anatomy.biacromialBreadth = breadth;
      params.body.anatomy.upperArmCircumference = girth;
      const source: ReturnType<typeof AutoMovieHumanBodyLaw.prepareSources> =
        AutoMovieHumanBodyLaw.prepareSources(params);
      const result: ReturnType<typeof source.trunkSolution> = source.trunkSolution();
      assert.ok(result.success);
      const { column, landmarks, line, oval } = result.value;
      const scale: number = source.trunkInputs.scale;
      near(2 * landmarks.shoulder[2] / scale, breadth);
      const rest: ReturnType<typeof source.limbRest> = source.limbRest();
      const left: ReturnType<typeof rest.arm> = rest.arm("left");
      const right: ReturnType<typeof rest.arm> = rest.arm("right");
      assert.ok(left.success && right.success);
      const { shoulder, elbow } = left.value.bones;
      for (const id of ["shoulder", "elbow", "wrist"] as const) {
        const [x, y, z]: AutoMovieVector3Tuple = left.value.bones[id];
        assert.deepEqual(right.value.bones[id], [x, y, -z]);
      }
      assert.deepEqual(shoulder, oval.glenohumeral);
      const previous: AutoMovieVector3Tuple | undefined = initial.get(breadth);
      if (previous === undefined) initial.set(breadth, elbow);
      else assert.deepEqual(elbow, previous);
      const height: number = (landmarks.axilla + shoulder[1]) / 2;
      const section: IAutoMovieHumanDeltoidCap.IOval | null =
        AutoMovieHumanArmRootOval.at(oval, height);
      assert.ok(section);
      const fraction: number = (height - shoulder[1]) / (elbow[1] - shoulder[1]);
      near(section.x, shoulder[0] + fraction * (elbow[0] - shoulder[0]));
      near(section.z, shoulder[2] + fraction * (elbow[2] - shoulder[2]));
      const dx: number = elbow[0] - shoulder[0];
      const dy: number = elbow[1] - shoulder[1];
      const dz: number = elbow[2] - shoulder[2];
      const projectedArea: number = Math.PI * section.halfChord * section.rz *
        Math.abs(dy) / Math.hypot(dx, dy, dz);
      near(2 * Math.sqrt(Math.PI * projectedArea) / scale, girth);
      const read: (y: number) => number[] = AutoMovieHumanShoulderRing.prepareControls({
        column, line, oval, axilla: landmarks.axilla,
      });
      for (const y of [landmarks.axilla, height, shoulder[1], (shoulder[1] + line.from) / 2, line.from]) {
        const ring: number[] = read(y);
        assert.ok(ring.length > 0 && ring.every(Number.isFinite));
      }
    }
  assert.notDeepEqual(initial.get(350), initial.get(410));
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} differs from ${expected}`);
}
