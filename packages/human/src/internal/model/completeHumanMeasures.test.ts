import type { IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { admitHumanParameters } from "../parameter-resolution/admitHumanParameters";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { completeHumanMeasures } from "./completeHumanMeasures";

test("completes a person of whom only a few measures are known, so that admission reads everything", (): void => {
  for (const sex of ["female", "male"] as const) {
    const body: IAutoMovieHumanParameters["body"] = { anatomy: { sex, stature: 1690 } };
    const admitted: ReturnType<typeof admitHumanParameters> = admitHumanParameters({ body, ...completeHumanMeasures({ body }) });
    assert.ok(admitted.success, admitted.success ? undefined : JSON.stringify(admitted.errors));
  }
});

test("keeps every stated measure on its own side and lets it move the absent ones", (): void => {
  const body: IAutoMovieHumanParameters["body"] = { anatomy: { sex: "female", stature: 1690 } };
  const plain: ReturnType<typeof completeHumanMeasures> = completeHumanMeasures({ body });
  const measured: ReturnType<typeof completeHumanMeasures> = completeHumanMeasures({
    body,
    head: { face: { nose: { width: 40 } } },
    extremities: { hands: { left: { handLength: 200 } }, feet: { right: { footLength: 262 } } },
  });
  assert.equal(measured.extremities.hands!.left.handLength, 200);
  assert.ok(measured.extremities.hands!.right.handLength > plain.extremities.hands!.right.handLength);
  assert.ok(measured.extremities.hands!.left.palmLength > plain.extremities.hands!.left.palmLength);
  assert.equal(measured.extremities.feet!.right.footLength, 262);
  assert.ok(measured.extremities.feet!.left.footBreadth > plain.extremities.feet!.left.footBreadth);
  assert.equal(measured.head.face.nose.width, 40);
  assert.ok(measured.head.face.nose.height > plain.head.face.nose.height);
  const noseOnly: ReturnType<typeof completeHumanMeasures> = completeHumanMeasures({
    body,
    head: { face: { nose: { width: 40 } } },
  });
  assert.equal(noseOnly.head.face.nose.width, 40);
  assert.equal(noseOnly.head.face.nose.height, plain.head.face.nose.height);
});

test("completes a leg that is stated on one side and leaves unstated legs absent", (): void => {
  const body: IAutoMovieHumanParameters["body"] = { anatomy: { sex: "female", stature: 1690, inseam: 740 } };
  assert.equal(completeHumanMeasures({ body }).extremities.legs, undefined);
  const { legs } = completeHumanMeasures({ body, extremities: { legs: { left: { inseam: 760 } } } }).extremities;
  assert.equal(legs!.left.inseam, 760);
  assert.equal(legs!.right.inseam, 740);
  assert.equal(legs!.left.midpatellaHeight, legs!.right.midpatellaHeight);
});

test("completes an arm that is stated on one side and leaves unstated arms absent", (): void => {
  const body: IAutoMovieHumanParameters["body"] = { anatomy: { sex: "female", stature: 1690, upperArmLength: 310 } };
  assert.equal(completeHumanMeasures({ body }).extremities.arms, undefined);
  const { arms } = completeHumanMeasures({ body, extremities: { arms: { left: { upperArmLength: 330 } } } }).extremities;
  assert.equal(arms!.left.upperArmLength, 330);
  assert.equal(arms!.right.upperArmLength, 310);
  assert.equal(arms!.left.forearmLength, arms!.right.forearmLength);
});

test("returns a complete person unchanged and leaves a faulty measure for admission to name", (): void => {
  const person: IAutoMovieHumanParameters = createHumanParameterExample();
  const complete: ReturnType<typeof completeHumanMeasures> = completeHumanMeasures(person);
  assert.deepEqual(complete.head, person.head);
  const faulty: ReturnType<typeof completeHumanMeasures> = completeHumanMeasures({
    body: person.body, head: { ...person.head, circumference: Number.NaN },
  });
  assert.ok(Number.isNaN(faulty.head.circumference));
});
