import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stateProblem } from "../pose-solve/stateProblem";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { measureStatement } from "./measureStatement";
import { createGroundReuse } from "./createGroundReuse";

test("pose questions share a kept sweep only for the same pose and frame list", () => {
  const start = atMoment("start");
  const last = atMoment("last");
  const during = spanOf(start, last);
  const stated = stateBodies({
    bodies: ["cart", "load"].map((id) => ({
      rig: createBlockRig({ id, mass: 1, half: { x: 0.1, y: 0.2, z: 0.3 }, sites: [] }),
    })),
    statements: [
      { type: "relation", id: "pin", during, a: TRIAL_WORLD, b: onBody("cart"), meet: "frames",
        hold: { x: { type: "kept", at: start }, y: { type: "held", value: {
          keys: [{ at: start, value: 0, rate: 1 }, { at: last, value: 1, rate: 1 }],
        } } } },
      { type: "relation", id: "carry", during, a: onBody("cart"), b: onBody("load"), meet: "frames", lead: 1 },
    ],
  });
  const pin = stated.numbers.get("pin")!;
  const carry = stated.numbers.get("carry")!;
  const moment = stated.staging.statements[pin]!.from;
  let reads = 0;
  const counted = (): IAutoMovieResolvedPose => ({
    get bodies() {
      ++reads;
      return stated.pose.bodies;
    },
  });
  const reuse = createGroundReuse();
  const request = askPose(stated);
  const read = (pose: IAutoMovieResolvedPose, number: number, second: number, side: "left" | "right") => {
    const props = {
      ...request, second, side, kept: [{ moment, pose }],
      part: { ...request.part, statements: Int32Array.of(number) },
    };
    const prepared = stateProblem(props, undefined, reuse);
    const fresh = stateProblem({ ...props, kept: [{ moment, pose: stated.pose }] });
    assert.deepEqual(prepared.ground.asks, fresh.ground.asks);
    assert.deepEqual(prepared.ground.placing.relations, fresh.ground.placing.relations);
    assert.deepEqual(prepared.findings, fresh.findings);
    const links = prepared.ground.kept.get(moment)!.placing.links;
    assert.deepEqual(links, fresh.ground.kept.get(moment)!.placing.links);
    return links;
  };
  const pose = counted();
  const links = read(pose, pin, 0, "right");
  const once = reads;
  assert.ok(once > 0);
  assert.equal(read(pose, pin, 1, "left"), links);
  assert.equal(read(pose, pin, 1, "right"), links);
  assert.equal(reads, once);
  assert.notEqual(read(counted(), pin, 1, "left"), links);
  assert.ok(reads > once);
  const before = reads;
  const other = read(pose, carry, 0.5, "right");
  assert.ok(reads > before);
  assert.ok(other[1]);
  assert.equal(links[1], null);
});

describe("measureStatement prepares only the requested poses and relations", (): void => {
  const read = (id: string, second: number, side: "left" | "right") => {
    const start = atMoment("start");
    const during = spanOf(start, atMoment("last"));
    const { staging, seconds, pose, numbers, unknowns } = stateBodies({
      bodies: ["cart", "load"].map((body, index) => ({
        rig: createBlockRig({ id: body, mass: 1, half: { x: 0.1, y: 0.2, z: 0.3 }, sites: [] }),
        place: { ...TRIAL_ORIGIN, position: { x: 2 + 4 * index, y: 0, z: 0 } },
      })),
      statements: [
        { type: "relation", id: "carry", during, a: onBody("cart"), b: onBody("load"), meet: "frames", lead: 1 },
        { type: "relation", id: "pin", during, a: TRIAL_WORLD, b: onBody("cart"), meet: "frames",
          hold: { x: { type: "kept", at: start } } },
        goalOnPlace("centre", atMoment("last"), {
          type: "held", at: start, frame: { type: "mass", bodies: ["cart"] },
        }, TRIAL_ORIGIN.position),
      ],
    });
    const work = { relations: 0, kept: 0, current: 0 };
    const counted = (which: "kept" | "current"): IAutoMovieResolvedPose => ({
      get bodies() {
        ++work[which];
        return pose.bodies;
      },
    });
    const measured = measureStatement({
      staging: {
        ...staging,
        statements: staging.statements.map((one, index) => index !== numbers.get("carry") ? one : {
          ...one,
          get statement(): IAutoMovieResolvedStatement["statement"] {
            ++work.relations;
            return one.statement;
          },
        }),
      },
      statement: numbers.get(id)!, second, side, seconds, unknowns, pose: counted("current"),
      kept: [{ moment: staging.statements[numbers.get("pin")!]!.from, pose: counted("kept") }],
      ways: [], moved: [], solids: null, bases: null,
    });
    const value = acceptStaged(measured);
    assert.deepEqual(measured.warnings ?? [], []);
    return { ...value, work };
  };

  test("a direction kept from this instant needs only the current sweep", (): void => {
    const begin = read("pin", 0, "right");
    const later = read("pin", 1, "left");
    assert.deepEqual(begin.rows.map(({ part }) => part), ["y", "z", "turnX", "turnY", "turnZ"]);
    near(later.rows[0]!.least, 2, 1e-12, "kept x");
    near(later.derivative[0]!, 1, 1e-12, "cart shift");
    assert.equal(later.drift, null);
    assert.ok(later.work.kept > 0 && begin.work.current > 0);
    assert.deepEqual([begin.work.kept, begin.work.relations, later.work.relations], [0, 0, 0]);
  });

  test("a held mass uses the carrying relation on its own side of the seam", (): void => {
    const right = read("centre", 1, "right");
    const left = read("centre", 1, "left");
    near(right.rows[0]!.value, 4, 1e-12, "carried at the beginning");
    near(left.rows[0]!.value, 2, 1e-12, "alone before the beginning");
    // One declaration scan serves the current and the kept mass at each side.
    assert.deepEqual([right.work.relations, left.work.relations], [1, 1]);
  });

  test("what nobody may move drifts as fast as its columns tell, and gets none of them", (): void => {
    const turned = { position: { x: 0.4, y: -0.2, z: 0.1 }, rotation: { x: 0, y: 0.6, z: 0, w: 0.8 } };
    const { staging, seconds, pose: still, numbers, unknowns } = stateBodies({
      bodies: [
        { rig: drawChain("arm", [{ length: 0.5 }, { length: 0.3, direction: { x: 0, y: 0.6, z: 0.8 } }, {
          length: 0.2,
          motion: { type: "axes", axes: [{ id: "out", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: 0 }] },
        }]) },
        { rig: drawChain("crane", [{ length: 4, direction: { x: 0, y: 1, z: 0 } }, { length: 6 }]), place: turned },
      ],
      statements: [{ type: "relation", id: "meet", during: spanOf(atMoment("start"), atMoment("last")), a: onBody("crane", "tip"), b: onBody("arm", "tip"), meet: "frames" }],
    });
    const moved: IAutoMovieResolvedPose = {
      bodies: still.bodies.map((one, body) => ({
        ...one,
        values: body === 0 ? Float64Array.of(30, -50, 0.1) : Float64Array.of(-20, 15),
        rates: body === 0 ? Float64Array.of(40, -70, 0.6) : Float64Array.of(5, -9),
        velocity: { linear: { x: 0.3 - body, y: 0.2, z: -0.1 }, angular: { x: 12, y: -7 * body, z: 25 } },
      })),
    };
    const measured = (pose: IAutoMovieResolvedPose, asked: typeof unknowns) => acceptStaged(measureStatement({
      staging, statement: numbers.get("meet")!, second: 0.5, side: "right", seconds, unknowns: asked, pose,
      kept: [], ways: [], moved: [], solids: null, bases: null,
    }));
    const alone = measured(moved, []);
    const free = measured(moved, unknowns);
    const speeds: readonly number[] = moved.bodies.flatMap(({ velocity, rates }) => [
      ...[velocity!.linear, velocity!.angular].flatMap(({ x, y, z }) => [x, y, z]), ...rates!,
    ]);
    assert.equal(alone.rows.length, 6);
    assert.equal(alone.derivative.length, 0);
    assert.equal(free.derivative.length, 6 * speeds.length);
    for (let row: number = 0; row < 6; ++row)
      near(alone.drift![row]!, speeds.reduce((sum, speed, column) => sum + free.derivative[speeds.length * row + column]! * speed, 0), 1e-11, `row ${row}`);
    // One body that may move leaves the drift of the other one as it is.
    const half = measured(moved, unknowns.slice(0, 1));
    const own: number = 6 + moved.bodies[0]!.rates!.length;
    assert.equal(half.derivative.length, 6 * own);
    for (let row: number = 0; row < 6; ++row)
      near(half.drift![row]!, speeds.slice(own).reduce((sum, speed, column) => sum + free.derivative[speeds.length * row + own + column]! * speed, 0), 1e-11, `row ${row} beside an unknown`);

    // A link that came off moves by itself, whatever carried it does.
    const off = { linear: { x: 0, y: -3, z: 0 }, angular: { x: 0, y: 0, z: 0 } };
    const base = { ...TRIAL_ORIGIN, position: { x: 1, y: 2, z: 3 } };
    const parted = measured({ bodies: [
      { ...moved.bodies[0]!, parted: [{ link: 3, frame: base, velocity: off }] },
      { ...still.bodies[1]!, root: TRIAL_ORIGIN, values: Float64Array.of(0, 0), rates: Float64Array.of(0, 0), velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } } },
    ] }, []);
    near(parted.drift![1]!, -3, 1e-12, "a falling link");
  });

  test("a clock statement asks for no sweep", (): void => {
    const { rows, derivative, drift, work } = read("last", 1, "left");
    assert.deepEqual(rows, []);
    assert.equal(derivative.length, 0);
    assert.equal(drift?.length, 0);
    assert.deepEqual(work, { relations: 0, kept: 0, current: 0 });
  });
});
