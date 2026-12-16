import assert from "node:assert/strict";

import type { IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";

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
  const prepared: ReturnType<typeof AutoMovieHumanBodyLaw.prepareSources> =
    AutoMovieHumanBodyLaw.prepareSources(input);
  const feet: ReturnType<typeof AutoMovieHumanBodyLaw.footDimensions> =
    AutoMovieHumanBodyLaw.footDimensions(input);
  control.revoke();
  assert.deepEqual(prepared.limbs.feet, feet);
  assert.equal(feet.left.length, 235);
  assert.equal(feet.right.length, 257);
  assert.equal(prepared.limbs.crotch, 827.5);
  const sources: ReturnType<typeof prepared.limbSources> = prepared.limbSources();
  assert.ok(sources.leg("left"));
  assert.ok(sources.leg("right"));
  assert.ok(prepared.common().success);
});
