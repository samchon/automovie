import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";
import type { IHumanAnchorBinding } from "./IHumanAnchorBinding";
import { prepareHumanDatumTransport } from "./prepareHumanDatumTransport";

test("anchored offsets are invariant, wall transport is lazy and frame checks survive reuse", (): void => {
  const pivot: IAutoMovieHumanSegmentJoint = {
    name: "hinge", parent: "plane", offset: [3, 1, 2],
    rotation: HUMAN_SEGMENT_FRAME_IDENTITY,
  };
  const moved: IAutoMovieHumanSegmentJoint = { ...pivot, offset: [-2, 5, 6] };
  let preparations: number = 0;
  const binding: IHumanAnchorBinding = {
    reference: {
      chain: [pivot],
      points: {
        a: { frame: "plane", local: [3, 1, 4] },
        b: { frame: "plane", local: [3, 2, 2] },
        c: { frame: "plane", local: [0, 0, 1] },
        wrong: { frame: "other", local: [0, 0, 1] },
      },
    },
    anchors: { a: "hinge", b: "hinge", wrong: "hinge" },
    wall: {
      frame: "plane",
      prepare: () => {
        ++preparations;
        return ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [x, y, 2 * z];
      },
    },
  };
  function local(name: string): AutoMovieVector3Tuple {
    return binding.reference.points[name]!.local;
  }
  const read = prepareHumanDatumTransport(binding, [moved], local);
  // At the moved joint, the two material offsets remain +2Z and +1Y.
  const a: AutoMovieVector3Tuple = read("a");
  const b: AutoMovieVector3Tuple = read("b");
  assert.ok(Math.hypot(a[0] + 2, a[1] - 5, a[2] - 8) < Number.EPSILON);
  assert.ok(Math.hypot(b[0] + 2, b[1] - 6, b[2] - 6) < Number.EPSILON);
  assert.throws(() => read("wrong"), /frame/u);
  assert.equal(preparations, 0);
  assert.ok(Math.abs(read("c")[2] - 2) < Number.EPSILON);
  assert.ok(Math.abs(read("c")[2] - 2) < Number.EPSILON);
  assert.equal(preparations, 1);
  const rest = prepareHumanDatumTransport(binding, [pivot], local);
  assert.equal(rest("a"), local("a"));
  assert.throws(() => prepareHumanDatumTransport(binding, [], local)("a"), /no joint/u);
});
