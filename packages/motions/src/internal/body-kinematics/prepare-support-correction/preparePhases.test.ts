import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IContact } from "./IContact";
import { preparePhases } from "./preparePhases";

const LEFT_LEG = ["leftUpperLeg", "leftLowerLeg", "leftFoot", "leftToes"] as const;
const contact = (start: number, end: number, bears: boolean = true): IContact =>
  ({
    contact: { start, end },
    open: (ratio: number): boolean => start <= ratio && ratio < end,
    bears,
    limb: LEFT_LEG,
  }) as unknown as IContact;

test("lays half-open phases at the contact boundaries, none before the first or where nothing bears", async () => {
  const body = await humanFixtureBody("m-average");
  const phase = preparePhases(body, { by: "hips" } as never, [contact(0, 0.4), contact(0.5, 0.7), contact(0.45, 0.48, false)], []);
  assert.equal(phase(-0.1), undefined);
  assert.notEqual(phase(0), undefined);
  assert.equal(phase(0.39), phase(0));
  assert.equal(phase(0.4), undefined);
  assert.equal(phase(0.46), undefined);
  assert.notEqual(phase(0.5), undefined);
  assert.equal(phase(0.7), undefined);
  assert.deepEqual(phase(0.5)!.bearing.map(({ contact: c }) => c.start), [0.5]);
});

test("prepares one fitter per set of moved coordinates and shares it across phases with that set", async () => {
  const body = await humanFixtureBody("m-average");
  const right = { ...contact(0.8, 0.9), limb: ["rightUpperLeg", "rightLowerLeg", "rightFoot", "rightToes"] } as IContact;
  const phase = preparePhases(body, { by: "hips" } as never, [contact(0, 0.4), contact(0.5, 0.7), right], []);
  assert.equal(phase(0.5)!.fit, phase(0)!.fit);
  assert.notEqual(phase(0.8)!.fit, phase(0)!.fit);
});
