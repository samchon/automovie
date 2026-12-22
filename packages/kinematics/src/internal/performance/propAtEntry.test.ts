import { nclose } from "@automovie/config";
import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IHumanSelection } from "../human-selection/IHumanSelection";
import type { IPerformanceCall } from "./IPerformanceCall";
import { movesProp } from "./movesProp";
import { prepareBarRig } from "./prepareBarRig";
import { propAtEntry } from "./propAtEntry";

const rotation = { x: 0, y: 0, z: 0, w: 1 };
const at = (x: number) => ({ position: { x, y: 0, z: 0 }, rotation });

function played(performer: string, start: number, parts: IHumanAction["parts"]): IHumanAction {
  return { parts, row: {
    performer, action: `act${start}`, program: "act", role: null, overlay: null, entry: start,
    interval: { start, end: start + 1 }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, decisive: null, events: [],
    instants: [{ name: "start", filmSecond: start }, { name: "rest", filmSecond: start + 0.5 },
      { name: "end", filmSecond: start + 1 }],
    occurrence: { root: "p", path: [performer, String(start)], iterations: [] },
  } };
}

/** The performer stands at 10 with the left grip at 10.5. The cup is staged at 1 with its handle at 1.25. */
function find(previous: readonly IHumanAction[], hold?: boolean, handled = true) {
  const rig = prepareBarRig({ actor: "a",
    skeleton: { id: "body", bones: [{ bone: "hips", parent: null, constraint: null, rest: Transform.identity() }] },
    sites: [{ name: "gripLeft", bone: "hips", frame: at(0.5) }],
  });
  const call: IPerformanceCall = {
    performer: "a", ordinal: previous.length, index: 0,
    action: { id: "next", bindings: [], program: { type: "reference", target: "program", id: "next" } },
    program: { id: "next", outputs: [], children: [], parameters: [], commands: [] },
    entry: () => at(10), bar: () => ({ rig, joints: [] }),
    facts: { measures: [], stations: [], targets: [
      { id: "cup", fixed: false, frame: at(1) }, { id: "cup", site: "handle", fixed: false, frame: at(1.25) },
      { id: "cup", site: "base", fixed: false, frame: at(0.875) },
      { id: "table", site: "top", fixed: false, frame: at(4) },
    ] },
  };
  const selection: IHumanSelection = {
    performer: "a", action: "next", start: 5, occurrence: { root: "p", path: ["next"], iterations: [] },
    performers: [{ id: "a" }, { id: "b" }], props: [{ id: "cup" }, { id: "table" }], previous,
    draw: () => ({ success: true, value: false }), handled: () => handled,
    hands: (who) => ({ left: new Set(hold && who === "a" ? ["cup"] : []), right: new Set(), bearing: new Set() }),
    against: () => [],
  };
  return propAtEntry({ entity: "cup", site: "handle" }, call, selection)?.frame.position.x;
}

const target = { type: "site", entity: "cup", site: "handle" } as const;
const take = { type: "gripOn", props: { side: "left", take: true, time: "start", target } } as const;

test("a prop is where it was staged until something moves it", () => {
  assert.equal(find([]), 1.25);
  assert.equal(find([played("a", 0, [{ type: "stand", props: { sway: 0.1 } }])]), 1.25);
  assert.equal(find([played("b", 0, [{ type: "lookAt", props: { target, start: "start", end: "end" } }])]), 1.25);
  // Something other than a performer's act may have moved it.
  assert.equal(find([], false, false), undefined);
});

test("a prop in a hand is at that hand by the site it was taken on", () => {
  assert.equal(find([played("a", 0, [take])], true), 10.5);
  // The hand that closes as the action opens has not carried it yet.
  assert.equal(find([played("a", 4, [{ ...take, props: { ...take.props, time: "end" } }])], true), 1.25);
});

test("a prop set down rests where its target puts it once the hand has let go", () => {
  const top = { type: "site", entity: "table", site: "top" } as const;
  const place = (time: string, on: IAutoMovieMotionFrameTarget = top): IHumanAction.Part => ({ type: "custodyPlace", props: {
    prop: "cup", side: "left", via: "base", setback: 0, start: "start", time, end: "end", target: { type: "rest", on },
  } });
  // The handle lies 0.375 beyond the base, which stands on the table top.
  assert.equal(find([played("a", 0, [take]), played("a", 2, [place("rest")])]), 4.375);
  assert.equal(find([played("a", 0, [take]), played("a", 4, [place("late")])]), undefined);
  // Half a turn on the top brings the handle to the other side of the base.
  const turned = find([played("a", 0, [take]), played("a", 2, [place("rest", { type: "proportional", of: top, axes: "world", yaw: 180 })])]);
  assert.ok(turned !== undefined && nclose(turned, 3.625, 1e-14), `${turned}`);
  // A place on a body goes on with the body.
  assert.equal(find([played("a", 0, [take]), played("a", 2, [place("rest", { type: "link", link: "hips" })])]), undefined);
});

test("an operation that names a prop and is not known to leave it alone moves it", () => {
  assert.equal(movesProp({ type: "lookAt", props: { target, start: "start", end: "end" } }, "cup"), undefined);
  assert.equal(movesProp(take, "cup"), "place");
  assert.equal(movesProp({ ...take, props: { ...take.props, take: false } }, "cup"), undefined);
  assert.equal(movesProp(take, "plate"), undefined);
});
