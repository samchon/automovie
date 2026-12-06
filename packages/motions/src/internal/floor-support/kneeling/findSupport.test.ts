import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { findSupport } from "./findSupport";

describe("findSupport", () => {
  const window: IAutoMovieMotionHumanPreparedContact = {
    part: "leftLowerLeg",
    kind: "bear",
    start: 0.4,
    end: 1,
    support: { kind: "ground" },
    region: "kneeLeft",
  };
  const entered: IAutoMovieMotionHumanEntryState.ISupport = {
    part: "leftLowerLeg",
    kind: "bear",
    region: "kneeLeft",
    support: { kind: "ground", height: 0 },
  };
  const material = (x: number): IAutoMovieMotionHumanContactWindow.IMaterial => ({
    bone: "leftLowerLeg",
    point: { x, y: 0, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
    clearance: 0,
  });

  test("finds the entered support of the same part, kind, region and floor height", () => {
    const other: IAutoMovieMotionHumanEntryState.ISupport = {
      part: "rightFoot",
      kind: "plant",
      support: { kind: "ground" },
    };
    // An absent height is the floor at 0.
    assert.equal(findSupport(window, [other, entered]), entered);
  });

  test("refuses each differing field", () => {
    const changes: IAutoMovieMotionHumanEntryState.ISupport[] = [
      { ...entered, part: "rightLowerLeg" },
      { ...entered, kind: "plant" },
      { ...entered, region: "kneeRight" },
      { part: "leftLowerLeg", kind: "bear", support: { kind: "ground" } },
      { ...entered, support: { kind: "ground", height: 0.3 } },
      { ...entered, support: { kind: "prop", subject: "bench" } },
    ];
    for (const changed of changes)
      assert.equal(findSupport(window, [changed]), undefined);
  });

  test("matches a material bearing within the film's site tolerance", () => {
    const dry: IAutoMovieMotionHumanPreparedContact = { ...window, material: material(0) };
    const near: IAutoMovieMotionHumanEntryState.ISupport = { ...entered, material: material(0.004) };
    const far: IAutoMovieMotionHumanEntryState.ISupport = { ...entered, material: material(0.006) };
    assert.equal(findSupport(dry, [far, near]), near);
    assert.equal(findSupport(dry, [far]), undefined);
    assert.equal(findSupport(dry, [entered]), undefined);
    // A window without material evidence accepts any material of its own.
    assert.equal(findSupport(window, [far]), far);
  });

  test("names no entered support for a window off the ground", () => {
    const prop: IAutoMovieMotionHumanPreparedContact = {
      ...window,
      support: { kind: "prop", subject: "bench" },
    };
    assert.equal(
      findSupport(prop, [{ ...entered, support: { kind: "prop", subject: "bench" } }]),
      undefined,
    );
  });
});
