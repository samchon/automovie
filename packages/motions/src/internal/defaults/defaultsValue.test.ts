import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { defaultsValue } from "./defaultsValue";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

test("defaultsValue uses an unscaled entry as stated and marks it not overridden", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  const read = defaultsValue(motionActionContext(body, {}), { key: "drive.swing" });
  assert.equal(read.value, 0.8);
  assert.equal(read.use.overridden, false);
  assert.equal(read.use.source.type, "provisional");
});

test("defaultsValue scales a body entry by the performer's stature over the 1.75 m reference", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const stature: number = context.body.measure.stature;
  const read = defaultsValue(context, { key: "step.length" });
  // Grieve and Gear 1966: a step is 0.41 of stature.
  const value = read.value;
  assert.ok(typeof value === "number" && Math.abs(value - 0.41 * stature) < 1e-12);
  const source = read.use.source;
  assert.ok(source.type === "derived" && source.formula.endsWith(`, scaled by stature ${stature} m over 1.75 m`));
});

test("defaultsValue hands out fresh data, so a caller's edit leaves later reads untouched", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const point = defaultsValue(context, { key: "contact.point" });
  const recourse = defaultsValue(context, { key: "reach.recourse" });
  const pointBefore = structuredClone(point);
  const recourseBefore = structuredClone(recourse);
  Object.assign(point.use.source, { formula: "edited" });
  Object.assign(recourse.value, ["step"]);
  Object.assign(recourse.use.value, ["step"]);
  assert.deepEqual(defaultsValue(context, { key: "contact.point" }), pointBefore);
  assert.deepEqual(defaultsValue(context, { key: "reach.recourse" }), recourseBefore);
});

test("defaultsValue takes the latest override beneath and ignores uses that override nothing", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  const cited = (citation: string) => ({ type: "cited" as const, citation });
  const use = (value: number, overridden: boolean, citation: string) => ({ key: "drive.swing" as const, value, unit: "s" as const, source: cited(citation), overridden });
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}),
    beneath: [
      prepareHumanPart({ defaults: [use(1.2, true, "first")] }),
      prepareHumanPart({ defaults: [use(1.5, true, "second"), use(9, false, "plain")] }),
    ],
  };
  const read = defaultsValue(context, { key: "drive.swing" });
  assert.equal(read.value, 1.5);
  assert.equal(read.use.overridden, true);
  assert.deepEqual(read.use.source, cited("second"));
});
