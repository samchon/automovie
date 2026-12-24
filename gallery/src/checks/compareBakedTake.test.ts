import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { BakedTake } from "../baked/BakedTake";
import type { SceneTrack } from "../scenes/SceneTrack";
import type { ITake } from "../takes/structures/ITake";
import { compareBakedTake } from "./compareBakedTake";

/** Two frames of a person with a face, a flag of one triangle and a pole. */
function computed(): ITake {
  const placed: number[] = [100, 900, 0, 0, 0, 0, 32767];
  return {
    duration: 0.5,
    track: {
      fps: 2,
      frames: 2,
      duration: 0.5,
      orders: [["hips", "leftHand"], ["frame"]],
      values: new Int16Array([
        ...placed, ...placed, ...placed,
        ...placed, ...placed, ...placed,
      ]),
    },
    reflection: [1, -0],
    figures: [{
      subject: "ada",
      body: "f1",
      reflected: true,
      bones: [
        { bone: "hips", parent: null, position: { x: 0, y: 0.9, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      ],
      measure: undefined,
    }],
    faces: [{ subject: "ada", frames: [{}, { jawOpen: 250 }] }],
    props: ["pole"],
    textiles: [{
      subject: "flag",
      replaces: [{ subject: "flag", part: "panel" }],
      topology: { indices: [0, 1, 2], uvs: null, physicalVertices: [0, 1, 2] },
      status: "complete",
      frames: [
        { mesh: { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null } },
        { mesh: { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0.1], normals: null } },
      ],
    }],
    timeline: { duration: 0.5, tracks: [] },
  } as unknown as ITake;
}

/** The report on a stored take that lost or changed one value. */
function report(change: (stored: ITake) => void): string | null {
  const stored: ITake = BakedTake.decode(BakedTake.encode(computed()));
  change(stored);
  return compareBakedTake(computed(), stored);
}

/**
 * 1. A take read back from its bytes equals the computed one, though JSON drops
 *    its undefined field and the sign of its zero.
 * 2. A changed coordinate of a person is named by its subject, part and frame.
 * 3. A changed face weight, a changed vertex of a flag and a lost surface are
 *    named by their place, and so is a value the computed take never had.
 */
describe("compareBakedTake", () => {
  test("finds a take equal to itself read back from its bytes", () => {
    assert.equal(report(() => undefined), null);
  });

  test("names the subject, part and frame of a changed placement", () => {
    const second: number = 3 * 7;
    assert.match(
      report(({ track }) => {
        (track.values as SceneTrack.Values)[second + 7 + 1]! += 2;
      }) ?? "",
      /: ada leftHand position\.y at frame 1 is 902, computed 900$/,
    );
    assert.match(
      report(({ track }) => {
        (track.values as SceneTrack.Values)[2 * 7 + 6]! -= 1;
      }) ?? "",
      /: pole frame rotation\.w at frame 0 is 32766, computed 32767$/,
    );
  });

  test("names a changed face weight, cloth vertex, lost surface and added field", () => {
    assert.match(
      report((stored) => Object.assign(stored.faces![0]!.frames[1]!, { jawOpen: 252 })) ?? "",
      /: faces\[ada\]\.frames\[1\]\.jawOpen is 252, computed 250$/,
    );
    assert.match(
      report((stored) => {
        (stored.textiles![0]!.frames[1]!.mesh.positions as number[])[8] = 0.2;
      }) ?? "",
      /: textiles\[flag\]\.frames\[1\]\.mesh\.positions\[8\] is 0\.2, computed 0\.1$/,
    );
    assert.match(
      report((stored) => {
        delete stored.textiles;
      }) ?? "",
      /: textiles is absent, computed a list of 1$/,
    );
    assert.match(
      report((stored) => Object.assign(stored, { water: [] })) ?? "",
      /: water is a list of 0, computed absent$/,
    );
  });
});
