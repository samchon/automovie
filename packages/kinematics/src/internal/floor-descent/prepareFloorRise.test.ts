import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieMotionHumanPartSupport, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISupportInput } from "../human-support/ISupportInput";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { IRig } from "../performance/retainedRigs";
import { floorFigure } from "../test/floor-descent/floorFigure";
import { prepareFloorRise } from "./prepareFloorRise";

type Props = IAutoMovieMotionHumanPartSupport<string>["props"];

const ORIGIN: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };

/** An average figure, a small one and one with long legs. */
const FIGURES: readonly (() => IRig)[] = [() => floorFigure(), () => floorFigure(0.6), () => floorFigure(1, 1.2)];

const BOTH = [{ effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } }] as const;

function input(rig: IRig, pitch: number, clock: Readonly<Record<string, number>>): ISupportInput {
  const times: ReadonlyMap<string, number> = new Map(Object.entries(clock));
  const end: number = Math.max(...times.values());
  return {
    row: {
      performer: "a", action: "rise", program: "rise", occurrence: { root: "rise", path: [], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end }, entryBase: "lying", exitBase: "standing",
      defaults: [], variations: [], requested: undefined, events: [], decisive: null,
      instants: [...times.entries()].map(([name, filmSecond]) => ({ name, filmSecond })),
    },
    rig, times, end, entry: [], joints: [],
    root: { position: { x: 0, y: 0.12, z: 0 }, rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(pitch) },
    bones: rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [] }),
    station: () => undefined,
  };
}
function value(result: ReturnType<typeof prepareFloorRise>): ISupportTrack {
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

test("a rise through stances ends where the body stands, however its contacts are declared", () => {
  const stances = [
    { time: "quad", contacts: [
      { effector: { type: "hand", side: "left" } }, { effector: { type: "hand", side: "right" } },
      { effector: { type: "knee", side: "left" } }, { effector: { type: "knee", side: "right" } },
      { effector: { type: "foot", side: "left", point: "toe" } }, { effector: { type: "foot", side: "right", point: "toe" } },
    ] },
    { time: "squat", contacts: [...BOTH] },
    { time: "end", contacts: [...BOTH] },
  ] satisfies Props["stances"];
  const props: Props = { stances, ends: "standing", keys: [
    { time: "start", posture: "entered" },
    { time: "quad", posture: { trunk: { pitch: 85 }, both: { hip: 85, knee: 95 } } },
    { time: "squat", posture: { trunk: { pitch: 25 }, both: { hip: 105, knee: 110 } } },
    { time: "end", posture: { trunk: { pitch: 0 } } },
  ] };
  const contacts = stances.slice(0, -1).flatMap(({ time, contacts: held }, i) =>
    held.map((contact) => ({ ...contact, start: time, end: stances[i + 1]!.time })));
  const windows: Props = { contacts, keys: props.keys, ends: props.ends };
  for (const figure of FIGURES) {
    const body: ISupportInput = input(figure(), 90, { start: 0, quad: 0.7, squat: 1.5, end: 2.3 });
    const track: ISupportTrack = value(prepareFloorRise(body, props, ORIGIN));
    assert.deepEqual(track.at(0, false).root, body.root);
    assert.deepEqual(track.at(2.3, true).root.position, ORIGIN.position);
    for (const part of ["leftFoot", "rightFoot"])
      assert.ok(track.contacts.some((contact): boolean => contact.part === part && contact.end === 2.3));
    const same: ISupportTrack = value(prepareFloorRise(body, windows, ORIGIN));
    for (const second of [0, 0.7, 1.1, 1.5, 2, 2.3]) assert.deepEqual(same.at(second, false).root, track.at(second, false).root);
    const reversed = contacts.map((contact, i) => i ? contact : { ...contact, start: "end" });
    assert.equal(prepareFloorRise(body, { ...windows, contacts: reversed }, ORIGIN).success, false);
  }
});

test("a seat leaves the floor as the feet take the body, and the feet stay", () => {
  const props: Props = { ends: "standing", stances: [
    { time: "clasp", contacts: [{ effector: { type: "pelvis" } }, ...BOTH, { effector: { type: "hand", side: "left" } }] },
    { time: "standing", contacts: [...BOTH] },
  ], keys: [
    { time: "start", posture: "entered" },
    { time: "clasp", posture: { both: { hip: 90, knee: 90 } } },
    { time: "standing", posture: { trunk: { pitch: 0 } } },
    { time: "end", posture: { trunk: { pitch: 0 } } },
  ] };
  for (const figure of FIGURES) {
    const rig: IRig = figure();
    const { at, contacts } = value(prepareFloorRise(input(rig, -90, { start: 0, clasp: 0.45, standing: 1.65, end: 2.1 }), props, ORIGIN));
    const size: number = rig.stature! / 1.8;
    assert.ok(at(0.45, false).root.position.y < -0.5 * size);
    assert.ok(Math.abs(at(1.65, false).root.position.y) < 1e-9);
    assert.ok(contacts.some(({ part, start, end }): boolean => part === "seat" && start === 0.45 && end === 0.45));
    assert.ok(contacts.some(({ part, start, end }): boolean => part === "leftFoot" && start === 0.45 && end === 2.1));
  }
});
