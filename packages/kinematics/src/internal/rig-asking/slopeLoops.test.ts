import type { IAutoMovieDirections, IAutoMovieResolvedRig, IAutoMovieRigJoint } from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { sweepFrames } from "../tree-sweep/sweepFrames";
import type { IPlacedBox } from "./IPlacedBox";
import type { IRelationTask } from "./IRelationTask";
import type { IRigBox } from "./IRigBox";
import { closeLoops } from "./closeLoops";
import { groupPairs } from "./groupPairs";
import { measureLoop } from "./measureLoop";
import { proveGroup } from "./proveGroup";
import { readBoxValues } from "./readBoxValues";
import { slopeLoops } from "./slopeLoops";
import { spreadCoordinates } from "./spreadCoordinates";

const ORIGIN = { x: 0, y: 0, z: 0 } as const;
const LEVEL = { x: 0, y: 0, z: 0, w: 1 } as const;

/** Change of each parameter that moves the parts by one small length, as a proof states it. */
const RESOLUTION = Float64Array.of(0.01, 0.01, 0.0001);

/**
 * A crank of 5 cm with a rod of 15 cm on it, a slide that its end is pinned to, and a cam on the slide
 * that turns twice as far as the crank. The pin holds the place and the turn against the cam.
 */
function drive(): { readonly box: IRigBox; readonly loops: ReturnType<typeof measureLoop>; readonly place: (at: Float64Array) => IPlacedBox } {
  const hinge = (id: string, parent: string, x: number, motion: "turn" | "slide"): IAutoMovieRigJoint => ({
    id, parent, child: `${id}-link`, frame: { position: { x, y: 0, z: 0 }, rotation: LEVEL },
    motion: { type: "axes", axes: [{ id: "only", motion, direction: motion === "turn" ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
  });
  const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
    rig: {
      type: "rig", id: "drive",
      links: ["bed", "crank-link", "rod-link", "slide-link", "cam-link"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [hinge("crank", "bed", 0, "turn"), hinge("rod", "crank-link", 0.05, "turn"), hinge("slide", "bed", 0, "slide"), hinge("cam", "slide-link", 0, "turn")],
    },
  }));
  const numberOf = (id: string): number => rig.coordinates.findIndex(({ of }) => of === id);
  const [crank, rod, slide, cam] = ["crank", "rod", "slide", "cam"].map(numberOf) as [number, number, number, number];
  const box: IRigBox = {
    rig, parameters: [crank, rod, slide], domain: [{ from: -180, to: 180 }, { from: -180, to: 180 }, { from: 0, to: 0.3 }],
    ranges: rig.coordinates.map(() => ({ least: -Infinity, most: Infinity })), still: new Float64Array(rig.coordinates.length), steepest: [[2]],
    coordinates: {
      counted: [crank, rod, slide, cam], free: [crank, rod, slide], sums: [], loops: [], untold: null,
      rules: [{ coordinate: cam, leaders: [crank], alone: true, coupling: { type: "table", leader: crank, follower: cam, rows: Float64Array.of(-180, -360, 180, 360) } }],
    },
  };
  const hold: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "bounded", least: -200, most: -40 } };
  const linkOf = (id: string): number => rig.links.findIndex((link) => link.id === id);
  const loops = [hold, { x: { type: "open" }, y: { type: "open" }, z: { type: "open" } } as const].flatMap((held) => measureLoop(rig, {
    type: "loop", hold: held,
    a: { link: linkOf("cam-link"), transform: { position: ORIGIN, rotation: LEVEL } },
    b: { link: linkOf("rod-link"), transform: { position: { x: 0.15, y: 0, z: 0 }, rotation: LEVEL } },
  } as IAutoMovieResolvedRig.ILoop, spreadCoordinates(box, Float64Array.of(-180, -180, 0), Float64Array.of(180, 180, 0.3))));
  return {
    box, loops,
    place: (at) => {
      const values: Float64Array = readBoxValues(box, at);
      return { values, swept: sweepFrames(rig, { body: 0, root: { position: ORIGIN, rotation: LEVEL }, values, velocity: null, rates: null }, null, false) };
    },
  };
}

test("the slopes from one pose are those between two poses beside it", (): void => {
  const { box, loops, place } = drive();
  const at: Float64Array = Float64Array.of(35, 20, 0.12);
  const slopes = slopeLoops(loops, box, place(at), RESOLUTION);
  const missOf = (point: Float64Array): readonly number[] => loops.flatMap(({ miss }) => miss(place(point).swept.frames));
  for (const [index, slope] of slopes.entries()) {
    const [before, after] = [-1, 1].map((side) => missOf(at.map((value, k) => k === index ? value + side * RESOLUTION[k]! : value)));
    assert.ok(slope.some((value) => value !== 0), `parameter ${index} moves the loop`);
    slope.forEach((value, row) => {
      const between: number = (after![row]! - before![row]!) / 2;
      assert.ok(Math.abs(value - between) <= 1e-6 * RESOLUTION[2]!, `parameter ${index}, row ${row}: ${value} is not ${between}`);
    });
  }
});

test("a loop is closed with one pose for its start and one for each step", (): void => {
  const { box, loops, place } = drive();
  const [pin] = loops;
  const start: Float64Array = Float64Array.of(35, 20, 0.12);
  let placed: number = 0;
  let nearest: number = Infinity;
  const steps: number[] = [];
  const end: Float64Array = closeLoops([pin!], box, (at) => {
    ++placed;
    const pose: IPlacedBox = place(at);
    nearest = pin!.read(pose.swept.frames);
    steps.push(nearest);
    return pose;
  }, RESOLUTION, start, 1e-9);
  assert.ok(pin!.read(place(end).swept.frames) <= 1e-9, JSON.stringify(steps));
  // Newton doubles the digits, so from centimetres to 1e-9 m it takes few steps.
  assert.ok(placed <= 7, `${placed} poses: ${JSON.stringify(steps)}`);
});

/** All the measured patches ride the same two links. */
function relationTask(rig: IAutoMovieResolvedRig, count: number): IRelationTask {
  const bodies = AutoMoviePhysicsClearancePreparing.prepare({
    links: rig.links.map(({ parent }) => ({ parent, line: null, solids: [] })),
  });
  assert.ok(bodies.success);
  const ball = { centre: ORIGIN, radius: 0.1 };
  const a = rig.links.findIndex(({ id }) => id === "crank-link");
  const b = rig.links.findIndex(({ id }) => id === "cam-link");
  return {
    rig, bodies: bodies.value, numbers: new Map(),
    ranges: rig.coordinates.map(() => ({ least: -1, most: 1 })),
    ask: {
      id: "clear", missing: null, tolerance: 0.001,
      pairs: Array.from({ length: count }, (_, index) => ({
        type: "measured", gap: 0, drawn: 0,
        a: { link: a, name: "patch" + index, drawn: 0, solids: [] },
        b: { link: b, name: "base", drawn: 0, solids: [] },
        measure: { a, b, ballA: ball, ballB: ball, read: () => 10 },
      })),
    },
  };
}

test.each([16, 32])("ties between two links are traced once for %i patches", (count) => {
  const { rig, coordinates } = drive().box;
  const couplings = coordinates.rules.map(({ coupling }) => coupling);
  let walks = 0;
  const task = relationTask({ ...rig, get couplings() { ++walks; return couplings; } }, count);
  const groups = groupPairs(task, []);
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0]!.pairs, task.ask.pairs);
  assert.equal(groups[0]!.coordinates.rules.length, 1);
  assert.equal(walks, 1);
});

test.each([2, 3])("a proof spreads each box once with %i moving parameters", (count) => {
  const { box } = drive();
  let reads = 0;
  const moving: IRigBox = {
    ...box, parameters: box.parameters.slice(0, count), domain: box.domain.slice(0, count),
    get still() { ++reads; return box.still; },
  };
  const task = relationTask(box.rig, 1);
  const answer = proveGroup(task, { box: moving, coordinates: moving.coordinates, pairs: task.ask.pairs }, moving, 0.001, 20, []);
  assert.equal(answer.placed, 1);
  assert.equal(answer.findings.length, 1);
  // One spread of the whole box, resolution, placement, point exclusion,
  // and both half intervals of each parameter.
  assert.equal(reads, 4 + 2 * count);
});
