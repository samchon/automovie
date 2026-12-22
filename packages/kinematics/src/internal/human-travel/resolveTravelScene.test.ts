import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IHumanSelection } from "../human-selection/IHumanSelection";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import { WALKER } from "../test/human-travel/WALKER";
import { standWalker } from "../test/human-travel/standWalker";
import type { ITravelRequest } from "./ITravelRequest";
import { planTravel } from "./planTravel";
import { resolveTravelScene } from "./resolveTravelScene";

type Props = ITravelRequest["part"]["props"];
type Input = Parameters<typeof resolveTravelScene>[0];

function point(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}
function frame(x: number, z: number, yaw: number = 0): IAutoMovieRigidTransform {
  return { position: point(x, 0, z), rotation: Q.prepareAxisAngle(point(0, 1, 0))(yaw) };
}
function travel(route: Partial<Props>): ITravelRequest["part"] {
  return { type: "travel", props: { start: "start", end: "end", target: { type: "world", transform: frame(0, 2) }, ...route } };
}
function resolve(route: Partial<Props>, rest: Partial<Input> = {}): ReturnType<typeof resolveTravelScene> {
  return resolveTravelScene({ part: travel(route), performer: "a", entry: frame(0, 0), opens: 6, cues: [], ...rest });
}
function scene(route: Partial<Props>, rest?: Partial<Input>): NonNullable<ReturnType<typeof resolveTravelScene>["value"]> {
  const resolved = resolve(route, rest);
  assert.ok(resolved.success, resolved.success ? "" : resolved.errors[0]!.reason);
  return resolved.value;
}
/** An action of a performer that ends at a film second. */
function action(performer: string, end: number, rest: Partial<IHumanAction>): IHumanAction {
  return { parts: [], ...rest, row: { action: "before", performer, program: "before", occurrence: { root: "before", path: [], iterations: [] },
    role: null, overlay: null, entry: 0, interval: { start: 0, end }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, instants: [], events: [], decisive: null } };
}
function select(previous: readonly IHumanAction[], places: Readonly<Record<string, IAutoMovieRigidTransform>> = {}): IHumanSelection {
  return { performer: "a", action: "walk", occurrence: { root: "walk", path: [], iterations: [] }, start: 6, props: [], previous,
    performers: Object.keys(places).map((id) => ({ id })), draw: () => ({ success: true, value: false }),
    hands: () => ({ left: new Set(), right: new Set(), bearing: new Set() }), against: () => [], entry: (id) => places[id] };
}
function stage(facts: Partial<NonNullable<IPerformanceCall["facts"]>>): IPerformanceCall {
  return { facts: { stations: [], measures: [], ...facts },
    performerBar: () => ({ rig: WALKER, joints: [], bones: WALKER.resolve!({ skeleton: "walker", root: null, joints: [] }) }) } as Partial<IPerformanceCall> as IPerformanceCall;
}

test("a person who stands is met at the named site of their body", () => {
  const { target, path } = scene({ target: { kind: "person", subject: "b", region: "toeLeft" as "sternum" } },
    { selection: select([], { b: frame(1, 4, 180) }), call: stage({}) });
  assert.equal(path, undefined);
  // The toe is 10 cm to the side and 14 cm ahead of a root that faces back.
  assert.ok(vclose(target!.position, point(0.9, 0, 3.86), 1e-9));
});

test("a person who walks has a path in seconds from the opening of the route", () => {
  const planned = planTravel({ stance: standWalker(), part: travel({ target: { type: "world", transform: frame(0, 5) }, arrivalFacing: "path" }) });
  assert.ok(planned.success);
  const { seconds } = planned.value;
  const { path } = scene({ target: { kind: "person", subject: "b", region: "sternum" } },
    { selection: select([action("b", 5 + seconds, { travel: planned.value, travelOffset: 5 })], { b: frame(0, 0) }) });
  assert.ok(path && nclose(path.at(-1)!.second, seconds - 1, 1e-9));
  assert.ok(vclose(path.at(-1)!.position, point(0, 0, 5), 1e-9));
});

test("a pushed carrier is found where the push has left it, with its sites", () => {
  const push = { type: "custodyPush", props: { carrier: "cart", path: [{ pose: frame(3, 0, 90) }] } } as unknown as IHumanAction.Part;
  const call = stage({ stations: [{ id: "cart", frame: frame(0, 1) }, { id: "cart", site: "handle", frame: frame(0, 0.5) }] });
  const at = (end: number, site?: string) => scene({ target: { kind: "prop", subject: "cart", point: site } as Props["target"] },
    { call, selection: select([action("b", end, { parts: [push] })]) }).target!.position;
  assert.ok(vclose(at(5), point(3, 0, 0), 1e-9));
  // The handle stays half a metre behind a cart that has turned to face +X.
  assert.ok(vclose(at(5, "handle"), point(2.5, 0, 0), 1e-9));
  // A push that ends after the opening has not moved it yet.
  assert.ok(vclose(at(7), point(0, 0, 1), 1e-9));
});

test("everyone but the walker and the person met is passed round by their breadth", () => {
  const places = { a: frame(0, 0), b: frame(0, 5), c: frame(1, 2) };
  const measures = ["b", "c"].flatMap((actor) => [{ actor, name: "shoulderHalfWidth", value: 0.2 }, { actor, name: "upperArmRadius", value: 0.05 }] as const);
  const route: Partial<Props> = { target: { kind: "person", subject: "b", region: "sternum" }, avoid: { subjects: "all" } };
  const { avoid } = scene(route, { selection: select([], places), call: stage({ measures }) });
  assert.deepEqual(avoid, [{ at: places.c.position, radius: 0.25 }]);
  const refused = resolve(route, { selection: select([], places), call: stage({}) });
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors[0]!.segments, ["props", "avoid", "subjects"]);
});

test("the beats of the named track are read from the opening on, in order", () => {
  const cues: Input["cues"] = [[8, "drum", "beat"], [7, "drum", "beat"], [6.5, "drum", "bar"], [7.5, "bell", "beat"]]
    .map(([filmSecond, track, event]) => ({ filmSecond, track, event })) as unknown as Input["cues"];
  assert.deepEqual(scene({ cadence: { cue: "drum" } as Props["cadence"] }, { cues }).beats, [1, 2]);
});

test("the surfaces of a gap are read from their sites, and one without a place is named", () => {
  const near = frame(-0.3, 1, 90), far = frame(0.3, 1, -90);
  const call = stage({ stations: [{ id: "wall", site: "near", frame: near }, { id: "wall", site: "far", frame: far }] });
  function side(site: string): { type: "site"; entity: string; site: string } {
    return { type: "site", entity: "wall", site };
  }
  const { between } = scene({ between: { first: side("near"), second: side("far") } } as Partial<Props>, { call });
  assert.ok(vclose(between!.first.position, near.position, 1e-12) && vclose(between!.second.position, far.position, 1e-12));
  const refused = resolve({ between: { first: side("near"), second: side("none") } } as Partial<Props>, { call });
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors[0]!.segments, ["props", "between", "second"]);
});

test("a frame on the way without a place is named by its index", () => {
  const refused = resolve({ via: [{ type: "world", transform: frame(0, 1) }, { type: "root", entity: "nobody" }] });
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors[0]!.segments, ["props", "via", 1]);
});
