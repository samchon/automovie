import type {
  IAutoMovieEnvironmentCollisionShape, IAutoMovieHeightRule, IAutoMoviePhysicalShape, IAutoMovieRouteError, IAutoMovieRoutePlan,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { watchMath } from "../test/watchMath";
import { planRoute } from "./planRoute";
import { prepareRouteBody } from "./prepareRouteBody";
import { prepareRouteGround } from "./prepareRouteGround";
import { prepareRouteLegs } from "./prepareRouteLegs";
import { prepareRouteRoom } from "./prepareRouteRoom";

type Shape = IAutoMovieEnvironmentCollisionShape;
type Range = readonly [number, number];

const STILL = { x: 0, y: 0, z: 0, w: 1 };

const shape = (id: string, x: Range, y: Range, z: Range, position: IAutoMovieVector3, geometry: Shape["geometry"]): Shape => ({
  id, entryId: id, partId: null, anchored: true, material: null, frame: { position, rotation: STILL }, geometry,
  bounds: { min: { x: x[0], y: y[0], z: z[0] }, max: { x: x[1], y: y[1], z: z[1] } },
});
const solid = (id: string, x: Range, y: Range, z: Range): Shape => shape(id, x, y, z,
  { x: (x[0] + x[1]) / 2, y: (y[0] + y[1]) / 2, z: (z[0] + z[1]) / 2 },
  { kind: "box", halfExtents: { x: (x[1] - x[0]) / 2, y: (y[1] - y[0]) / 2, z: (z[1] - z[0]) / 2 } });
const floor = (id: string, x: Range, z: Range, rule: IAutoMovieHeightRule = { kind: "constant", value: 0 }): Shape =>
  shape(id, x, [-1, 1], z, { x: 0, y: 0, z: 0 }, {
    kind: "ground", spaceId: "place", surfaceId: id, key: id, rule, holes: [],
    boundary: [{ x: x[0], z: z[0] }, { x: x[0], z: z[1] }, { x: x[1], z: z[1] }, { x: x[1], z: z[0] }],
  });
const box = (x: number, y: number, z: number, height: number): IAutoMoviePhysicalShape => ({
  id: "box", material: "", kind: "box", halfExtents: { x, y, z }, transform: { position: { x: 0, y: height, z: 0 }, rotation: STILL },
});
const wheels = (x: number, z: number): IAutoMovieRoutePlan.IBody["contacts"] =>
  [{ x, z }, { x: -x, z }, { x, z: -z }, { x: -x, z: -z }];

/** Round, 0.6 m wide and 1.7 m tall. */
const walker: IAutoMovieRoutePlan.IBody = {
  shapes: [{ id: "body", material: "", kind: "capsule", radius: 0.3, halfLength: 0.55,
    transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: STILL } }],
  contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0.5, step: 0.2, gap: 0.5,
};

function found(props: IAutoMovieRoutePlan.IProps): IAutoMovieRoutePlan.IRoute {
  const result = planRoute(props);
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
}
function refused(props: IAutoMovieRoutePlan.IProps): IAutoMovieRouteError {
  const result = planRoute(props);
  assert.ok(!result.success);
  assert.equal(result.errors.length, 1);
  return result.errors[0]!;
}
/** The part of a refused way that can be gone, whose pieces follow each other from the start. */
function reached(props: IAutoMovieRoutePlan.IProps): IAutoMovieRoutePlan.IRoute {
  const result = planRoute(props);
  assert.ok(!result.success && result.value !== null);
  let { x, z } = props.from.position;
  for (const { from, to } of result.value.pieces) {
    assert.ok(Math.hypot(from.position.x - x, from.position.z - z) <= 1e-9);
    ({ x, z } = to.position);
  }
  assert.ok(result.value.clearance >= (props.clearance ?? 0) - 1e-9);
  return result.value;
}
const near = (actual: number | null, expected: number, tolerance: number = 1e-8): void =>
  assert.ok(actual !== null && Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);

describe("planRoute", () => {
  const door = (width: number): Shape[] => [
    floor("floor", [-3, 3], [-3, 3]),
    solid("left", [-3, -width / 2], [0, 2.5], [-0.05, 0.05]),
    solid("right", [width / 2, 3], [0, 2.5], [-0.05, 0.05]),
  ];
  const through = (width: number): IAutoMovieRoutePlan.IProps => ({
    scene: door(width), body: walker, spacing: 0.1, most: 20_000,
    from: { position: { x: 0.02, y: 0, z: -2 } }, to: { position: { x: 1, y: 0, z: 2 } },
  });

  it("measures a winning direct route once without trying tied neighbours", () => {
    for (const n of [8, 16]) {
      let reads: number = 0;
      const length: number = n / 4;
      const request: IAutoMovieRoutePlan.IProps = {
        scene: [floor("yard", [-1, 1], [-1, 5], {
          kind: "constant",
          get value(): number {
            ++reads;
            return 0;
          },
        })],
        body: walker, spacing: 0.25, most: n,
        from: { position: { x: 0, y: 0, z: 0 } },
        to: { position: { x: 0, y: 0, z: length } },
      };
      const route = found(request);
      assert.equal(route.length, length);
      assert.equal(route.clearance, 0.25);
      assert.equal(route.pieces.length, 1);
      assert.deepEqual(route.pieces[0]!.to.position, { x: 0, y: 0, z: length });
      // Two stands, one grid eligibility check, a trial doubling its
      // sight at each reading, and the final two readings per spacing.
      const bound: number = 3 + (32 - Math.clz32(2 * n - 1)) + 2 * n;
      assert.ok(reads <= bound, `${reads} height reads for ${n} spacings`);
      reads = 0;
      const turned = found({
        ...request,
        from: { ...request.from, heading: -90 },
        to: { ...request.to, heading: 180 },
      });
      assert.deepEqual(turned.pieces.map(({ turn }) => turn), [90, 0, 180]);
      assert.deepEqual(turned.pieces[1], route.pieces[0]);
      const last = turned.pieces[2]!.to;
      assert.equal(last.heading, 180);
      near(rotateVector(last.rotation, { x: 0, y: 0, z: 1 }).z, -1);
      assert.ok(reads <= bound, `${reads} height reads with turns`);
    }
  });

  it("reads rectangular interiors without revisiting the ring and still checks holes and rims", () => {
    const yard: Shape = floor("yard", [-2, 2], [-2, 2]);
    assert.ok(yard.geometry.kind === "ground");
    const holes = [[{ x: 0, z: 0 }, { x: 0, z: 1 }, { x: 1, z: 1 }, { x: 1, z: 0 }]];
    for (const n of [16, 32]) {
      let reads: number = 0;
      const boundary = yard.geometry.boundary.map(({ x, z }) => ({
        get x(): number { ++reads; return x; },
        z,
      }));
      const ground = prepareRouteGround([{ ...yard, geometry: { ...yard.geometry, boundary, holes } }]);
      reads = 0;
      for (let i: number = 0; i < n; ++i)
        assert.equal(ground.foot(-1, i / n, 0, 0)?.height, 0);
      assert.equal(reads, 0);
      assert.equal(ground.foot(0.5, 0.5, 0, 0), null);
      assert.equal(ground.foot(0, 0.5, 0, 0)?.height, 0);
      assert.equal(ground.foot(2 + 1e-12, 0, 0, 0)?.height, 0);
      assert.equal(ground.foot(2 + 3e-12, 0, 0, 0), null);
      reads = 0;
      const skew = prepareRouteGround([{ ...yard, geometry: {
        ...yard.geometry, boundary: [...boundary.slice(0, 2), { x: 1, z: 2 }, boundary[3]!],
      } }]);
      assert.ok(reads > 0);
      reads = 0;
      assert.equal(skew.foot(1.75, 1, 0, 0), null);
      // The prepared edge from (2, -2) to (1, 2) bears weight along its whole length.
      for (let i: number = 0; i < n; ++i) {
        const z: number = i / n;
        const edge: number = 1.5 - z / 4;
        assert.equal(skew.foot(edge - 0.25, z, 0, 0)?.height, 0);
        assert.equal(skew.foot(edge, z, 0, 0)?.height, 0);
        assert.equal(skew.foot(edge + 0.25, z, 0, 0), null);
      }
      assert.equal(reads, 0);
    }
  });

  it("takes a round body of radius 0.3 m through a door of 0.7 m without a touch", () => {
    const route = found(through(0.7));
    const last = route.pieces[route.pieces.length - 1]!.to.position;
    near(last.x, 1);
    near(last.z, 2);
    // The door leaves 5 cm on each side and lies off the straight line.
    assert.ok(route.clearance >= -1e-9 && route.clearance <= 0.05 + 1e-9);
    assert.ok(route.length > Math.hypot(0.98, 4) && route.length < Math.hypot(0.98, 4) + 0.5);
    let end = { x: 0.02, y: 0, z: -2 };
    for (const { from, to, length } of route.pieces) {
      assert.ok(Math.hypot(from.position.x - end.x, from.position.z - end.z) <= 1e-9);
      near(length, Math.hypot(to.position.x - from.position.x, to.position.z - from.position.z));
      end = to.position;
      for (let i = 0; i <= 200; ++i) {
        const x = from.position.x + (to.position.x - from.position.x) * i / 200;
        const z = from.position.z + (to.position.z - from.position.z) * i / 200;
        // Distance on the plan to the nearer of both walls.
        const wall = Math.hypot(Math.max(0, 0.35 - Math.abs(x)), Math.max(0, Math.abs(z) - 0.05));
        assert.ok(wall >= 0.3 - 1e-3, `${wall} at ${x}, ${z}`);
      }
    }
  });

  it("names the door of 0.55 m with the 0.05 m that it lacks", () => {
    const error = refused(through(0.55));
    assert.equal(error.kind, "blocked");
    assert.equal(error.limit, "room");
    near(error.measured, 0.55);
    near(error.bound, 0.6);
    assert.ok(Math.abs(error.place.position.z) <= 0.05 + 1e-3 && Math.abs(error.place.position.x) < 0.1);
    assert.ok(error.solid === "left" || error.solid === "right");
  });

  it("asks what a closed door lacks without going again where no limit stopped it", () => {
    // The trial of a move counts once how many readings, half a spacing apart, its way takes.
    const trials = (most: number, kind: IAutoMovieRouteError["kind"]): number =>
      watchMath("ceil", () => assert.equal(refused({ ...through(0.55), most }).kind, kind))
        .filter(([readings]) => [2, 2 * Math.SQRT2].some((move) => Math.abs(readings! - move) < 1e-9)).length;
    // The body stands at 60 by 27 places before the wall, at x = -2.98 to 2.92 and z = -3 to -0.4, and at
    // x = 0.02 and x = -0.08 in the mouth of the door. One place less ends the first search, and no second follows.
    const places: number = 60 * 27 + 2;
    // Of the eight moves from each place of a rectangle 6 * (60 + 27) - 4 leave it. The two places in the mouth
    // take up six of these and have four each that leave them as well.
    const stopped: number = 6 * (60 + 27) - 4 - 6 + 8;
    // The last place is a corner of the floor. One of its eight moves goes along the edge to a place that is
    // closed, which needs no trial. The other two of these begin on the edge itself, where the ground may break off.
    const last: number = 8 - 1;
    const first: number = trials(places - 1, "unfinished");
    // The second search tries what a limit stopped, each move once, before it comes to another place.
    assert.equal(trials(places, "blocked") - first, last + stopped);
    // Two places have one way between them. It is tried from the one that is closed first, and from an edge again.
    assert.ok(first <= 4 * places + stopped + 3 * 60, `${first} trials for ${places} places`);
  });

  it("goes through a door that is open at the second it leaves", () => {
    const leaf: IAutoMovieRoutePlan.IStanding = { ...solid("leaf", [-0.35, 0.35], [0, 2.5], [-0.05, 0.05]), until: 3 };
    const at = (second?: number): IAutoMovieRoutePlan.IProps => ({
      ...through(0.7), scene: [...door(0.7), leaf], ...(second === undefined ? {} : { at: second }),
    });
    assert.equal(refused(at()).kind, "blocked");
    assert.equal(refused(at(2.9)).kind, "blocked");
    assert.deepEqual(found(at(3)), found(through(0.7)));
    // The same leaf closes the door again from its first second on.
    const closing = (second: number) => ({ ...at(second), scene: [...door(0.7), { ...leaf, from: 5, until: 8 }] });
    found(closing(4.9));
    assert.equal(refused(closing(5)).kind, "blocked");
    found(closing(8));
  });

  it("keeps the way to the reachable place nearest to a refused goal", () => {
    // The wall stops the body 0.35 m before its middle, 2.35 m from the goal.
    const wall = reached(through(0.55));
    const { x, z } = wall.pieces[wall.pieces.length - 1]!.to.position;
    assert.ok(z <= -0.35 + 1e-6 && Math.hypot(1 - x, 2 - z) <= 2.35 + 0.15, `${x}, ${z}`);
    // A goal off the floor: its nearest ground lies 2 m from it.
    const outside = reached({ ...through(0.7), to: { position: { x: 5, y: 0, z: 0 } } });
    assert.ok(outside.pieces[outside.pieces.length - 1]!.to.position.x >= 2.8);
    // Nothing is nearer than the start.
    assert.deepEqual(reached({ ...through(0.7), most: 1 }).pieces, []);
  });

  it("goes against no ground of one way, and around it where it can", () => {
    const lane = (id: string, x: Range, onward: number): Shape => {
      const ground = floor(id, x, [-3, 3]);
      assert.ok(ground.geometry.kind === "ground");
      return { ...ground, geometry: { ...ground.geometry, onward: { x: 0, z: onward } } };
    };
    const go = (scene: readonly Shape[], from: number, to: number): IAutoMovieRoutePlan.IProps => ({
      scene, body: walker, spacing: 0.2, most: 20_000,
      from: { position: { x: -1, y: 0, z: from } }, to: { position: { x: -1, y: 0, z: to } },
    });
    const single: Shape[] = [lane("up", [-2, 0], 2)];
    near(found(go(single, -2, 2)).length, 4);
    const error = refused(go(single, 2, -2));
    assert.equal(error.kind, "blocked");
    assert.equal(error.limit, "direction");
    assert.equal(error.bound, 90);
    assert.ok(error.measured! > 90 && error.measured! <= 180);
    // It crosses straight to the other lane, goes back there and crosses again.
    const { length } = found(go([...single, lane("down", [0, 2], -1)], 2, -2));
    assert.ok(length >= 6 - 1e-6 && length <= 6.8 + 1e-6, String(length));
  });

  it("asks for its clearance on both sides of a door", () => {
    const error = refused({ ...through(0.7), clearance: 0.1 });
    near(error.measured, 0.7);
    near(error.bound, 0.8);
  });

  it("gives one answer to one question", () => {
    assert.deepEqual(planRoute(through(0.7)), planRoute(through(0.7)));
  });

  // Two corridors of 1 m meet in a corner. The walls are thicker than any load is
  // long, so no way through or behind them needs less room than the corner.
  const corridor: Shape[] = [
    floor("floor", [0, 6], [0, 6]),
    solid("block", [1, 11], [0, 2.5], [-5, 5]),
    solid("left", [-5, 0], [0, 2.5], [-5, 11]),
    solid("top", [0, 11], [0, 2.5], [6, 11]),
  ];
  const carried = (length: number): IAutoMovieRoutePlan.IProps => ({
    scene: corridor, spacing: 0.2, most: 100_000,
    body: { ...walker, shapes: [box(0.05, 0.05, length / 2, 1)], turning: { radius: 0, courses: [0, 90, 180, 270] } },
    from: { position: { x: 0.5, y: 0, z: 2.5 } }, to: { position: { x: 3.5, y: 0, z: 5.5 }, heading: 90 },
  });

  it("carries 2 m around a corner of two corridors of 1 m", () => {
    // A bar 0.1 m wide passes up to a length of 2 √2 - 0.2 = 2.63 m.
    const route = found(carried(2));
    near(route.pieces[route.pieces.length - 1]!.to.heading, 90);
  });

  it("names the corner that a load of 4 m cannot turn in", () => {
    const error = refused(carried(4));
    assert.equal(error.kind, "blocked");
    assert.equal(error.limit, "room");
    assert.ok(error.measured! < error.bound);
    const { x, z } = error.place.position;
    assert.ok(Math.hypot(x - 1, z - 5) <= 2.1, `${x}, ${z}`);
  }, 60_000);

  it("turns a horse of 2.4 m in no corridor of 1 m, but in a yard at its end", () => {
    const corridorTo = (...end: Shape[]): IAutoMovieRoutePlan.IProps => ({
      scene: [
        floor("floor", [-6, 6], [-8, 8]), solid("back", [-7, 7], [0, 2.5], [-9, -4]),
        solid("left", [-7, -0.5], [0, 2.5], [-9, 0]), solid("right", [0.5, 7], [0, 2.5], [-9, 0]), ...end,
      ],
      spacing: 0.2, most: 100_000,
      body: { shapes: [box(0.3, 0.4, 1.2, 1.2)], contacts: wheels(0.2, 0.6),
        turning: { radius: 0, courses: [0, 180] }, slope: 0.5, step: 0.3, gap: 0.3 },
      from: { position: { x: 0, y: 0, z: -2 } }, to: { position: { x: 0, y: 0, z: -2 }, heading: 180 },
    });
    // It stands there facing either way, and only the turn between them lacks room.
    const error = refused(corridorTo(solid("shut", [-7, 7], [0, 2.5], [0, 5])));
    assert.equal(error.kind, "blocked");
    assert.equal(error.limit, "room");
    assert.ok(error.measured! < error.bound);
    // A yard of 3.2 m by 3 m holds the circle of its diagonal, 2.47 m wide.
    const route = found(corridorTo(solid("west", [-7, -1.6], [0, 2.5], [0, 8]), solid("east", [1.6, 7], [0, 2.5], [0, 8]),
      solid("far", [-7, 7], [0, 2.5], [3, 8])));
    near(route.pieces[route.pieces.length - 1]!.to.heading, 180);
    // Across the corridor's end it is 0.6 m deep, so its middle is at least 0.3 m past the end.
    assert.ok(route.length >= 2 * (2 + 0.3) - 0.01, String(route.length));
  }, 60_000);

  it("skips proven level ground in the relaxed search and measures the full final way", () => {
    let reads: number = 0;
    const scene: Shape[] = [floor("yard", [-1, 1], [-1, 2], {
      kind: "constant",
      get value(): number {
        ++reads;
        return 0;
      },
    })];
    const ground = prepareRouteGround(scene);
    const body = prepareRouteBody(walker, ground, 1);
    const room = prepareRouteRoom(scene, body, walker);
    const from = body.settle({ x: 0, z: 0, heading: 0 }, 0);
    const stations: number[] = [];
    const leg = prepareRouteLegs({
      ...body,
      carry(previous, pose, course, turn) {
        stations.push(pose.z);
        return body.carry(previous, pose, course, turn);
      },
    }, ground, room, 0, 1, 1 / 64, 0);
    const piece = { course: 0, turn: 0, length: 1 };

    reads = 0;
    const trial = leg(from, piece, Infinity);
    assert.ok(trial !== null && trial.breach === null);
    near(trial.to.pose.z, 1);
    assert.ok(reads <= 2);
    assert.ok(stations.length > 0 && stations.length <= 2);
    assert.equal(stations.at(-1), 1);
    stations.length = 0;
    reads = 0;
    const measured = leg(from, piece, Infinity, false);
    assert.deepEqual(measured?.to, trial.to);
    // The constant height is prepared once. Count actual transported poses
    // at half-gap spacing, independently of how the floor stores its height.
    assert.equal(reads, 0);
    assert.deepEqual(stations, Array.from({ length: 128 }, (_, i) => (i + 1) / 128));
  });

  it("answers a horse, a wheelchair and a cart apart on one way", () => {
    // A rise of 0.1 m, and then a gate of 0.9 m.
    const scene: Shape[] = [
      floor("low", [-2, 2], [-5, 0]), floor("high", [-2, 2], [0, 5], { kind: "constant", value: 0.1 }),
      solid("left", [-2, -0.45], [0.1, 2.5], [1, 1.2]), solid("right", [0.45, 2], [0.1, 2.5], [1, 1.2]),
    ];
    const way = (body: IAutoMovieRoutePlan.IBody): IAutoMovieRoutePlan.IProps => ({
      scene, body, spacing: 0.2, most: 100_000,
      from: { position: { x: 0, y: 0, z: -3 } }, to: { position: { x: 0, y: 0.1, z: 3 }, heading: 0 },
    });
    const horse = found(way({ shapes: [box(0.3, 0.4, 1.2, 1.2)], contacts: wheels(0.2, 0.6),
      turning: { radius: 1, courses: [0] }, slope: 0.5, step: 0.3, gap: 0.3 }));
    near(horse.length, 6);
    near(horse.clearance, 0.15);
    near(horse.pieces[horse.pieces.length - 1]!.to.position.y, 0.1);

    const wheelchair = refused(way({ shapes: [box(0.35, 0.45, 0.55, 0.6)], contacts: wheels(0.3, 0.3),
      turning: { radius: 0, courses: [0, 180] }, slope: 0.1, step: 0.02, gap: 0.05 }));
    assert.equal(wheelchair.limit, "step");
    near(wheelchair.measured, 0.1);
    assert.equal(wheelchair.bound, 0.02);

    const cart = refused(way({ shapes: [box(0.5, 0.4, 0.6, 0.7)], contacts: wheels(0.4, 0.4),
      turning: { radius: 2, courses: [0] }, slope: 0.2, step: 0.15, gap: 0.1 }));
    assert.equal(cart.limit, "room");
    near(cart.measured, 0.9);
    near(cart.bound, 1);
  }, 60_000);

  it("crosses missing ground up to the body's gap", () => {
    const props = (gap: number): IAutoMovieRoutePlan.IProps => ({
      scene: [floor("near", [-1, 1], [-2, 0]), floor("far", [-1, 1], [0.3, 2])], body: { ...walker, gap }, spacing: 0.2, most: 5_000,
      from: { position: { x: 0, y: 0, z: -1 } }, to: { position: { x: 0, y: 0, z: 1 } },
    });
    near(found(props(0.4)).length, 2);
    const error = refused(props(0.2));
    assert.equal(error.limit, "gap");
    near(error.measured, 0.3);
    assert.equal(error.bound, 0.2);
  });

  it("finds a crack, a ridge and a bank that lie between two readings", () => {
    // Without a gap the ground is read every 0.1 m, and none of the readings meets them.
    const props = (...scene: Shape[]): IAutoMovieRoutePlan.IProps => ({
      scene, body: { ...walker, gap: 0 }, spacing: 0.2, most: 5_000,
      from: { position: { x: 0, y: 0, z: -1 } }, to: { position: { x: 0, y: 0, z: 1 } },
    });
    const crack = refused(props(floor("near", [-1, 1], [-2, 0.04]), floor("far", [-1, 1], [0.05, 2])));
    assert.equal(crack.limit, "gap");
    near(crack.measured, 0.01);
    const ridge = refused(props(floor("near", [-1, 1], [-2, 0.04]), floor("far", [-1, 1], [0.06, 2]),
      floor("ridge", [-1, 1], [0.04, 0.06], { kind: "constant", value: 0.5 })));
    assert.equal(ridge.limit, "step");
    near(ridge.measured, 0.5);
    // Rows 2 cm apart, all level but the one at 0.06 m, which is 4 cm high.
    const bank = refused(props(floor("bank", [-1, 1], [-2, 2], {
      kind: "heightfield", originX: -1, originZ: -3, spacingX: 2, spacingZ: 0.02, columns: 2, rows: 301,
      samples: Array.from({ length: 602 }, (_, i) => Math.floor(i / 2) === 153 ? 0.04 : 0),
    })));
    assert.equal(bank.limit, "slope");
    near(bank.measured, 2);
  });

  it("walks over a sill lower than its step and around a higher one", () => {
    const props = (height: number): IAutoMovieRoutePlan.IProps => ({
      scene: [floor("floor", [-2, 2], [-2, 2]), solid("sill", [-1, 1], [0, height], [-0.1, 0.1])], body: walker, spacing: 0.1, most: 5_000,
      from: { position: { x: 0, y: 0, z: -1.5 } }, to: { position: { x: 0, y: 0, z: 1.5 } },
    });
    near(found(props(0.15)).length, 3);
    // Around the end of the sill at a distance of 0.3 m from its corners.
    assert.ok(found(props(0.6)).length > 2 * Math.hypot(1, 1.4));
  });

  it("leans four contacts with a slope and refuses a steeper one", () => {
    const props = (slopeZ: number): IAutoMovieRoutePlan.IProps => ({
      scene: [floor("ramp", [-2, 2], [-3, 3], { kind: "plane", originHeight: 0, slopeX: 0, slopeZ })], spacing: 0.2, most: 5_000,
      body: { ...walker, shapes: [box(0.3, 0.4, 0.5, 0.7)], contacts: wheels(0.2, 0.4), slope: 0.2 },
      from: { position: { x: 0, y: 0, z: -1 } }, to: { position: { x: 0, y: 0, z: 1 }, heading: 0 },
    });
    const { rotation, position } = found(props(0.1)).pieces[0]!.to;
    near(position.y, 0.1);
    const up = rotateVector(rotation, { x: 0, y: 1, z: 0 });
    near(up.x, 0);
    near(up.y, 1 / Math.hypot(1, 0.1));
    near(up.z, -0.1 / Math.hypot(1, 0.1));
    const error = refused(props(0.3));
    assert.equal(error.kind, "start");
    assert.equal(error.limit, "slope");
    near(error.measured, 0.3);
  });

  it("turns no tighter than its radius and backs only where it can", () => {
    const props = (courses: readonly number[]): IAutoMovieRoutePlan.IProps => ({
      scene: [floor("yard", [-20, 20], [-20, 20])], spacing: 0.5, most: 5_000,
      body: { ...walker, shapes: [box(0.5, 0.4, 0.6, 0.7)], contacts: wheels(0.4, 0.4), turning: { radius: 2, courses } },
      from: { position: { x: 0, y: 0, z: 0 } }, to: { position: { x: 0, y: 0, z: -5 }, heading: 0 },
    });
    const ahead = found(props([0]));
    for (const { length, turn } of ahead.pieces)
      if (turn !== 0) assert.ok(length / Math.abs(turn * Math.PI / 180) >= 2 - 1e-9);
    // It has to come back to its own heading: at least one whole circle.
    assert.ok(ahead.length > 4 * Math.PI);
    // A way that is known when the search ends is an answer, though a longer one.
    assert.ok(found({ ...props([0]), most: 1 }).length >= ahead.length - 1e-9);
    const back = found(props([0, 180]));
    near(back.length, 5);
    assert.deepEqual(back.pieces.map(({ course, turn }) => [Math.round(Math.abs(course)), turn]), [[180, 0]]);
  });

  it("bounds affine capsule clearance on both sides of a route pair", () => {
    const h = 0.125;
    const point = { x: 0, y: 0, z: 0 };
    const points = [-h, h].flatMap((x) => [-h, h].flatMap((y) => [-h, h].map((z) => ({ x, y, z }))));
    // A sphere of radius h in its enclosing cube. The corners exceed it by (sqrt(3) - 1) h < 0.1.
    const hull = (approximate: boolean) => ({
      kind: "hull" as const, points,
      ...(approximate && { affineCapsule: { a: point, b: point, radii: { x: h, y: h, z: h }, excess: 0.1 } }),
    });
    for (const n of [0, 24]) {
      const far = Array.from({ length: n }, (_, i) => solid(String(i), [10 + i, 11 + i], [0, 2], [0, 1]));
      function query(x: number, moving: boolean, fixed: boolean, extra: Shape[] = []) {
        const crown = shape("crown", [x - h, x + h], [1 - h, 1 + h], [-h, h],
          { x, y: 1, z: 0 }, hull(fixed));
        return planRoute({
          scene: [floor("ground", [-2, 2], [-2, 2]), ...far, crown, ...extra],
          body: { ...walker, shapes: [{
            ...hull(moving), id: "load", material: "",
            transform: { position: { x: 0, y: 1, z: 0 }, rotation: STILL },
          }] },
          spacing: h, clearance: 0.1875, most: 1000,
          from: { position: point, heading: 0 }, to: { position: { ...point, x: -0.5 }, heading: 0 },
        });
      }
      for (const [moving, fixed] of [[false, true], [true, false], [true, true]] as const) {
        assert.ok(query(0.5, moving, fixed).success);
        const close = query(0.375, moving, fixed);
        assert.ok(!close.success);
        const error = close.errors[0]!;
        assert.equal(error.kind, "start");
        assert.equal(error.solid, "crown");
        assert.equal(error.limit, "room");
        assert.match(error.reason, /uncertain/);
        assert.doesNotMatch(error.reason, /cannot stand/);
        const narrow = query(0.3125, moving, fixed);
        assert.ok(!narrow.success);
        assert.equal(/uncertain/.test(narrow.errors[0]!.reason), moving && fixed);
        assert.ok(query(0.5, moving, fixed).success);
      }
      const exact = query(0.375, false, false);
      assert.ok(!exact.success);
      near(exact.errors[0]!.measured, 0.375);
      const other = query(0.375, false, true, [solid("wall", [0.28125, 0.4], [0, 2], [-h, h])]);
      assert.ok(!other.success);
      assert.equal(other.errors[0]!.solid, "wall");
    }
  });

  it("refuses a placement that the body cannot take", () => {
    const outside = refused({ ...through(0.7), to: { position: { x: 5, y: 0, z: 0 } } });
    assert.equal(outside.kind, "goal");
    assert.equal(outside.limit, "gap");
    assert.equal(outside.measured, null);
    const inside = refused({ ...through(0.7), from: { position: { x: 2, y: 0, z: -0.2 } } });
    assert.equal(inside.kind, "start");
    assert.equal(inside.limit, "room");
    assert.equal(inside.solid, "right");
    // One side only: 0.6 m taken, 0.15 m of it by the wall.
    near(inside.measured, 0.45);
  });

  it("begins and ends at the nearest places where the body can stand, and tells how far they are", () => {
    // The wall fills 0.05 m to each side, so the body stands from 0.35 m on. Places lie 0.1 m apart.
    const props: IAutoMovieRoutePlan.IProps =
      { ...through(0.7), from: { position: { x: 2, y: 0, z: -0.2 } }, to: { position: { x: 5, y: 0, z: 2 } } };
    const result = planRoute(props);
    assert.ok(!result.success && result.value !== null);
    assert.deepEqual(result.errors.map(({ kind }) => kind), ["start", "goal"]);
    const [start, goal] = result.errors;
    near(start!.place.position.z, -0.2);
    near(start!.taken!.distance, 0.2);
    near(goal!.taken!.distance, 2);
    assert.match(start!.reason, /start .* begins at the nearest place where it can, 0\.2\d* m away/u);
    assert.match(goal!.reason, /goal .* ends at the nearest place where it can/u);
    const { pieces, clearance } = result.value;
    const [first, last] = [pieces[0]!.from.position, pieces[pieces.length - 1]!.to.position];
    near(first.x, 2);
    near(first.z, -0.4);
    near(last.x, 3);
    near(last.z, 2);
    assert.ok(clearance >= -1e-9);
    // The way is the one that both places have when they are stated.
    const again = found({ ...props, from: { position: first }, to: { position: last } });
    near(again.length, result.value.length, 1e-6);
  });

  it("tells a taken start and a closed door together", () => {
    const result = planRoute({ ...through(0.55), from: { position: { x: 2, y: 0, z: -0.2 } } });
    assert.ok(!result.success && result.value !== null);
    assert.deepEqual(result.errors.map(({ kind, taken }) => [kind, taken !== null]), [["start", true], ["blocked", false]]);
  });

  it("finds a floor far from the start without reading the void between them", () => {
    const result =
      planRoute({ ...through(0.7), most: 1_000, from: { position: { x: 0, y: 0, z: -5_003 } }, to: { position: { x: 0, y: 0, z: -2 } } });
    assert.ok(!result.success && result.value !== null);
    near(result.errors[0]!.taken!.distance, 5_000, 1e-6);
    near(result.value.length, 1, 1e-6);
  });

  it("gives no way where nothing carries the body", () => {
    const result = planRoute({ ...through(0.7), scene: [] });
    assert.ok(!result.success && result.value === null);
    assert.deepEqual(result.errors.map(({ kind, taken }) => [kind, taken]), [["start", null]]);
  });

  it("tells an ended search from a way that is not there", () => {
    const error = refused({ ...through(0.7), most: 3 });
    assert.equal(error.kind, "unfinished");
    assert.equal(error.limit, null);
    assert.equal(error.bound, 3);
  });

  it("verifies exact segment-to-wall clearance, staggered/sealed mazes, zero-slope plane equivalence, distant translation, and relaxed excess ordering", () => {
    /** Exact minimum Euclidean distance from 2D segment (ax,az)-(bx,bz) to axis-aligned box [x0,x1] x [z0,z1]. */
    function segmentBoxDistance(
      ax: number, az: number, bx: number, bz: number,
      x0: number, x1: number, z0: number, z1: number,
    ): number {
      const pointDist = (x: number, z: number): number =>
        Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
      const dx: number = bx - ax;
      const dz: number = bz - az;
      const cand: number[] = [0, 1];
      if (dx !== 0) {
        for (const x of [x0, x1]) {
          const t: number = (x - ax) / dx;
          if (t > 0 && t < 1) cand.push(t);
        }
      }
      if (dz !== 0) {
        for (const z of [z0, z1]) {
          const t: number = (z - az) / dz;
          if (t > 0 && t < 1) cand.push(t);
        }
      }
      // Closest approach to each of the four box corners.
      const len2: number = dx * dx + dz * dz;
      if (len2 > 0) {
        for (const cx of [x0, x1])
          for (const cz of [z0, z1]) {
            const t: number = ((cx - ax) * dx + (cz - az) * dz) / len2;
            if (t > 0 && t < 1) cand.push(t);
          }
      }
      let best: number = Infinity;
      for (const t of cand) best = Math.min(best, pointDist(ax + t * dx, az + t * dz));
      return best;
    }

    // 1. Exact analytic clearance + replay determinism on the 0.7 m door.
    const props = through(0.7);
    const route = found(props);
    assert.deepEqual(found(props), route);
    for (const { from, to } of route.pieces) {
      const leftDist: number = segmentBoxDistance(
        from.position.x, from.position.z, to.position.x, to.position.z,
        -3, -0.35, -0.05, 0.05,
      );
      const rightDist: number = segmentBoxDistance(
        from.position.x, from.position.z, to.position.x, to.position.z,
        0.35, 3, -0.05, 0.05,
      );
      assert.ok(Math.min(leftDist, rightDist) >= 0.3 - 1e-6, `analytic clearance ${Math.min(leftDist, rightDist)}`);
    }

    // 2. Staggered two-wall maze succeeds; constant ground matches zero-slope plane; sealed maze is blocked.
    const staggered = (rule: IAutoMovieHeightRule, sealed: boolean): Shape[] => [
      floor("floor", [-3, 3], [-3, 3], rule),
      solid("wall1", [-3, 0.8], [0, 2.5], [-0.85, -0.75]),
      solid("wall2", sealed ? [-3, 3] : [-0.8, 3], [0, 2.5], [0.75, 0.85]),
    ];
    const mazeConst = found({
      scene: staggered({ kind: "constant", value: 0 }, false),
      body: walker, spacing: 0.2, most: 20_000,
      from: { position: { x: -1.6, y: 0, z: -2 } }, to: { position: { x: 1.6, y: 0, z: 2 } },
    });
    const mazePlane = found({
      scene: staggered({ kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 }, false),
      body: walker, spacing: 0.2, most: 20_000,
      from: { position: { x: -1.6, y: 0, z: -2 } }, to: { position: { x: 1.6, y: 0, z: 2 } },
    });
    near(mazePlane.length, mazeConst.length, 1e-6);
    assert.equal(refused({
      scene: staggered({ kind: "constant", value: 0 }, true),
      body: walker, spacing: 0.2, most: 20_000,
      from: { position: { x: -1.6, y: 0, z: -2 } }, to: { position: { x: 1.6, y: 0, z: 2 } },
    }).kind, "blocked");

    // 3. Distant translated scene produces the same route length as the origin scene.
    const shiftX: number = 1000;
    const shiftZ: number = -750;
    const shifted = found({
      scene: [
        floor("floor", [shiftX - 3, shiftX + 3], [shiftZ - 3, shiftZ + 3]),
        solid("left", [shiftX - 3, shiftX - 0.35], [0, 2.5], [shiftZ - 0.05, shiftZ + 0.05]),
        solid("right", [shiftX + 0.35, shiftX + 3], [0, 2.5], [shiftZ - 0.05, shiftZ + 0.05]),
      ],
      body: walker, spacing: 0.1, most: 20_000,
      from: { position: { x: shiftX + 0.02, y: 0, z: shiftZ - 2 } },
      to: { position: { x: shiftX + 1, y: 0, z: shiftZ + 2 } },
    });
    near(shifted.length, route.length, 1e-6);

    // 4. Relaxed blocker diagnosis: short narrow door (0.45 m) vs longer wider door (0.56 m)
    //    must report the smaller worst excess (0.56 m door, missing 0.04 m, not 0.15 m).
    const twoDoors: Shape[] = [
      floor("floor", [-4, 4], [-3, 3]),
      solid("outerLeft", [-4, -0.225], [0, 2.5], [-0.05, 0.05]),
      solid("divider", [0.225, 2.0 - 0.28], [0, 2.5], [-0.05, 0.05]),
      solid("outerRight", [2.0 + 0.28, 4], [0, 2.5], [-0.05, 0.05]),
    ];
    const relaxed = refused({
      scene: twoDoors, body: walker, spacing: 0.1, most: 20_000,
      from: { position: { x: 0, y: 0, z: -2 } }, to: { position: { x: 0, y: 0, z: 2 } },
    });
    assert.equal(relaxed.kind, "blocked");
    assert.equal(relaxed.limit, "room");
    near(relaxed.measured, 0.56, 0.02);
    near(relaxed.bound, 0.6);
    assert.ok(relaxed.solid === "divider" || relaxed.solid === "outerRight");
  });
});
