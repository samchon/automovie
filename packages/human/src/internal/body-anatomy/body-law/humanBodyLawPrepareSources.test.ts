import assert from "node:assert/strict";

import type {
  IAutoMovieHumanBodySources,
  IAutoMovieHumanLimbRest,
  IAutoMovieHumanParameters,
} from "@automovie/interface";
import { test } from "vitest";

import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";
import { humanBodyLawPrepareSources } from "./humanBodyLawPrepareSources";

test("delayed sources keep the preparation's own measurements", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.body.anatomy.inseam = 760;
  input.extremities = {
    feet: {
      left: { footLength: 235, footBreadth: 91, ankleHeight: 64 },
      right: { footLength: 257, footBreadth: 95, ankleHeight: 71 },
    },
  };
  const control: ReturnType<typeof Proxy.revocable<typeof input.body.anatomy>> =
    Proxy.revocable(input.body.anatomy, {});
  input.body.anatomy = control.proxy;
  const prepared: IAutoMovieHumanBodySources.IOriginal = humanBodyLawPrepareSources(input);
  control.revoke();
  const { feet, crotch } = prepared.limbs;
  assert.equal(feet.left.length, 235);
  assert.equal(feet.right.length, 257);
  assert.equal(crotch, 827.5);
  const rest: IAutoMovieHumanLimbRest.IOutput = prepared.limbRest();
  assert.ok(rest.leg("left"));
  assert.ok(rest.leg("right"));
  assert.ok(rest.arm("left").bones.shoulder[1] < prepared.headJoints.neck[1]);
});
