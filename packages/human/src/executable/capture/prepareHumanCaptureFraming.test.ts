import type { IAutoMovieRigPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindHumanTube } from "../../internal/test/skin-rig/bindHumanTube";
import { createHumanCaptureTubeFigure } from "../../internal/test/skin-rig/createHumanCaptureTubeFigure";
import type { IHumanCaptureFigure } from "./IHumanCaptureFigure";
import { prepareHumanCaptureFraming } from "./prepareHumanCaptureFraming";
import { prepareHumanCapturePoses } from "./prepareHumanCapturePoses";

test("framing reads each pose once for all whole-body corners and refreshes an edited close-up", (): void => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(bindHumanTube(false).skin);
  try {
    const pose = prepareHumanCapturePoses(figure.prepared, figure.touch);
    const seated: IAutoMovieRigPose = pose("seated").pose;
    const neutral: IAutoMovieRigPose = pose("neutral").pose;
    let current: IAutoMovieRigPose = seated;
    let reads: number = 0;
    const counted: IAutoMovieRigPose = {
      root: null,
      get values(): IAutoMovieRigPose["values"] {
        ++reads;
        return current.values;
      },
    };
    const region = { name: "knee", joints: ["rightLowerLeg"], from: ["front"] };
    const single = prepareHumanCaptureFraming(figure, [counted]);
    const one: number = reads;
    assert.ok(one > 0);
    const knee = single.read(region, counted);
    assert.equal(reads, 2 * one);
    const repeated = prepareHumanCaptureFraming(figure, [counted, counted]);
    assert.equal(reads, 4 * one);
    assert.equal(single.radius, repeated.radius);
    assert.deepEqual(single.read("body", counted), repeated.read("body", seated));
    assert.equal(reads, 4 * one);
    current = neutral;
    const now = single.read(region, counted);
    assert.notDeepEqual(now.centre, knee.centre);
    assert.deepEqual(now, single.read(region, neutral));
  } finally {
    figure.dispose();
  }
});

for (const count of [16, 32])
  test(`Reuse a single action pose for capture bounds and per view framing on ${count} views`, (): void => {
    const figure = createHumanCaptureTubeFigure(bindHumanTube(false).skin);
    try {
      const prepared = figure.prepared;
      const skin = prepared.model.rig!;
      const joint = skin.rig.joints![0]!;
      let reads: number = 0;
      const joints = [{ ...joint, get frame() {
        ++reads;
        return joint.frame;
      } }, ...skin.rig.joints!.slice(1)];
      const subject = {
        ...figure,
        prepared: { ...prepared, model: { ...prepared.model, rig: { ...skin, rig: { ...skin.rig, joints } } } },
      };
      const pose = prepareHumanCapturePoses(prepared, figure.touch);
      const seated = pose("seated").pose;
      const neutral = pose("neutral").pose;
      const supplied = { root: seated.root, values: seated.values };
      const framing = prepareHumanCaptureFraming(subject, [supplied]);
      const initial = reads;
      // The reference uses the same overview but requests no stored figure extents.
      const reference = prepareHumanCaptureFraming(figure, [seated], new Set());
      const object = figure.instance.model.object;
      for (let i: number = 0; i < count; ++i) {
        object.position.x = (i % 5) / 16;
        const region = i % 3 === 1 ? "body" : "figure";
        assert.deepEqual(framing.read(region, supplied), reference.read(region, seated));
      }
      const repeated = reads - initial;
      supplied.values = neutral.values;
      assert.deepEqual(framing.read("figure", supplied), reference.read("figure", neutral));
      assert.ok(reads > initial + repeated);
      supplied.values = seated.values;
      assert.deepEqual(framing.read("figure", supplied), reference.read("figure", seated));
      assert.deepEqual(framing.read("mouth", supplied), reference.read("mouth", seated));
      const values = seated.values.map(({ value, coordinate }) => ({ coordinate: { ...coordinate }, value }));
      const position = { x: 0, y: 0, z: 0 };
      supplied.root = { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
      supplied.values = values;
      const first = values[0]!;
      const before = first.value;
      for (const offset of [0, 0.0125, 0]) {
        position.x = offset;
        assert.deepEqual(framing.read("figure", supplied), reference.read("figure", supplied));
        first.value = offset ? 0 : before;
        assert.deepEqual(framing.read("figure", supplied), reference.read("figure", supplied));
      }
      assert.throws(() => framing.read({ name: "unknown", joints: ["noSuchJoint"], from: ["front"] }, supplied),
        /missing joint/u);
      assert.equal(repeated, 0);
    } finally {
      figure.dispose();
    }
  });

for (const count of [16, 32])
  test(`Reuse a single action pose for capture bounds and per view framing without envelopes for ${count} tongue views`, (): void => {
    const figure = createHumanCaptureTubeFigure(bindHumanTube(false).skin);
    try {
      let meshes: number = 0;
      const subject = {
        ...figure,
        prepared: { ...figure.prepared, get bodyMesh() {
          ++meshes;
          return figure.prepared.bodyMesh;
        } },
      };
      const framing = prepareHumanCaptureFraming(subject, []);
      const action = prepareHumanCapturePoses(figure.prepared, figure.touch)("neutral");
      const blade = figure.instance.model.bones?.get("tongueBlade");
      for (let i: number = 0; i < count; ++i) {
        if (!blade) assert.throws(() => framing.read("tongue", action.pose), /tongueBlade/u);
        else {
          blade.position.y = i / 128;
          const view = framing.read("tongue", action.pose);
          assert.deepEqual(view.centre, blade.getWorldPosition(view.centre.clone()));
        }
      }
      assert.equal(meshes, 0);
    } finally {
      figure.dispose();
    }
  });
