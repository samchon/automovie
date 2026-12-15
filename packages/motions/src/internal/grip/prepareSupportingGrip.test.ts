import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";
import { qclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCoreQuaternion } from "@automovie/core";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { testAffordance } from "../test/motions/testAffordance";
import { prepareSupportingGrip } from "./prepareSupportingGrip";

/**
 * The support grip's material frame comes from the actual carrying hand.
 */
test("places a supporting grip on the lead hand's fitted rigid prop", async () => {
  const actor = await humanFixtureBody("m-average");
  const rotation = AutoMovieCoreQuaternion.identity();
  const site: IAutoMovieAffordance = testAffordance(
    "supportGrip",
    "handle",
    { x: 0.2, y: 0, z: 0 },
  );
  const bar: IAutoMovieMotionHumanProp = {
    subject: "bar",
    frame: { position: { x: -0.4, y: 1, z: 0.3 }, rotation },
    points: {},
    affordances: [site],
  };
  const entry = motionActionContext(actor, {}, {
    props: [bar],
    holds: { right: "bar" },
  });
  const phases: IAutoMovieMotionHumanPhases<"start" | "end" | "travel"> = requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(entry, {
    phases: [{ name: "travel", length: 1, fixed: true }],
  }));
  const translated: IAutoMovieMotionHumanPreparedPart = requireMotionValue(AutoMovieMotionHumanPose.root(entry, {
    phases,
    keys: [
      { time: "start", root: { position: { x: 0, y: 0, z: 0 }, rotation } },
      { time: "end", root: { position: { x: 1, y: 0, z: 0 }, rotation } },
    ],
  }));
  const moving = AutoMovieMotionHumanAuthoring.over(entry, [translated]);
  const reader: IAutoMovieMotionHumanPropReader = moving.prop("bar");
  const support = requireMotionValue(prepareSupportingGrip(moving, "left", reader, site));
  assert.ok(support);
  const fitted: NonNullable<ReturnType<typeof support.fit>["value"]> = requireMotionValue(support.fit(0.5));
  assert.ok(Math.abs(fitted.frame.position.x - 0.1) < 1e-10);
  assert.ok(Math.abs(fitted.site.position.x - 0.3) < 1e-10);
  assert.equal(fitted.reader.frame(0.5), fitted.frame);
  assert.equal(reader.frame(0.5).position.x, -0.4);
  assert.equal(requireMotionValue(prepareSupportingGrip(moving, "right", reader, site)), undefined);
});

/**
 * The live frame binds its bone demand on the first fit; every later time
 * reads through it without binding another.
 */
test("fits a supporting grip at any time order without binding another bone demand", async () => {
  const original: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  let demands: number = 0;
  const actor: IAutoMovieMotionHumanBody = {
    ...original,
    poseResolution: {
      ...original.poseResolution,
      prepareBones(requested: readonly AutoMovieHumanoidBone[]) {
        ++demands;
        return original.poseResolution.prepareBones(requested);
      },
    },
  };
  const rotation = AutoMovieCoreQuaternion.identity();
  const site: IAutoMovieAffordance = testAffordance("supportGrip", "handle", { x: 0.2, y: 0, z: 0 });
  const bar: IAutoMovieMotionHumanProp = {
    subject: "bar",
    frame: { position: { x: -0.4, y: 1, z: 0.3 }, rotation },
    points: {},
    affordances: [site],
  };
  const entry = motionActionContext(actor, {}, { props: [bar], holds: { right: "bar" } });
  const phases: IAutoMovieMotionHumanPhases<"start" | "end" | "travel"> = requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(entry, {
    phases: [{ name: "travel", length: 1, fixed: true }],
  }));
  const translated: IAutoMovieMotionHumanPreparedPart = requireMotionValue(AutoMovieMotionHumanPose.root(entry, {
    phases,
    keys: [
      { time: "start", root: { position: { x: 0, y: 0, z: 0 }, rotation } },
      { time: "end", root: { position: { x: 1, y: 0, z: 0 }, rotation } },
    ],
  }));
  const moving = AutoMovieMotionHumanAuthoring.over(entry, [translated]);
  const support = requireMotionValue(prepareSupportingGrip(moving, "left", moving.prop("bar"), site));
  assert.ok(support);
  const first = requireMotionValue(support.fit(0.5));
  const bound: number = demands;
  const times: readonly number[] = [0, 1, 0.25, 0.5, 0.75, 0, 1];
  const fits = times.map((time: number) => requireMotionValue(support.fit(time)));
  // Sampling forward, backward and repeated binds no further demand.
  assert.equal(demands, bound);
  // Each fit hands out its own frame reader; the frame and site it places repeat.
  const same = (a: typeof first, b: typeof first): boolean =>
    vclose(a.frame.position, b.frame.position, 1e-12) &&
    qclose(a.frame.rotation, b.frame.rotation, 1e-12) &&
    vclose(a.site.position, b.site.position, 1e-12);
  assert.ok(same(fits[3]!, first));
  assert.ok(same(fits[5]!, fits[0]!));
  assert.ok(same(fits[6]!, fits[1]!));
  for (const fit of fits) assert.equal(fit.reader.frame(0), fit.frame);
  // The bar starts where it is held and rides half the root's metre at the
  // symmetric midpoint; the site stays 0.2 ahead of it.
  assert.ok(Math.abs(fits[0]!.frame.position.x + 0.4) < 1e-10);
  assert.ok(Math.abs(fits[3]!.frame.position.x - 0.1) < 1e-10);
  for (const fit of fits)
    assert.ok(Math.abs(fit.site.position.x - fit.frame.position.x - 0.2) < 1e-10);
});
