import { AutoMovieGeometryTransform as T } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IDriveModel } from "../human-drive/IDriveModel";
import { prepareDriveTrack } from "../human-drive/prepareDriveTrack";
import { bindFastenerDrive } from "./bindFastenerDrive";

const row: Reader.IAction = {
  performer: "a", action: "zip", program: "dress", occurrence: { root: "zip", path: [], iterations: [] },
  role: null, overlay: null, entry: 0, interval: { start: 0, end: 3 }, entryBase: null, exitBase: null,
  defaults: [], variations: [], requested: undefined, decisive: null, events: [],
  instants: ["start", "pinch", "release", "end"].map((name, filmSecond) => ({ name, filmSecond })),
};
const origin = { x: 0, y: 0, z: 0 };
const down = { ...origin, x: 1, w: 0 };
const up = { ...origin, w: 1 };
const model: Pick<IDriveModel, "joints" | "affordances" | "solids"> = {
  joints: [{ id: "pull", parent: null, kind: "slider", rest: T.identity(), parts: ["handle"],
    axes: [{ channel: "travel", unit: "m", direction: { ...origin, x: 1 }, range: [0, 0.026] }] }],
  affordances: [
    { id: "top", kind: "surface", frame: T.of({ ...origin, y: 0.004 }, up), extent: null, rides: "pull" },
    { id: "base", kind: "surface", frame: T.of({ ...origin, y: -0.004 }, down), extent: null, rides: "pull" },
  ],
  solids: { handle: [{ id: "tab", kind: "box", material: "steel", transform: { position: origin, rotation: up },
    halfExtents: { x: 0.003, y: 0.004, z: 0.003 } }] },
};
const thumb = { type: "site", entity: "fixture", site: "top" } as const;
const props = {
  side: "left", start: "start", time: "pinch", holdEnd: "release", end: "end",
  fastener: { type: "zip", articulation: "pull", pull: [thumb, { ...thumb, site: "base" }] },
} as const;

test("opposite zipper faces move together only during the pinch", () => {
  for (const direction of ["open", "close"] as const) {
    const result = bindFastenerDrive(model, row, { ...props, direction }, []);
    assert.ok(result.success);
    const entry = direction === "open" ? 0 : 0.026;
    const axis = model.joints[0]!.axes[0]!;
    const track = prepareDriveTrack([result.value.input], axis, entry);
    assert.ok(track.success);
    assert.equal(track.value.at(0.5), entry);
    assert.equal(track.value.at(1.5), 0.013);
    assert.equal(track.value.at(2.5), 0.026 - entry);
    assert.ok(!prepareDriveTrack([result.value.input], axis, 0.026 - entry).success);
  }
});

test("the pull cannot be pinched through empty space or on two parallel faces", () => {
  assert.ok(!bindFastenerDrive({ ...model, solids: {} }, row, props, []).success);
  const [a, b] = model.affordances;
  for (const frame of [T.of({ ...origin, y: -0.004 }, up), T.of({ ...origin, x: 0.01, y: -0.004 }, down)])
    assert.ok(!bindFastenerDrive({ ...model, affordances: [a!, { ...b!, frame }] }, row, props, []).success);
});

test("a spherical slider crosses a stationary aperture only with radial and axial clearance", () => {
  const fastener = { type: "button", button: thumb, opening: { ...thumb, site: "hole" } } as const;
  const sphere = { id: "stud", kind: "sphere", material: "steel", transform: { position: origin, rotation: up },
    radius: 0.004 } as const;
  function passage(x: number, y: number, radius: number) {
    return bindFastenerDrive({
      ...model, solids: { handle: [sphere] },
      affordances: [model.affordances[0]!, {
        id: "hole", kind: "circular-aperture", extent: null, radius,
        frame: T.of({ x, y, z: 0 }, { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 }),
      }],
    }, row, { ...props, fastener, direction: "close" }, []);
  }
  const closed = passage(0.013, 0, 0.006);
  assert.ok(closed.success);
  const track = prepareDriveTrack([closed.value.input], model.joints[0]!.axes[0]!, 0);
  assert.ok(track.success && track.value.at(2) === 0.026);
  assert.ok(!passage(0.013, 0, 0.003).success);
  assert.ok(!passage(0.013, 0.003, 0.006).success);
  assert.ok(!passage(0.024, 0, 0.006).success);
});
