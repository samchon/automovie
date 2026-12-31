import type { IAutoMovieResolvedFrame, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { refuseStaged } from "../test/refuseStaged";
import { relateBodies } from "../test/relateBodies";
import { standBodies } from "../test/standBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";

/** A shin that turns in as the knee bends. The follower has its own stored coordinate. */
function shin(): IAutoMovieRig {
  return drawChain("shin", [{ length: 0.45, motion: {
    type: "axes", axes: [
      { id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, rest: 0, range: { least: 0, most: 50 } },
      { id: "twistFollows", motion: "turn", direction: { x: 0, y: 1, z: 0 }, rest: 0, range: { least: -12.04, most: 0 } },
    ],
  } }], {
    couplings: [{
      type: "table", id: "inward", leader: { of: "joint-1", axis: "flexion" },
      follower: { of: "joint-1", axis: "twistFollows" },
      rows: [{ leader: 0, follower: 0 }, { leader: 40, follower: -10.54 }, { leader: 50, follower: -12.04 }],
    }],
  });
}

const seam = 1.2000000000000002;
const fixed = (body: number): IAutoMovieResolvedFrame => ({
  type: "fixed", body, link: body < 0 ? -1 : 0, site: -1, transform: TRIAL_ORIGIN,
});

/** Two consecutive contacts, with neither an impact nor a new holder. */
function write(jump: number, changed: boolean) {
  const a = fixed(-1);
  const b = fixed(0);
  const related = relateBodies({
    end: 2.2,
    bodies: [{ rig: shin() }],
    relations: [{ id: "sits", a, b, to: seam }, { id: "rises", a, b, from: seam }],
    changes: changed ? [{ id: "replacement", second: seam, bodies: [0] }] : [],
  });
  const pieces = standBodies(related).map((piece) => ({
    ...piece, still: Float64Array.of(40, -10.54 - (piece.interval.start === seam ? jump : 0)),
  }));
  assert.equal(pieces.length, 2);
  return AutoMovieKinematicsMotionWriting.write({ ...related, pieces, loose: [], events: [] });
}

test.each([0.0005835817638146779, 0.011380498743934098])(
  "a new contact cannot excuse a follower jumping by %f degrees", (jump) => {
    const answer = write(jump, false);
    const findings = refuseStaged(answer);
    assert.equal(findings.length, 1);
    const [fault] = findings;
    assert.equal(fault!.kind, "conflict");
    assert.deepEqual(fault!.segments, ["bodies", 0]);
    assert.deepEqual(fault!.value, [seam, -10.54, -10.54 - jump]);
    assert.match(fault!.reason, /joint-1\.twistFollows/);
    const edges = answer.value.events.filter(({ second }) => second === seam);
    assert.deepEqual(edges.map(({ kind }) => kind).sort(), ["begin", "end"]);
    const replacement = acceptStaged(write(jump, true));
    assert.ok(replacement.events.some(({ second, kind }) => second === seam && kind === "change"));
    const smooth = acceptStaged(write(0, false));
    assert.equal(smooth.bodies[0]!.still[1], -10.54);
  },
);
