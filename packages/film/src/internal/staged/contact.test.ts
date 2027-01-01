import type {
  IAutoMovieResolvedFrame, IAutoMovieResolvedFrameFixed, IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieStagedEvent,
  IAutoMovieStagedMotion, IAutoMovieStagedSampleBody, IAutoMovieStagedSamplePresent, IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { contactPlace } from "./contactPlace";
import { declaredContact } from "./declaredContact";
import { matterAt } from "./matterAt";

function frame(x: number, y: number, z: number): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function side(body: number, at: IAutoMovieRigidTransform): IAutoMovieResolvedFrameFixed {
  return { type: "fixed", body, link: body === -1 ? -1 : 0, site: -1, transform: at };
}

function relation(id: string, a: number, b: number): IAutoMovieStagedMotion["relations"][number] {
  return {
    statement: { path: [id], passes: [] }, interval: { start: 0, end: 9 }, a: side(a, frame(0, 0, 0)), b: side(b, frame(0, 0, 0)),
    lead: -1,
  };
}

function touch(second: number, bodies: readonly number[], number: number, fields: Partial<IAutoMovieStagedEvent> = {}): IAutoMovieStagedEvent {
  return {
    kind: "begin", second, statement: { path: ["touch"], passes: [] }, bodies: Int32Array.from(bodies), relation: number,
    normal: null, point: null, impulse: null, speed: null, ...fields,
  };
}

const cup: { readonly id: string; readonly body: number } = { id: "cup", body: 0 };
const table: { readonly id: string; readonly body: number } = { id: "table", body: 1 };

test("a declared contact is answered by its own pair and by the nearest one of several", (): void => {
  const motion: Pick<IAutoMovieStagedMotion, "bodies" | "events" | "relations"> = {
    bodies: [], relations: [relation("stand", 0, 1), relation("finger", 2, 0)],
    events: [touch(1, [2, 0], 1), touch(1.8, [0, 1], 0), touch(2.2, [0, 1], 0), touch(2.2, [0, 1], 0, { kind: "end" }), touch(3, [0, 1], -1)],
  };
  assert.equal(declaredContact(motion, null, [cup, table], 2, { start: 1, end: 3 }), motion.events[1]);
  assert.equal(declaredContact(motion, null, [cup, table], 2.1, { start: 1, end: 3 }), motion.events[2]);
  assert.equal(declaredContact(motion, null, [table, cup], 1.8, { start: 1.8, end: 1.8 }), motion.events[1]);
  // The finger touches the cup in this window, and that is no contact of the pair.
  const other: ReturnType<typeof declaredContact> = declaredContact(motion, null, [cup, table], 1, { start: 0.9, end: 1.1 });
  assert.ok(typeof other === "string" && other.includes("cup and table") && other.includes("1.8 s"));
});

test("a contact that never came says what its relation missed, and a subject without a body is named", (): void => {
  const motion: Pick<IAutoMovieStagedMotion, "bodies" | "events" | "relations"> =
    { bodies: [], relations: [relation("stand", 0, 1)], events: [] };
  const report: NonNullable<Parameters<typeof declaredContact>[1]> = { statements: [{
    statement: { path: ["stand"], passes: [] }, unread: [], assumed: [], removed: null,
    answers: [{ interval: { start: 0, end: 0 }, part: null, worst: 0, outcome: { type: "nearest", remains: { value: 0.3, unit: "m" }, against: [] } }],
  }] };
  const missed: ReturnType<typeof declaredContact> = declaredContact(motion, report, [cup, table], 2, { start: 1, end: 3 });
  assert.ok(typeof missed === "string" && missed.includes("no contact of cup and table") && missed.includes("0.3 m"));
  const unknown: ReturnType<typeof declaredContact> = declaredContact(motion, report, [cup, { id: "rain", body: null }], 2, { start: 1, end: 3 });
  assert.ok(typeof unknown === "string" && unknown.includes("rain") && !unknown.includes("cup"));
});

test("a touch closes with the difference of both velocities at its point, and an impact with its own speed", (): void => {
  function present(at: IAutoMovieVector3, velocity: readonly number[]): IAutoMovieStagedSampleBody {
    return { type: "present", frames: Float64Array.of(at.x, at.y, at.z, 0, 0, 0, 1), velocities: Float64Array.from(velocity),
      values: new Float64Array(), rates: null, loose: [], looseSpeeds: null, cells: [] };
  }
  const relations: IAutoMovieStagedMotion["relations"] = [relation("wheel", 0, -1), relation("clap", 0, 1)];
  // A wheel of radius 0.5 m that rolls with 1 m/s has a still lowest point.
  const wheel: IAutoMovieStagedSampleBody = present({ x: 0, y: 0.5, z: 0 }, [1, 0, 0, 0, 0, -360 / Math.PI]);
  const rolled: ReturnType<typeof contactPlace> =
    contactPlace({ bodies: [], relations }, { bodies: [wheel] }, touch(1, [0], 0, { point: { x: 0, y: 0, z: 0 } }));
  assert.ok(rolled && Math.abs(rolled.speed) < 1e-12);
  const clap: ReturnType<typeof contactPlace> = contactPlace({ bodies: [], relations },
    { bodies: [present({ x: 1, y: 2, z: 3 }, [2, 0, 0, 0, 0, 0]), present({ x: 1, y: 2, z: 3 }, [-1, 0, 0, 0, 0, 0])] }, touch(1, [0, 1], 1));
  assert.deepEqual(clap, { point: { x: 1, y: 2, z: 3 }, speed: 3 });
  const landing: ReturnType<typeof contactPlace> =
    contactPlace({ bodies: [], relations }, { bodies: [wheel] }, touch(1, [0], 0, { kind: "impact", point: { x: 0, y: 0, z: 0 }, speed: 4.95 }));
  assert.equal(landing!.speed, 4.95);
  assert.equal(contactPlace({ bodies: [], relations }, { bodies: [{ type: "absent" }] }, touch(1, [0], 0)), null);
});

test("a side that a rule makes moves as the links that carry it", (): void => {
  function present(velocity: readonly number[]): IAutoMovieStagedSampleBody {
    return { type: "present", frames: Float64Array.of(0, 0, 0, 0, 0, 0, 1), velocities: Float64Array.from(velocity),
      values: new Float64Array(), rates: null, loose: [], looseSpeeds: null, cells: [] };
  }
  function made(rule: object, of: readonly IAutoMovieResolvedFrame[]): IAutoMovieResolvedFrame {
    return { type: "derived", rule, of, bodies: new Int32Array(), statements: new Int32Array(), moment: -1 } as unknown as IAutoMovieResolvedFrame;
  }
  const hand: IAutoMovieResolvedFrame = side(0, frame(0, 0, 0));
  const thumb: IAutoMovieResolvedFrame = side(1, frame(0, 0, 0));
  const bodies: readonly IAutoMovieStagedSampleBody[] = [present([2, 0, 0, 0, 0, 0]), present([-1, 0, 0, 0, 0, 0])];
  function speed(b: IAutoMovieResolvedFrame): number | undefined {
    return contactPlace({ bodies: [], relations: [{ ...relation("grip", -1, 0), b }] }, { bodies },
      touch(1, [0, 1], 0, { point: { x: 0, y: 0, z: 0 } }))?.speed;
  }
  // Two sites that face each other name one of them through an offset with half a turn.
  assert.equal(speed(made({ type: "offset", by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } }, [hand])), 2);
  assert.equal(speed(made({ type: "aimed" }, [thumb, hand])), 1);
  assert.equal(speed(made({ type: "held" }, [hand])), 0);
  // Three parts of the hand at 2 m/s and one of the thumb at -1 m/s.
  assert.equal(speed(made({ type: "between", members: [{ weight: 3 }, { weight: 1 }] }, [hand, thumb])), 1.25);
  assert.equal(speed(made({ type: "mass" }, [])), undefined);
});

test("a cloth that meets the world closes with the speed of its nearest point and is made of its own matter", (): void => {
  const flag = {
    rig: { sites: [{ id: "hem", on: { type: "loose", id: "cloth", points: [{ index: 1, weight: 0.5 }, { index: 2, weight: 0.5 }] } }],
      loose: [{ type: "sheet", id: "cloth", material: "linen" }], materials: [{ id: "steel" }, { id: "linen", acoustic: "soft" }], links: [] },
    sites: [{ id: "hem", link: -1, loose: 0 }], links: [],
  } as unknown as IAutoMovieResolvedRig;
  const state: IAutoMovieStagedSamplePresent = { type: "present", frames: new Float64Array(), velocities: null, values: new Float64Array(), rates: null,
    loose: [Float32Array.of(0, 2, 0, 1, 0, 0, 3, 0, 0)], looseSpeeds: [Float32Array.of(9, 0, 0, 0, -4, 0, 0, -1, 0)], cells: [null] };
  const hem: IAutoMovieResolvedFrame = { type: "loose", body: 0, site: 0, transform: frame(0, 0, 0) };
  const motion = { bodies: [{ rig: flag }], relations: [{ ...relation("lash", -1, -1), a: hem }] } as unknown as Parameters<typeof contactPlace>[0];
  assert.deepEqual(contactPlace(motion, { bodies: [state] }, touch(1, [0], 0)), { point: { x: 2, y: 0, z: 0 }, speed: 4 });
  assert.equal(contactPlace(motion, { bodies: [state] }, touch(1, [0], 0, { point: { x: 2.9, y: 0, z: 0 } }))?.speed, 1);
  assert.equal(matterAt(flag, state, 0, { x: 0, y: 0, z: 0 })?.acoustic, "soft");
  assert.equal(matterAt(flag, state, -1, { x: 0, y: 0, z: 0 })?.id, "linen");
});

test("a touch is made of the solid that lies nearest wherever its link stands", (): void => {
  const declared: IAutoMovieRig = {
    type: "rig", id: "boot", materials: [{ id: "rubber" }, { id: "leather" }],
    links: [
      { id: "shaft", mass: null, solids: [{ kind: "sphere", id: "top", material: "leather", radius: 0.1, transform: frame(0, 0, 0) }] },
      { id: "sole", mass: null, solids: [{ kind: "sphere", id: "bottom", material: "rubber", radius: 0.1, transform: frame(0, 0, 0.2) }] },
    ],
    joints: [{ id: "sole", parent: "shaft", child: "sole", frame: frame(0, -0.4, 0),
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] } }],
  };
  const rig: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> = AutoMovieKinematicsRigAdmission.admit({ rig: declared });
  assert.ok(rig.success);
  const { value: boot } = rig;
  function made(frames: Float64Array, point: IAutoMovieVector3): string | undefined {
    return matterAt(boot, { frames, loose: [] }, -1, point)?.id;
  }
  const upright: Float64Array = Float64Array.of(0, 1, 0, 0, 0, 0, 1, 0, 0.6, 0, 0, 0, 0, 1);
  assert.equal(made(upright, { x: 0, y: 0.5, z: 0.2 }), "rubber");
  assert.equal(made(upright, { x: 0, y: 1.2, z: 0 }), "leather");
  // Turned by half a turn about x, the lower solid stands behind the axis.
  const turned: Float64Array = Float64Array.of(0, 5, 0, 0, 0, 0, 1, 0, 0.6, 0, 1, 0, 0, 0);
  assert.equal(made(turned, { x: 0, y: 0.6, z: -0.2 }), "rubber");
});

test("contact findings distinguish literal slashes and hashes from path and pass separators", () => {
  const address = { path: ["a/b", "hold"] as const, passes: [2] };
  const motion = {
    bodies: [], relations: [{ ...relation("hold", 0, 1), statement: address }], events: [],
  };
  const report: NonNullable<Parameters<typeof declaredContact>[1]> = {
    statements: [
      { path: ["a", "b", "hold"] as const, passes: [2] },
      { path: ["a/b", "hold#2"] as const, passes: [] },
      address,
    ].map((statement, i) => ({
      statement, unread: [], assumed: [], removed: null,
      answers: [{ interval: { start: 0, end: 0 }, part: null, worst: 0,
        outcome: { type: "nearest", remains: { value: i + 1, unit: "m" }, against: [] } }],
    })),
  };
  assert.equal(declaredContact(motion, report, [cup, table], 2, { start: 1, end: 3 }),
    "The motion has no contact of cup and table. a/b/hold#2 was answered with nearest, 3 m short.");
  assert.equal(declaredContact(motion, { statements: report.statements.slice(0, 2) },
    [cup, table], 2, { start: 1, end: 3 }), "The motion has no contact of cup and table.");
});
