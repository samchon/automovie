import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";
import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPropReferenceReader } from "../../reference-frames/prepareHumanPropReferenceReader";
import { prepareHumanPropSite } from "../../object-articulation/prepareHumanPropSite";
import { prepareHumanPropSites } from "../../object-articulation/prepareHumanPropSites";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { testAffordance } from "../../test/motions/testAffordance";
import { PITCH } from "./PITCH";
import { readKeyboardKeyFrame } from "./readKeyboardKeyFrame";
import { WIDTH } from "./WIDTH";

const HALF_TURN = { x: 0, y: 1, z: 0, w: 0 } as const;
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
const HOME = { x: 0.02, y: 0.03, z: -0.04 } as const;

function keyboard(width: number = WIDTH): IAutoMovieMotionHumanProp {
  return {
    subject: "keyboard",
    fixed: true,
    frame: {
      position: { x: 0.1, y: 0.8, z: 0.5 },
      rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        90,
      ),
    },
    points: {},
    affordances: [
      testAffordance("homeRow", "surface", HOME, IDENTITY),
      testAffordance("keys", "surface", HOME, IDENTITY, { width }),
    ],
  };
}

function expectedKey(prop: IAutoMovieMotionHumanProp, local: IAutoMovieVector3): IAutoMovieRigidTransform {
  const home: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareCompose(
    prop.frame,
  )({
    position: HOME,
    rotation: IDENTITY,
  });
  const rotation = AutoMovieCoreQuaternion.normalize(
    AutoMovieCoreQuaternion.multiply(home.rotation, HALF_TURN),
  );
  return {
    position: AutoMovieCoreVector3.add(
      home.position,
      AutoMovieCoreQuaternion.rotateVector(rotation, local),
    ),
    rotation,
  };
}

let body: IAutoMovieMotionHumanBody;
let context: IAutoMovieMotionHumanActionContext;
beforeAll(async () => {
  body = await humanFixtureBody("m-average");
  context = motionActionContext(body, {});
});

describe("readKeyboardKeyFrame", () => {
  test("places a character key from the home row and key field on a turned prop", () => {
    const prop = keyboard();
    const frame = (): IAutoMovieRigidTransform => prop.frame;
    const h = requireMotionValue(
      readKeyboardKeyFrame(prop, frame(), "h", 0)!,
    );
    const expected = expectedKey(prop, { x: -0.5 * PITCH, y: 0, z: 0 });
    assert.ok(
      AutoMovieCoreVector3.distance(h.position, expected.position) < 1e-12,
      `${JSON.stringify(h.position)} vs ${JSON.stringify(expected.position)}`,
    );
    assert.ok(
      Math.abs(AutoMovieCoreQuaternion.dot(h.rotation, expected.rotation)) > 1 - 1e-12,
    );
    assert.deepEqual(
      requireMotionValue(readKeyboardKeyFrame(prop, frame(), "H", 0)!),
      h,
      "a capital reads its lower-case key",
    );
    const space = requireMotionValue(
      readKeyboardKeyFrame(prop, frame(), " ", 0)!,
    );
    const expectedSpace = expectedKey(prop, {
      x: -1.5 * PITCH,
      y: 0,
      z: -2 * PITCH,
    });
    assert.ok(
      AutoMovieCoreVector3.distance(space.position, expectedSpace.position) < 1e-12,
    );
  });

  test("returns undefined off the layout and refuses a key field narrower than the rows", () => {
    const prop = keyboard();
    const frame = (): IAutoMovieRigidTransform => prop.frame;
    assert.equal(readKeyboardKeyFrame(prop, frame(), "?", 0), undefined);
    assert.equal(
      readKeyboardKeyFrame({ ...prop, affordances: prop.affordances!.slice(0, 1) }, frame(), "h", 0),
      undefined,
    );
    const narrow = keyboard(WIDTH / 2);
    const refused = readMotionFinding(
      readKeyboardKeyFrame(narrow, narrow.frame, "h", 0)!,
    );
    assert.equal(refused.kind, "affordance");
    assert.equal(refused.axis, "target.site");
    assert.equal(refused.value, "h");
  });

  test("serves both performance prop sites and the rigid prop reference reader", () => {
    const prop = keyboard();
    const frame = (): IAutoMovieRigidTransform => prop.frame;
    const expected = requireMotionValue(
      readKeyboardKeyFrame(prop, frame(), "h", 0)!,
    );
    const state = { prop } as unknown as Parameters<typeof prepareHumanPropSite>[0];
    const site = prepareHumanPropSite(state, frame, "h")(0);
    const performance = requireMotionValue(site);
    assert.ok(
      AutoMovieCoreVector3.distance(performance.position, expected.position) < 1e-12,
    );
    const several = requireMotionValue(
      prepareHumanPropSites(state, frame, ["h", "i"])(0),
    );
    assert.equal(several.length, 2);
    assert.ok(
      AutoMovieCoreVector3.distance(several[0]!.position, expected.position) < 1e-12,
    );
    const reader: IAutoMovieMotionHumanPropReader = { prop, frame };
    const rigid = prepareHumanPropReferenceReader(context, prop.subject, reader);
    const viaReference = requireMotionValue(rigid.prepareSite("h")(0));
    assert.ok(
      AutoMovieCoreVector3.distance(viaReference.position, expected.position) < 1e-12,
    );
    const narrow = keyboard(WIDTH / 2);
    const narrowReader = prepareHumanPropReferenceReader(context, narrow.subject, {
      prop: narrow,
      frame,
    });
    assert.equal(readMotionFinding(narrowReader.prepareSite("h")(0)).axis, "target.site");
  });
});
