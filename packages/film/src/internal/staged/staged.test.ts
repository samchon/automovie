import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieStagedBody, IAutoMovieStagedEvent, IAutoMovieStagedMotion,
  IAutoMovieStagedPlacement, IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionNaming, AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { actSpan } from "./actSpan";
import { pointVelocity } from "./pointVelocity";
import { resolveFeature } from "./resolveFeature";
import { stagedFeature } from "./stagedFeature";
import { stagedPieces } from "./stagedPieces";

const UNTURNED: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** The fields of a motion that no reader here looks at. */
const EMPTY: Omit<IAutoMovieStagedMotion, "bodies"> = {
  type: "staged-motion", staging: "test", digest: "", interval: { start: 0, end: 10 }, curves: [], orders: [], relations: [], events: [], instants: [],
};

/** A column that turns about the up axis with a hook on a jib. */
const CRANE: IAutoMovieRig = {
  type: "rig", id: "crane", location: { file: "rigs.ts", line: 1, column: 1 }, materials: [],
  links: [{ id: "base", mass: null, solids: [] }, { id: "column", mass: null, solids: [] }],
  joints: [{
    id: "column", parent: "base", child: "column", frame: UNTURNED,
    motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] },
  }],
  sites: [{ id: "hook", on: { type: "link", id: "column", frame: { ...UNTURNED, position: { x: 3, y: 0, z: 0 } } }, surface: { type: "point" } }],
};

function body(id: string, exists: IAutoMovieStagedBody["exists"], placements: readonly IAutoMovieStagedPlacement[]): IAutoMovieStagedBody {
  const rig: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> = AutoMovieKinematicsRigAdmission.admit({ rig: CRANE });
  assert.ok(rig.success);
  return { id, rig: rig.value, exists, placements, coordinates: Int32Array.of(-1), still: Float64Array.of(0), loose: [] };
}

function free(start: number, end: number): IAutoMovieStagedPlacement {
  return { type: "free", interval: { start, end }, place: 0, attitude: 1 };
}

function held(start: number, end: number, by: number): IAutoMovieStagedPlacement {
  return { type: "held", interval: { start, end }, relation: 0, body: by, link: 0, place: 0, attitude: 1 };
}

function event(kind: IAutoMovieStagedEvent["kind"], second: number, path: readonly string[], passes: readonly number[] = [], bodies: readonly number[] = []): IAutoMovieStagedEvent {
  return {
    kind, second, statement: { path, passes }, bodies: Int32Array.from(bodies), relation: -1,
    normal: null, point: null, impulse: null, speed: null,
  };
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) < 1e-12, `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

test("a site with an offset stands on the circle of its distance", (): void => {
  const motion: Pick<IAutoMovieStagedMotion, "bodies"> = { bodies: [body("crane", [{ start: 0, end: 2 }], [free(0, 2)])] };
  const names: ReturnType<typeof AutoMovieKinematicsMotionNaming.index> =
    AutoMovieKinematicsMotionNaming.index({ motion: { ...EMPTY, ...motion } });
  assert.ok(names.success);
  const hook = resolveFeature(motion, names.value, { type: "site", performer: "crane", path: ["hook"] }, { x: 0.5, y: 0, z: 0 });
  assert.ok(hook.success);
  for (const degrees of [0, 30, 90, 200]) {
    const half: number = degrees * Math.PI / 360;
    const place = stagedFeature({ bodies: [{
      type: "present", velocities: null, values: Float64Array.of(degrees), rates: null, loose: [], cells: [],
      frames: Float64Array.of(1, 2, 0, 0, 0, 0, 1, 1, 2, 0, 0, Math.sin(half), 0, Math.cos(half)),
    }] }, hook.value);
    assert.ok(place);
    near(place.position, { x: 1 + 3.5 * Math.cos(2 * half), y: 2, z: -3.5 * Math.sin(2 * half) });
  }
  assert.equal(stagedFeature({ bodies: [{ type: "absent" }] }, hook.value), null);
  const link = resolveFeature(motion, names.value, { type: "joint", performer: "crane", path: ["column"] });
  assert.ok(link.success);
  assert.equal(link.value.link, 1);
  for (const [performer, path] of [["cart", "hook"], ["crane", "wheel"]] as const) {
    const missing = resolveFeature(motion, names.value, { type: "site", performer, path: [path] });
    assert.ok(!missing.success);
    assert.ok(missing.errors[0]!.reason.includes(performer === "cart" ? "crane" : "hook"));
  }
});

test("a point of a turning link has the velocity of its circle", (): void => {
  const sample = { frames: Float64Array.of(0, 1, 0, 0, 0, 0, 1), velocities: Float64Array.of(1, 0, 0, 0, 90, 0) };
  near(pointVelocity(sample, 0, { x: 0.5, y: 1, z: 0 })!, { x: 1, y: 0, z: -Math.PI / 4 });
  // The axis itself moves with the origin alone.
  near(pointVelocity(sample, 0, { x: 0, y: 7, z: 0 })!, { x: 1, y: 0, z: 0 });
  assert.equal(pointVelocity({ ...sample, velocities: null }, 0, { x: 0, y: 0, z: 0 }), null);
});

test("an interval is cut where the body or its holder can jump, and only while it is held", (): void => {
  const motion: Pick<IAutoMovieStagedMotion, "bodies" | "events"> = {
    bodies: [
      body("crane", [{ start: 0, end: 10 }], [free(0, 3), free(3, 6), free(6, 10)]),
      body("crate", [{ start: 1, end: 8 }], [held(1, 5, 0), free(5, 8)]),
      body("post", [{ start: 0, end: 10 }], [free(0, 10)]),
    ],
    events: [
      event("impact", 4, ["knock"], [], [0, 2]), event("begin", 4.5, ["touch"], [], [1]),
      event("impact", 7, ["land"], [], [1, 2]), event("impact", 9, ["knock"], [], [0, 2]),
    ],
  };
  assert.deepEqual(stagedPieces(motion, 1, { start: 0, end: 10 }), [
    { start: 1, end: 3 }, { start: 3, end: 4 }, { start: 4, end: 5 }, { start: 5, end: 7 }, { start: 7, end: 8 },
  ]);
  assert.deepEqual(stagedPieces(motion, 2, { start: 5, end: 6.5 }), [{ start: 5, end: 6.5 }]);
  assert.deepEqual(stagedPieces(motion, 1, { start: 8, end: 9 }), []);
});

test("an act lasts from its own begin to its own end, and an open statement does not lengthen it", (): void => {
  const events: readonly IAutoMovieStagedEvent[] = [
    event("begin", 1, ["blow", "push"], [0]), event("impact", 1.4, ["blow", "hit"], [0]), event("end", 1.6, ["blow", "lean"], [0]),
    event("begin", 3, ["blow", "push"], [1]), event("impact", 3.4, ["blow", "hit"], [1]), event("end", 9, ["blow", "push"], [0]),
  ];
  function open({ path }: { readonly path: readonly string[] }): boolean {
    return path[path.length - 1] === "push";
  }
  const named: Pick<IAutoMovieStagedMotion, "instants" | "events"> = { events, instants: [
    { statement: { path: ["blow", "begin"], passes: [0] }, second: 0.5 }, { statement: { path: ["blow", "end"], passes: [0] }, second: 2 },
    { statement: { path: ["blow", "deep", "end"], passes: [1] }, second: 8 },
  ] };
  assert.deepEqual(actSpan(named, { path: ["blow"], passes: [0] }, open), { begin: 0.5, end: 2 });
  assert.deepEqual(actSpan({ events, instants: [] }, { path: ["blow"], passes: [0] }, open), { begin: 1, end: 1.6 });
  assert.deepEqual(actSpan(named, { path: ["blow"], passes: [1] }, open), { begin: 3, end: 3.4 });
  assert.equal(actSpan(named, { path: ["blo"], passes: [] }, open), null);
});
