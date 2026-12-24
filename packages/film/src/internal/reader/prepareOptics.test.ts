import assert from "node:assert/strict";
import { test } from "vitest";

import { refuse } from "../diagnostics/refuse";
import { prepareOptics } from "./prepareOptics";

type Input = Parameters<typeof prepareOptics>;

const REQUEST: Input[0] = {} as Input[0];
const SHOT: Input[2] = { lens: { focalLength: 56 }, exposure: { aperture: 2, shutter: 0.02, iso: 100, circleOfConfusion: 0.03 } } as Input[2];

test("a setting without a meaning is told and taken as a common one, and the others stay", (): void => {
  const asked: unknown[] = [];
  const queries: Input[1] = { exposure: (_request: unknown, input: unknown) => {
    asked.push(input);
    return { success: true, value: { pupilDiameter: 10, exposure: 1 } };
  } } as unknown as Input[1];
  const result: ReturnType<typeof prepareOptics> = prepareOptics(REQUEST, queries,
    { ...SHOT, exposure: { ...SHOT.exposure, aperture: 0 } });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["exposure", "aperture"]]);
  assert.deepEqual(result.value.settings, { ...SHOT.exposure, aperture: 5.6 });
  assert.deepEqual(asked, [{ settings: result.value.settings, focalLength: 56 }]);
});

test("settings that no number holds together are all taken as common ones", (): void => {
  const queries: Input[1] = { exposure: () => refuse("film.exposure", "optics", ["settings"], 0, "A number", "It overflows.", "Change it.") } as
    unknown as Input[1];
  const result: ReturnType<typeof prepareOptics> = prepareOptics(REQUEST, queries, SHOT);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["settings"], ["exposure"]]);
  // 56 mm at f/5.6, and 1/50 s at ISO 100 over 120 x 5.6 squared.
  assert.ok(Math.abs(result.value.optics.pupilDiameter - 10) < 1e-12);
  assert.ok(Math.abs(result.value.optics.exposure - 2 / 3763.2) < 1e-15);
});