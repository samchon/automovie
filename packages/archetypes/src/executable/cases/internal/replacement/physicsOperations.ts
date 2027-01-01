import { AutoMovieArchetypeContact as Contact } from "../../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling as Coupling } from "../../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeFit as Fit } from "../../../../primitives/physics/AutoMovieArchetypeFit";
import assert from "node:assert/strict";

const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const clearance = [0.0005, 0.002] as const;
const id = "pump";
const pair = { id, leader: "wheel", follower: "plunger" };
const leader = { of: "wheel" };
const follower = { of: "plunger" };
const link = {
  point: { part: "runner" }, against: { part: "arm", contact: "pin" },
  along: { x: 3, y: 0, z: 0 }, within: 1e-6,
};
const rows = [
  { leader: 0, follower: 0 }, { leader: 90, follower: 60 },
  { leader: 270, follower: 60 }, { leader: 360, follower: 0 },
] as const;

export const PHYSICS_OPERATIONS = [
  ["AC12:Contact.of", "Contact", "of", "default", () => {
    assert.deepEqual(Contact.of({ frame, shape: { type: "tip" } }), { frame, surface: { type: "point" } });
  }],
  ["AC12:Fit.pair", "Fit", "pair", "default", () => {
    assert.deepEqual(Fit.pair({ spec: "axle", pilot: 0.025, bore: 0.026, clearance }), { pilot: { spec: "axle", radius: 0.025, role: "pilot", clearance }, bore: { spec: "axle", radius: 0.026, role: "bore", clearance } });
  }],
  ["AC12:Drive.follow", "Coupling", "follow", "default", () => {
    const law = Coupling.follow(pair, -0.5, 15);
    assert.deepEqual(law.terms, [
      { coordinate: follower, factor: 1 },
      { coordinate: leader, factor: { operator: "*", left: -1, right: -0.5 } },
    ]);
    assert.deepEqual(law.range, { least: 15, most: 15 });
  }],
  ["AC12:Drive.gear", "Coupling", "gear", "default", () => {
    assert.deepEqual(Coupling.gear(pair, 12, 36).terms.map(({ factor, count }) => [factor, count]), [[36, true], [12, true]]);
  }],
  ["AC12:Drive.crank", "Coupling", "crank", "default", () => {
    assert.deepEqual(Coupling.crank(pair, { crank: 0.04, rod: 0.12 }), { id, type: "rod", crank: 0.04, rod: 0.12, leader, follower });
  }],
  ["AC12:Drive.swing", "Coupling", "swing", "default", () => {
    assert.deepEqual(Coupling.swing(pair, link), { type: "linkage", id, leader, follower, ...link });
  }],
  ["AC12:Drive.cam", "Coupling", "cam", "default", () => {
    assert.deepEqual(Coupling.cam(pair, rows), { type: "table", id, leader, follower, rows, repeats: true, closed: true });
  }],
  ["AC12:Drive.step", "Coupling", "step", "default", () => {
    assert.deepEqual(Coupling.step(pair, 45, { toward: "smaller", pitch: 60 }).oneWay, { toward: "smaller", pitch: 60 });
  }],
  ["AC12:Drive.catchAtHome", "Coupling", "channel", "default", () => {
    assert.deepEqual(Coupling.channel({ id, unit: "share", range: null, rest: 0 }), { id, unit: "share", range: null, rest: 0 });
  }],
  ["AC12:Drive.brake", "Coupling", "brake", "default", () => {
    assert.deepEqual(Coupling.brake(pair, { least: 0, most: 0 }).locked, follower);
  }],
  ["AC12:Drive.pin", "Coupling", "pin", "default", () => {
    assert.deepEqual(Coupling.pin(id, "ear", "eye", { turnY: { type: "open" } }), { type: "loop", id, a: "ear", b: "eye", hold: { turnY: { type: "open" } } });
  }],
] as const;
