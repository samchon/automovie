import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import type { IRig } from "../performance/retainedRigs";
import { preparePaths } from "../projectile-flight/preparePaths";
import type { IPreparedFlights } from "../projectile-flight/IPreparedFlights";
import { prepareImpacts } from "./prepareImpacts";

type Strike = Extract<IHumanAction.Part, { type: "custodyStrike" }>["props"];
type Point = NonNullable<IStrikeLocator["point"]>;
const ball: Frame = { position: { x: 4, y: 1, z: 1 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
const sphere: Launch.ISphere = { centre: { x: 0, y: 0, z: 0.25 }, radius: 0.25 };
const offset: Frame = { position: { x: 0, y: 0, z: 0.25 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const foot: Point = {
  bone: "rightFoot", side: "right", effector: { type: "foot", side: "right", point: "instep" },
  frame: offset, axis: "y", velocity: { x: 0, y: 0, z: -3 },
};
const kick: Strike = {
  prop: "ball", time: "stroke", effector: foot.effector, contact: "sphere",
  aim: { type: "velocity", velocity: { x: 0, y: 2, z: 6 }, frame: { type: "centre", entity: "ball" } },
};

interface ICase {
  readonly strikes?: readonly Strike[];
  readonly point?: Point;
  readonly contact?: number;
  readonly cut?: number;
  readonly rootZ?: number;
  readonly fixed?: boolean;
  readonly measured?: boolean;
  readonly defaults?: Reader.IAction["defaults"];
  readonly struck?: Target;
  readonly duplicate?: boolean;
  readonly second?: boolean;
  readonly taken?: true;
  readonly incoming?: boolean;
  /** The speed of the performer along +Z, metres per second. */
  readonly drift?: number;
  /** A second blow on the same ball. */
  readonly again?: Strike;
  /** Leave out the reader that shows the first flight. */
  readonly alone?: true;
  readonly landed?: false;
}

function prepare({
  strikes = [kick], point = foot, contact = 3, cut = 4, rootZ = 0.5, fixed, measured = true, defaults = [],
  struck = { type: "centre", entity: "ball" }, duplicate, second, taken, incoming,
  drift = 0, again, alone, landed,
}: ICase = {}): { result: ReturnType<typeof prepareImpacts>; reads: () => number } {
  const row: Reader.IAction = {
    performer: "player", action: "hit", program: "hit", occurrence: { root: "hit", path: [], iterations: [] },
    role: null, overlay: null, entry: 2, interval: { start: 2, end: cut }, entryBase: null, exitBase: null,
    defaults, variations: [], requested: undefined, decisive: 3, events: [],
    instants: [{ name: "stroke", filmSecond: 3 }],
  };
  const hits: IHumanAction[] = [{
    row, parts: strikes.map((props): IHumanAction.Part => ({ type: "custodyStrike", props })),
  }];
  const locators: IStrikeLocator[] = landed === false ? [] : [{ row, contact, struck, point, taken }];
  if (duplicate) locators.push({ row, contact, struck, point });
  if (second || again) {
    const repeat: Reader.IAction = {
      ...row, occurrence: { ...row.occurrence, iterations: [1] }, entry: 4, interval: { start: 4, end: 5 },
      decisive: 4.5, instants: [{ name: "stroke", filmSecond: 4.5 }],
    };
    hits.push({ row: repeat, parts: [{ type: "custodyStrike", props: again ?? {
      ...kick, prop: "second", aim: { type: "velocity", velocity: { x: 0, y: 2, z: -6 } },
    } }] });
    locators.push({ row: repeat, contact: 4.5, struck, point });
  }
  const actions: Reader.IAction[] = hits.map((hit) => hit.row);
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "court" }, environment: undefined,
    props: [{ id: "ball", frame: ball, points: {}, fixed }, { id: "second", frame: ball, points: {} }], performers: [],
    simulations: [], forces: [], groupContacts: [],
    timing: {
      interval: { start: 0, end: 5 }, actions, performers: ["player"],
      calls: [{ index: 0, ordinal: 1, action: "hit" }], events: [], cues: [], interactions: [], tracks: [],
      humans: hits,
    },
  };
  const bones: IAutoMovieResolvedBone[] = [];
  bones[Index[point.bone]] = {
    bone: point.bone, worldPosition: offset.position, worldRotation: offset.rotation, localRotation: offset.rotation,
  };
  const actor: Reader.ISubject = {
    id: "player", root: { position: { x: 4, y: 1, z: rootZ }, rotation: offset.rotation }, bones,
    placement: null, frames: [], motion: null, clinical: null, polygon: null, velocity: null, angularVelocity: null,
    limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
  };
  const rigs: ReadonlyMap<string, IRig> = new Map([["player", {
    parents: new Map(), sites: new Map([["sternum", { bone: "chest", frame: offset }]]),
    geometry: { joints: [], segments: [{ bone: "chest", shapes: [{
      id: "chest", kind: "sphere", radius: 0.5, material: "skin",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: offset.rotation },
    }] }] },
  }]]);
  let reads: number = 0;
  function bind(paths?: IPreparedFlights): Reader {
    return preparePerformanceReader({
      actions, events: [], cues: [], interactions: [], simulations: [], contacts: [],
      custody: point.effector.type === "held" ? [{
        prop: point.effector.prop, carrier: row.performer, site: "gripRight", bone: "rightHand",
        moving: false, frame: offset, interval: snapshot.timing.interval,
      }] : [],
    }, snapshot.timing.interval, ({ filmSecond, side }) => {
      reads++;
      return { success: true, value: {
        filmSecond, performers: [{ ...actor, root: { ...actor.root,
          position: { ...actor.root.position, z: rootZ + drift * (filmSecond - 3) } } }], shapes: [], flights: paths?.read({ filmSecond, side }) ?? [], inHand: [], effects: [], groupContacts: [],
      } };
    }, undefined, {
      releases: paths?.releases,
      declarations: snapshot.props, sites: new Map(snapshot.props.map(({ id }) => [id, new Map([["face", offset]])])),
      spheres: measured ? new Map(snapshot.props.map(({ id }) => [id, sphere])) : undefined,
      bodies: measured ? new Map(snapshot.props.map(({ id }) => [id, { body: null, sphere }])) : undefined,
    }, undefined, rigs);
  }
  let reader = bind();
  if (incoming) {
    const pitch = preparePaths(snapshot, reader, undefined, new Map([["ball", {
      row: { ...row, action: "pitch", entry: 0 }, time: 2, prop: "ball",
      frame: { ...ball, position: { x: 4, y: 1, z: 4 } },
      props: { aim: { type: "velocity", velocity: { x: 0, y: Gravity.STANDARD / 2, z: -2 } } },
    }]]));
    assert.ok(pitch.success);
    assert.equal(pitch.value.read({ filmSecond: 3 }).length, 0);
    assert.equal(pitch.value.read({ filmSecond: 3, side: "left" })[0]!.state.position.z, 2);
    reader = bind(pitch.value);
  }
  const result: ReturnType<typeof prepareImpacts> = prepareImpacts(snapshot, reader, undefined, locators, alone ? undefined : bind);
  return { result, reads: () => reads };
}

test("a fitted instep sends the ball along its own axes at the stated outgoing speed", () => {
  const { result, reads } = prepare();
  assert.ok(result.success);
  const { contacts, launches, interactions, read } = result.value;
  assert.equal(contacts.length, 1);
  assert.equal(contacts[0]!.kind, "strike");
  assert.equal(contacts[0]!.part, "rightFoot");
  assert.ok(nclose(contacts[0]!.start, 3, 0) && nclose(contacts[0]!.end, 3, 0));
  assert.ok(nclose(launches[0]!.launch.time, 1, 0));
  assert.equal(interactions[0]!.impulse, null);
  assert.equal(interactions[0]!.source, "scriptedCue");
  const prepared: number = reads();
  // One second of free flight from the registered root, with gravity only.
  const later: Reader.IFlight = read({ filmSecond: 4 })[0]!;
  assert.ok(vclose(later.state.position, { x: 4, y: 3 - Gravity.STANDARD / 2, z: -5 }, 1e-12));
  assert.equal(read({ filmSecond: 3, side: "left" }).length, 0);
  const hit: Reader.IFlight = read({ filmSecond: 3, side: "right" })[0]!;
  assert.ok(vclose(hit.state.position, ball.position, 0));
  assert.ok(vclose(hit.state.velocity, { x: 0, y: 2, z: -6 }, 0));
  assert.ok(vclose(read({ filmSecond: 4 })[0]!.state.position, later.state.position, 0));
  assert.equal(reads(), prepared);
});

test("a strike uses the incoming sphere at the left limit and retires its flight", () => {
  const { result } = prepare({ incoming: true, rootZ: 1.5 });
  assert.ok(result.success);
  assert.equal(result.value.read({ filmSecond: 3, side: "left" }).length, 0);
  const launch = result.value.read({ filmSecond: 3 })[0]!;
  assert.equal(launch.state.position.z, 2);
  assert.equal(launch.state.velocity.z, -6);
  assert.equal(prepare({ incoming: true }).result.success, false);
});

test("a timed return brings the offset sphere centre to the target", () => {
  const target: Frame = { position: { x: 4, y: 2, z: -2 }, rotation: offset.rotation };
  const { result } = prepare({ strikes: [{ ...kick, aim: {
    type: "target", target: { type: "world", transform: target }, duration: 1, tolerance: 0,
  } }] });
  assert.ok(result.success);
  assert.ok(vclose(result.value.read({ filmSecond: 4 })[0]!.state.position, { x: 4, y: 2, z: -1.75 }, 1e-12));
});

test("the fitted point must meet both radial bounds under the sourced touch distance", () => {
  const limit: Reader.IAction["defaults"][number] = {
    key: "contact.touch", value: 1 / 64, unit: "m", overridden: false,
    source: { type: "derived", formula: "One division of a 64-division metre gauge", from: [] },
  };
  const zeroLimit: Reader.IAction["defaults"][number] = { ...limit, value: 0 };
  for (const sign of [-1, 1]) {
    const rootZ: number = 0.5 + sign / 64;
    assert.ok(prepare({ defaults: [limit], rootZ }).result.success);
    assert.ok(prepare({ rootZ: 0.5 + sign * Number.EPSILON }).result.success);
    // Without a sourced distance the surface meets the ball as any contact site
    // meets its place, within the five millimetres of the film.
    assert.ok(prepare({ rootZ: 0.5 + sign * 0.0049 }).result.success);
    for (const { result } of [
      prepare({ defaults: [limit], rootZ: rootZ + sign * Number.EPSILON }),
      prepare({ defaults: [zeroLimit], rootZ: 0.5 + sign * Number.EPSILON }),
      prepare({ rootZ: 0.5 + sign * 0.0051 }),
    ]) {
      assert.ok(!result.success);
      assert.equal(result.errors[0]!.kind, "reach");
    }
  }
  assert.ok(!prepare({ defaults: [{ ...limit, source: { type: "provisional", missing: "touch" } }] }).result.success);
});

test("a held strike binds the same hand and working site", () => {
  const point: Point = { ...foot, bone: "rightHand", effector: { type: "held", prop: "racket", site: "face" } };
  const strike: Strike = { ...kick, hand: "right", effector: point.effector };
  const { result } = prepare({ point, strikes: [strike] });
  assert.ok(result.success);
  assert.equal(result.value.contacts[0]!.part, "rightHand");
  for (const other of [
    { ...strike, hand: "left" },
    { ...strike, effector: { type: "held", prop: "racket", site: "handle" } },
  ] as const) assert.ok(!prepare({ point, strikes: [other] }).result.success);
});

test("a trapped ball takes the surface's normal velocity and keeps its speed along it", () => {
  // The ball comes in at 2 m/s along -Z and falls. The foot stands in its way.
  const fall: number = -Gravity.STANDARD / 2;
  for (const { restitution, drift, leaves } of [
    { restitution: 0, drift: 0, leaves: 0 },
    { restitution: 0.5, drift: 0, leaves: 1 },
    { restitution: 0, drift: -1, leaves: -1 },
    { restitution: 1, drift: 1, leaves: 4 },
    // A foot that draws back faster than the ball comes gives it nothing.
    { restitution: 1, drift: -3, leaves: -2 },
  ]) {
    const { result } = prepare({ incoming: true, rootZ: 1, drift, strikes: [{ ...kick, aim: { type: "deflect", restitution } }] });
    assert.ok(result.success);
    const { state } = result.value.read({ filmSecond: 3 })[0]!;
    assert.ok(vclose(state.velocity, { x: 0, y: fall, z: leaves }, 1e-9));
    assert.ok(vclose(state.position, { x: 4, y: 1, z: 2 }, 1e-12));
  }
  // Neither the action nor the ball states a restitution.
  assert.ok(!prepare({ incoming: true, rootZ: 1, strikes: [{ ...kick, aim: { type: "deflect" } }] }).result.success);
  assert.ok(!prepare({ incoming: true, rootZ: 1, strikes: [{ ...kick, aim: { type: "deflect", restitution: 1.5 } }] }).result.success);
});

test("a ball comes off the measured chest where it arrives, without a landing on the chest", () => {
  // The chest is a sphere of 0.5 m. The ball meets it 0.75 m from its centre.
  const trap: Strike = { ...kick, effector: { type: "chest" }, aim: { type: "deflect", restitution: 0 } };
  const point: Point = { ...foot, bone: "chest", effector: { type: "chest" } };
  const { result } = prepare({ incoming: true, rootZ: 0.75, landed: false, strikes: [trap], point });
  assert.ok(result.success);
  assert.equal(result.value.contacts[0]!.part, "chest");
  assert.ok(vclose(result.value.read({ filmSecond: 3 })[0]!.state.velocity, { x: 0, y: -Gravity.STANDARD / 2, z: 0 }, 1e-9));
  assert.ok(!prepare({ incoming: true, rootZ: 0.7, landed: false, strikes: [trap], point }).result.success);
  // An aimed blow still needs its landing.
  assert.ok(!prepare({ landed: false }).result.success);
});

test("a second blow starts from where the first has sent the ball", () => {
  // Thrown up at 0.75 g, the ball is back at its height after 1.5 s.
  const toss: Strike = { ...kick, aim: { type: "velocity", velocity: { x: 0, y: 0.75 * Gravity.STANDARD, z: 0 } } };
  const { result } = prepare({ strikes: [toss], again: kick });
  assert.ok(result.success);
  const { contacts, launches, read } = result.value;
  assert.deepEqual(contacts.map(({ start }) => start), [3, 4.5]);
  assert.equal(launches.length, 2);
  const [before] = read({ filmSecond: 4.5, side: "left" });
  const after: readonly Reader.IFlight[] = read({ filmSecond: 4.5 });
  assert.equal(after.length, 1);
  assert.ok(vclose(after[0]!.state.position, before!.state.position, 0));
  assert.ok(vclose(after[0]!.state.position, ball.position, 1e-12));
  assert.ok(nclose(after[0]!.state.velocity.z, -6, 0));
  assert.ok(!prepare({ strikes: [toss], again: kick, alone: true }).result.success);
});

test("an unresolved contact refuses before a path is sampled", () => {
  const { result, reads } = prepare({ strikes: [
    { ...kick, prop: "absent" }, { ...kick, effector: { type: "foot", side: "right", point: "heel" } },
  ] });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => error.segments.at(-1)), ["prop", "effector"]);
  assert.equal(reads(), 0);
  for (const invalid of [{ fixed: true }, { measured: false }, { contact: 2 }, { strikes: [kick, kick] }])
    assert.ok(!prepare(invalid).result.success);
  const cut: ReturnType<typeof prepare> = prepare({ cut: 2.5, measured: false });
  assert.ok(cut.result.success);
  assert.equal(cut.result.value.contacts.length, 0);
  assert.equal(cut.result.value.read({ filmSecond: 4 }).length, 0);
  assert.equal(cut.reads(), 0);
});

test("only an explicit matching site can identify a landing without measured sphere contact", () => {
  const direct: Strike = { ...kick, contact: undefined };
  const site: Target = { type: "site", entity: "ball", site: "face" };
  const other: Target = { ...site, entity: "second" };
  const world: Target = { type: "world", transform: ball };
  assert.ok(prepare({ strikes: [direct], struck: site }).result.success);
  for (const struck of [other, world, { type: "centre", entity: "ball" }, { type: "root", entity: "ball" }] as const)
    assert.ok(!prepare({ strikes: [direct], struck }).result.success);
  assert.ok(prepare({ struck: world }).result.success);
  assert.ok(!prepare({ struck: world, rootZ: 1 }).result.success);
  assert.ok(!prepare({ struck: other }).result.success);
  assert.ok(!prepare({ struck: { type: "offset", of: other, transform: offset } }).result.success);
});

test("heading and radius references do not redirect a strike to another prop", () => {
  const centre: Target = { type: "centre", entity: "ball" };
  const other: Target = { type: "centre", entity: "second" };
  const heading: Target = {
    type: "proportional", of: { type: "root" }, axes: "heading",
    x: { from: centre }, y: { from: centre }, z: { from: centre },
  };
  const struck: Target = { type: "proportional", of: heading, z: { radii: { ball: -1 } } };
  assert.ok(prepare({ struck }).result.success);
  assert.ok(prepare({ struck: { ...struck, of: centre, toward: other } }).result.success);
  assert.ok(!prepare({ struck: { ...struck, of: other, toward: centre } }).result.success);
  assert.ok(!prepare({ struck: { ...struck, of: { ...heading, x: { from: other } } } }).result.success);
});

test("one reached landing cannot serve two balls, a duplicate locator or a parry", () => {
  const struck: Target = { type: "world", transform: ball };
  const two: Strike[] = [kick, { ...kick, prop: "second" }];
  for (const options of [{ strikes: two }, { duplicate: true }, { taken: true }] as const) {
    const { result } = prepare({ struck, ...options });
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.kind, "conflict");
  }
  const { result } = prepare({ struck, second: true });
  assert.ok(result.success);
  assert.deepEqual(result.value.contacts.map((contact) => contact.counterpart), ["ball", "second"]);
  assert.deepEqual(result.value.read({ filmSecond: 4.5, side: "left" }).map((item) => item.prop), ["ball"]);
  assert.deepEqual(result.value.read({ filmSecond: 4.5 }).map((item) => item.prop), ["ball", "second"]);
});
