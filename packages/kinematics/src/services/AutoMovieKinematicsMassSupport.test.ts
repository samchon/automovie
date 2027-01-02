import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedContact, IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { measureMassSupport } from "../internal/mass-movement/measureMassSupport";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMassSupport } from "./AutoMovieKinematicsMassSupport";

const zero = { x: 0, y: 0, z: 0 };
const pad = (relation: number, x: number, more: Partial<IAutoMovieResolvedContact> = {}): IAutoMovieResolvedContact => ({
  relation, normal: { x: 0, y: 1, z: 0 }, friction: 0.8, most: null, share: null, force: null, habit: null, pull: null,
  corners: [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]].map(([dx = 0, dz = 0]) => ({ x: x + dx, y: 0, z: dz })), ...more,
});
const measure = (contacts: readonly AutoMovieKinematicsMassSupport.IContact[], more: Partial<AutoMovieKinematicsMassSupport.IProps> = {}): IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> =>
  AutoMovieKinematicsMassSupport.measure({
    mass: 10, gravity: { x: 0, y: -10, z: 0 }, centre: { x: 0, y: 1, z: 0 },
    acceleration: zero, turning: zero, force: zero, moment: zero, contacts, tolerance: 1e-6, loads: true, ...more,
  });

/** How far the region reaches ahead or back along x, by its edge there. */
const reachAlong = (edges: AutoMovieKinematicsMassSupport.ISupport["edges"], way: 1 | -1): number => {
  const edge = edges.find(({ normal }) => way * normal.x > 0.999);
  assert.ok(edge, "The region has an edge that way.");
  return edge.most;
};

describe("What contacts can bear", (): void => {
  test("opposite load transfers balance both vertical force and moment in either order", () => {
    for (const share of [0.15, 0.85, 0.15]) {
      const contacts = [0, 1].map((relation) => pad(relation, relation, {
        share: relation === 0 ? 1 - share : share,
        corners: [{ x: relation, y: 0, z: 0 }],
      }));
      for (const pair of [contacts, [...contacts].reverse()]) {
        const { loads } = acceptStaged(measure(pair, { centre: { x: share, y: 1, z: 0 } }));
        assert.ok(loads && loads.length === 2);
        const reactions = loads.map(({ force }) => force.y);
        assert.ok(Math.abs(reactions[0]! + reactions[1]! - 100) <= 1e-6);
        assert.ok(Math.abs(reactions[pair.findIndex(({ relation }) => relation === 1)]! - 100 * share) <= 1e-6);
      }
    }
  });

  test("four separated pads report signed reserve on both sides of their rear edge", () => {
    const scale = 1629.4 / 1695;
    const centre = { x: 0.01419943653, y: 0.71728529288 + 0.2 * scale, z: -0.05354832228 };
    const contacts = [-1, 1].flatMap((sign, index) =>
      ([[-0.04, 0.025], [0.14, 0.04]] as const).map(([z, width], part) =>
        pad(2 * index + part, 0, {
          friction: 0.62,
          corners: ([-1, 1] as const).flatMap((dz) => [dz, -dz].map((dx) => ({
            x: scale * (sign * 0.09 + dx * width), y: 0, z: scale * (z + dz * 0.02),
          }))),
        }),
      ),
    );
    const margin = centre.z + 0.06 * scale;
    for (const factor of [0, 2, -2, 0]) {
      const found = acceptStaged(measure(contacts, {
        mass: 62, gravity: { x: 0, y: -9.81, z: 0 }, centre,
        acceleration: { ...zero, z: factor * margin * 9.81 / centre.y },
        tolerance: 1e-3, loads: false,
      }));
      const expected = (1 - factor) * margin;
      assert.equal(Math.sign(found.reserve), Math.sign(expected));
      assert.ok(Math.abs(found.reserve - expected) <= 1e-3, String(found.reserve));
      assert.equal(found.loads, null);
    }
  });

  describe("zero resultant with prescribed contact loads", (): void => {
    const fall: IAutoMovieVector3 = { x: 0, y: -10, z: 0 };
    const free = { mass: 1, acceleration: fall, gravity: fall };
    const point = (relation: number, sign: number, force: number | null): AutoMovieKinematicsMassSupport.IContact =>
      pad(relation, 0, { corners: [{ x: 0, y: 1 - sign, z: 0 }], normal: { x: 0, y: sign, z: 0 }, force });

    test("an unloaded contact needs no reaction when the force is open or explicitly zero", (): void => {
      for (const force of [null, 0]) {
        const support = acceptStaged(measure([point(3, 1, force)], free));
        assert.equal(support.reserve, Infinity);
        assert.ok(support.loads && AutoMovieGeometryVector3.length(support.loads[0]!.force) <= 1e-6);
        assert.deepEqual(Array.from(support.binding), []);
      }
    });

    test.each([true, false])("an unopposed press cannot be borne with loads=%s", (loads): void => {
      const support = acceptStaged(measure([point(3, 1, 10)], { ...free, loads }));
      assert.equal(support.reserve, -Infinity);
      assert.equal(support.loads, null);
      assert.deepEqual(Array.from(support.binding), [3]);
    });

    test("opposite presses carry their individual forces independently of scale and order", (): void => {
      for (const push of [10, 1000])
        for (const sign of [-1, 1]) {
          const pair = [point(0, sign, push), point(1, -sign, push)];
          const support = acceptStaged(measure(pair, free));
          assert.equal(support.reserve, Infinity);
          assert.ok(support.loads && support.loads.length === pair.length);
          for (const [i, load] of support.loads.entries()) {
            const contact = pair[i]!;
            assert.ok(AutoMovieGeometryVector3.distance(load.force, AutoMovieGeometryVector3.scale(contact.normal!, push)) <= 1e-6, JSON.stringify(load));
            assert.ok(AutoMovieGeometryVector3.distance(load.point, contact.corners[0]!) <= 1e-6);
            assert.ok(AutoMovieGeometryVector3.length(load.moment) <= 1e-6);
          }
        }
    });

    test("opposite reactions along oblique normals and signed axles retain their directions", (): void => {
      const normal = { x: 0.6, y: 0.8, z: 0 };
      const along = { x: 0.8, y: -0.6, z: 0 };
      const centre = { x: 0, y: 1, z: 0 };
      for (const amount of [-2, 2]) {
        const pair = [1, -1].map((sign, i) => ({
          ...point(i, sign, 10),
          normal: AutoMovieGeometryVector3.scale(normal, sign), corners: [centre],
          passes: { along, least: sign * amount, most: sign * amount },
        }));
        for (const contacts of [pair, [...pair].reverse()]) {
          const support = acceptStaged(measure(contacts, free));
          assert.equal(support.reserve, Infinity);
          assert.ok(support.loads && support.loads.length === contacts.length);
          for (const [i, load] of support.loads.entries()) {
            const contact = contacts[i]!;
            const expected = AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(contact.normal, 10), along, contact.passes.least);
            assert.ok(AutoMovieGeometryVector3.distance(load.force, expected) <= 1e-6, JSON.stringify(load));
            assert.deepEqual(load.point, centre);
            assert.ok(AutoMovieGeometryVector3.length(load.moment) <= 1e-6);
          }
        }
      }
    });

    test("a cap below an opposing press leaves the pair unsupported", (): void => {
      const support = acceptStaged(measure([point(0, 1, 10), { ...point(1, -1, null), most: 9 }], free));
      assert.equal(support.reserve, -Infinity);
      assert.equal(support.loads, null);
    });

    test.each([-1, 1])("an axle with a mandatory signed load needs a counterforce in direction %i", (sign): void => {
      const along: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
      const axle = { ...point(3, 1, null), passes: { along, least: sign * 2, most: sign * 2 } };
      const support = acceptStaged(measure([axle], free));
      assert.equal(support.reserve, -Infinity);
      assert.equal(support.loads, null);
      const open = { ...axle, passes: { along, least: -2, most: 2 } };
      assert.equal(acceptStaged(measure([open], free)).reserve, Infinity);
    });

    test("a pure torque needs two separated opposing forces", (): void => {
      const couple = [1, -1].map((sign, i) => ({
        ...point(i, sign, 10), corners: [{ x: sign, y: 1, z: 0 }],
      }));
      const spun = acceptStaged(measure(couple, { ...free, turning: { x: 0, y: 0, z: 20 } }));
      assert.equal(spun.reserve, Infinity);
      assert.ok(spun.loads && spun.loads.length === 2);
      assert.ok(Math.abs(spun.loads[0]!.force.y - 10) <= 1e-6);
      assert.ok(Math.abs(spun.loads[1]!.force.y + 10) <= 1e-6);
      assert.equal(acceptStaged(measure(couple, free)).reserve, -Infinity);
    });

    test("an unloaded reaction due to free fall agrees with the same external lift", (): void => {
      const lift = { mass: 1, force: { x: 0, y: 10, z: 0 } };
      for (const force of [null, 0, 10]) {
        const contacts = [point(8, 1, force)];
        const direct = acceptStaged(measure(contacts, free));
        assert.deepEqual(acceptStaged(measure(contacts, lift)), direct);
        assert.equal(direct.reserve, force === 10 ? -Infinity : Infinity);
      }
    });
  });

  test.each([0, 1])("a rolling contact leaves the transverse force to its neighbour at acceleration %i", (x): void => {
    const passes = { along: { x: 1, y: 0, z: 0 }, least: 0, most: 0 };
    const line = (at: number): AutoMovieKinematicsMassSupport.IContact =>
      pad(at + 1, at, { corners: [-0.1, 0.1].map((z) => ({ x: at, y: 0, z })) });
    const left = line(-1);
    const right = { ...line(1), passes };
    const props = { centre: { x: 0.5, y: 1, z: 0 }, acceleration: { x, y: 0, z: 0 } };
    for (const contacts of [[left, right], [right, left]]) {
      const support = acceptStaged(measure(contacts, props));
      assert.ok(support.loads && support.loads.length === contacts.length);
      for (const [i, load] of support.loads.entries()) {
        const expected: IAutoMovieVector3 = contacts[i] === left
          ? { x: 10 * x, y: 25 + 5 * x, z: 0 }
          : { x: 0, y: 75 - 5 * x, z: 0 };
        assert.ok(AutoMovieGeometryVector3.distance(load.force, expected) <= 1e-6, JSON.stringify({ load, expected }));
      }
    }
    const both = acceptStaged(measure([{ ...left, passes }, right], props));
    if (x === 0) assert.ok(both.loads && both.reserve >= 0);
    else {
      assert.equal(both.loads, null);
      assert.equal(both.reserve, -Infinity);
    }
  });

  test("the reserve is the distance to the nearest edge", (): void => {
    const { reserve, toward, loads } = acceptStaged(measure([pad(0, 0.04)]));
    assert.ok(Math.abs(reserve - 0.06) < 1e-6);
    assert.ok(toward.x < -0.999);
    assert.ok(Math.abs((loads?.[0]?.force.y ?? 0) - 100) < 1e-6);
  });

  test("the borders are those of the region, whatever the centre is", (): void => {
    for (const x of [0, 0.3]) {
      const { edges } = acceptStaged(measure([pad(0, 0)], { centre: { x, y: 1, z: 0 }, loads: false }));
      const ahead = edges.find((edge) => edge.normal.x > 0.999);
      assert.ok(ahead && Math.abs(ahead.most - 0.1) < 1e-6);
    }
  });

  test("two contacts share by the lever, or as it is stated", (): void => {
    const open = acceptStaged(measure([pad(0, -1), pad(1, 1)], { centre: { x: 0.5, y: 1, z: 0 } })).loads;
    assert.ok((open?.[1]?.force.y ?? 0) > (open?.[0]?.force.y ?? 0));
    const stated = acceptStaged(measure([pad(0, -0.1, { share: 0.3 }), pad(1, 0.1, { share: 0.7 })])).loads;
    assert.ok(Math.abs((stated?.[0]?.force.y ?? 0) - 30) < 1e-6);
  });

  test("a contact that slides gives friction against its slip in proportion to its push, no more and no less", (): void => {
    const slides = { against: { x: -1, y: 0, z: 0 }, friction: 0.5 };
    const sled = acceptStaged(measure([{ ...pad(0, 0.5), slides }], { acceleration: { x: -5, y: 0, z: 0 } }));
    // The load comes to the ground 0.5 metres ahead of the centre, in the middle of the pad.
    assert.ok(Math.abs((sled.loads?.[0]?.force.x ?? 0) + 50) < 1e-4 && Math.abs((sled.loads?.[0]?.force.y ?? 0) - 100) < 1e-4);
    assert.ok(Math.abs(sled.reserve - 0.1) < 1e-4);
    assert.equal(acceptStaged(measure([{ ...pad(0, 0), slides }])).loads, null);
    assert.ok(acceptStaged(measure([pad(0, 0)])).loads);
  });

  test("a wheel pushes along its way with no more than its axle passes on", (): void => {
    const ask = (acceleration: number, most: number) =>
      acceptStaged(measure([{ ...pad(0, -acceleration / 10), passes: { along: { x: 1, y: 0, z: 0 }, least: -most, most } }], { acceleration: { x: acceleration, y: 0, z: 0 } })).loads;
    assert.ok(ask(0, 0));
    assert.equal(ask(1, 9), null);
    assert.ok(Math.abs((ask(1, 11)?.[0]?.force.x ?? 0) - 10) < 1e-4);
    assert.ok(ask(1, Infinity));
  });

  test("a mass outside its contacts has a negative reserve and no loads", (): void => {
    const support = acceptStaged(measure([pad(0, 0)], { centre: { x: 0.3, y: 1, z: 0 } }));
    assert.ok(Math.abs(support.reserve + 0.2) < 1e-6);
    assert.equal(support.loads, null);
  });

  test("an acceleration tips a mass that would stand at rest", (): void => {
    const support = acceptStaged(measure([pad(0, 0)], { acceleration: { x: 2, y: 0, z: 0 } }));
    assert.ok(support.reserve < 0);
  });

  test("two walls hold a mass by friction alone, and smooth ones do not", (): void => {
    const wall = (relation: number, side: number, friction: number): IAutoMovieResolvedContact => ({
      relation, normal: { x: -side, y: 0, z: 0 }, friction, most: null, share: null, force: null, habit: null, pull: null,
      corners: [[0.9, -0.1], [1.1, -0.1], [1.1, 0.1], [0.9, 0.1]].map(([y = 0, z = 0]) => ({ x: side, y, z })),
    });
    assert.ok(acceptStaged(measure([wall(0, -1, 0.5), wall(1, 1, 0.5)])).loads);
    assert.equal(acceptStaged(measure([wall(0, -1, 0), wall(1, 1, 0)])).loads, null);
  });

  test("a contact that can pull holds what hangs below it", (): void => {
    const support = acceptStaged(measure([{ ...pad(0, 0), normal: null }], { centre: { x: 0, y: -2, z: 0 } }));
    assert.ok(support.reserve > 0);
  });

  test("a limited contact holds the mass over the other one, by the lever", (): void => {
    const point = (x: number): readonly IAutoMovieVector3[] => [{ x, y: 0, z: -0.1 }, { x, y: 0, z: 0.1 }];
    // The left one bears at most 0.3 of the weight, so the centre stays 0.7 of the span from it.
    const pair: readonly IAutoMovieResolvedContact[] = [pad(0, 0, { corners: point(-1), most: 30 }), pad(1, 0, { corners: point(1) })];
    const { edges } = acceptStaged(measure(pair, { loads: false }));
    assert.ok(Math.abs(reachAlong(edges, -1) + 0.4) < 1e-9);
    const { loads } = acceptStaged(measure(pair, { centre: { x: 0.4, y: 1, z: 0 } }));
    assert.ok(Math.abs((loads?.[0]?.force.y ?? 0) - 30) < 1e-6);
  });

  test("a contact above presses down what is thrown against it", (): void => {
    // Falling twice as fast as weight alone asks for 100 N downward, and the line keeps the side.
    const support = acceptStaged(measure([pad(0, 0, { normal: { x: 0, y: -1, z: 0 } })], { acceleration: { x: 0, y: -20, z: 0 }, centre: { x: 0.02, y: -1, z: 0 } }));
    assert.ok(Math.abs(support.reserve - 0.08) < 1e-9);
    assert.ok(Math.abs((support.loads?.[0]?.force.y ?? 0) + 100) < 1e-6);
  });

  test("a grip of one point holds back up to its pull", (): void => {
    // The grip is 0.2 metres behind the only corner in front, so 20 N there bear 0.04 metres more at 100 N.
    const pair = (pull: number): readonly IAutoMovieResolvedContact[] => [
      pad(0, 0, { corners: [{ x: -0.2, y: 0, z: 0 }], pull }), pad(1, 0, { corners: [{ x: 0, y: 0, z: 0 }] }),
    ];
    for (const pull of [0, 20]) {
      const { edges } = acceptStaged(measure(pair(pull), { loads: false }));
      assert.ok(Math.abs(reachAlong(edges, 1) - 0.002 * pull) < 1e-6);
    }
  });

  test("a limit counts where one contact pushes aside for the other", (): void => {
    // The motion asks for 20 N aside and 100 N upward. With N on the smoother one friction gives
    // 0.1 N + 0.8 (100 - N) aside, so N is 600 / 7 at most, or its limit. It presses at -0.1 and the
    // other one at 0.2, and the leaning force carries the place 0.2 ahead to the height of the centre.
    for (const [most, borne] of [[200, 600 / 7], [50, 50]] as const) {
      const { edges } = acceptStaged(measure([pad(0, 0, { most, friction: 0.1 }), pad(1, 0.3)], { acceleration: { x: 2, y: 0, z: 0 }, loads: false }));
      const back: number = (-0.1 * borne + 0.2 * (100 - borne)) / 100 + 0.2;
      assert.ok(Math.abs(reachAlong(edges, -1) + back) < 1e-5);
    }
  });

  test("a pull is that of the whole contact, however many corners outline it", (): void => {
    // The front edge presses with 120 N and the rear one pulls with 20 N.
    const held = pad(0, 0, { pull: 20 });
    const { edges } = acceptStaged(measure([held], { loads: false }));
    assert.ok(Math.abs(reachAlong(edges, 1) - 0.14) < 1e-5);
    const { reserve, loads } = acceptStaged(measure([held], { centre: { x: 0.13, y: 1, z: 0 } }));
    assert.ok(Math.abs(reserve - 0.01) < 1e-5 && Math.abs((loads?.[0]?.force.y ?? 0) - 100) < 1e-4);
    assert.equal(acceptStaged(measure([held], { centre: { x: 0.15, y: 1, z: 0 } })).loads, null);
  });

  test("a region with a limit stays open where grips hold", (): void => {
    const grip = (relation: number, x: number): IAutoMovieResolvedContact => pad(relation, 0, { normal: null, corners: [{ x, y: 1, z: -0.1 }, { x, y: 1, z: 0.1 }] });
    const { reserve, edges } = acceptStaged(measure([pad(0, 0, { most: 10 }), grip(1, -0.5), grip(2, 0.5)], { loads: false }));
    assert.equal(reserve, Infinity);
    assert.deepEqual(edges, []);
  });

  test("the loads give the force and the moment within the friction, on any planes", (): void => {
    let state: number = 11;
    const draw = (from: number, to: number): number => {
      state = (state * 16807) % 2147483647;
      return from + ((to - from) * state) / 2147483647;
    };
    const vector = (size: number): IAutoMovieVector3 => ({ x: draw(-size, size), y: draw(-size, size), z: draw(-size, size) });
    let borne: number = 0;
    for (let trial: number = 0; trial < 120; ++trial) {
      const contacts: readonly IAutoMovieResolvedContact[] = Array.from({ length: 1 + (trial % 5) }, (_, relation) => {
        const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({ x: draw(-0.6, 0.6), y: 1, z: draw(-0.6, 0.6) });
        const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(normal, { x: 1, y: 0, z: 0 }));
        const across: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(normal, along);
        const middle: IAutoMovieVector3 = { x: draw(-1, 1), y: draw(-0.3, 0.3), z: draw(-1, 1) };
        return pad(relation, 0, {
          normal, friction: draw(0.4, 1.2),
          corners: [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]].map(([a = 0, b = 0]) => AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(middle, along, a), across, b)),
        });
      });
      const [centre, gravity] = [{ x: draw(-0.4, 0.4), y: draw(0.5, 1.5), z: draw(-0.4, 0.4) }, { x: 0, y: -10, z: 0 }];
      const [acceleration, turning, force, moment] = [vector(1), vector(9), vector(40), vector(9)];
      const { reserve, edges, loads } = acceptStaged(measure(contacts, { mass: 50, gravity, centre, acceleration, turning, force, moment, tolerance: 1e-4 }));
      assert.equal(reserve >= 0, loads !== null);
      if (!loads) continue;
      ++borne;
      if (reserve < Infinity) assert.ok(Math.abs(Math.min(...edges.map((edge) => edge.most - AutoMovieGeometryVector3.dot(edge.normal, centre))) - reserve) < 1e-9);
      const whole: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(acceleration, gravity), 50), force);
      const size: number = AutoMovieGeometryVector3.length(whole);
      let [pushed, turned]: [IAutoMovieVector3, IAutoMovieVector3] = [zero, zero];
      for (const [index, load] of loads.entries()) {
        pushed = AutoMovieGeometryVector3.add(pushed, load.force);
        turned = AutoMovieGeometryVector3.add(turned, AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(load.point, centre), load.force), load.moment));
        const { normal, friction } = contacts[index]!;
        const pressed: number = AutoMovieGeometryVector3.dot(load.force, normal!);
        // Each of the four corners may pass its cone by a thousandth of the whole force.
        assert.ok(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.addScaled(load.force, normal!, -pressed)) <= friction! * pressed + 4e-3 * size);
      }
      assert.ok(AutoMovieGeometryVector3.distance(pushed, whole) < 1e-7 * size && AutoMovieGeometryVector3.distance(turned, AutoMovieGeometryVector3.subtract(turning, moment)) < 1e-7 * size);
    }
    assert.ok(borne > 30);
  });

  test("persons of unlike size and a table stand on their feet, and tip when their mass is pushed 200 mm forward", (): void => {
    // Kilograms, the height of the centre, how far the feet stand to each side, and half their length and width.
    const bodies: readonly (readonly [name: string, mass: number, height: number, side: number, long: number, wide: number, rows: readonly number[]])[] = [
      ["a small woman", 45, 0.85, 0.08, 0.11, 0.04, [0]], ["a large man", 110, 1.1, 0.12, 0.145, 0.055, [0]], ["a child", 16, 0.58, 0.06, 0.08, 0.03, [0]],
      ["a person of 200 kg", 200, 0.98, 0.16, 0.13, 0.06, [0]], ["a table on four legs", 25, 0.6, 0.55, 0.02, 0.02, [-0.15, 0.15]],
    ];
    for (const [name, mass, height, side, long, wide, rows] of bodies) {
      const contacts: readonly IAutoMovieResolvedContact[] = rows.flatMap((row) => [-side, side].map((x) => ({ x, row }))).map(({ x, row }, relation) =>
        pad(relation, 0, { corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a = 0, b = 0]) => ({ x: x + a * wide, y: 0, z: row + b * long })) }));
      const stand = (forward: number) => acceptStaged(measure(contacts, { mass, centre: { x: 0, y: height, z: forward } }));
      const { reserve, loads } = stand(0);
      // The way to the front edge is the shortest for all of them.
      const ahead: number = rows.at(-1)! + long;
      assert.ok(Math.abs(reserve - ahead) < 1e-6 && reserve >= 0.005, name);
      assert.ok(loads, name);
      let [pushed, turned]: [IAutoMovieVector3, IAutoMovieVector3] = [zero, zero];
      for (const load of loads) {
        assert.ok(load.force.y >= 0 && Math.hypot(load.force.x, load.force.z) <= 0.8 * load.force.y + 1e-6 * mass * 10, name);
        pushed = AutoMovieGeometryVector3.add(pushed, load.force);
        turned = AutoMovieGeometryVector3.add(turned, AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(load.point, { x: 0, y: height, z: 0 }), load.force), load.moment));
      }
      assert.ok(AutoMovieGeometryVector3.distance(pushed, { x: 0, y: mass * 10, z: 0 }) <= 1e-6 * mass * 10 && AutoMovieGeometryVector3.length(turned) <= 1e-6 * mass * 10, name);
      const tipped = stand(0.2);
      assert.ok(Math.abs(tipped.reserve - (ahead - 0.2)) < 1e-6 && tipped.reserve < 0, name);
      assert.equal(tipped.loads, null, name);
    }
  });

  test("order, size and extra corners on an edge change nothing", (): void => {
    const contacts: readonly IAutoMovieResolvedContact[] = [pad(0, -0.4), pad(1, 0.3), pad(2, 0.5)];
    const centre: IAutoMovieVector3 = { x: 0.1, y: 1, z: 0.03 };
    const first = acceptStaged(measure(contacts, { centre }));
    const turned = acceptStaged(measure([...contacts].reverse(), { centre }));
    assert.ok(Math.abs(first.reserve - turned.reserve) < 1e-12);
    first.loads?.forEach((load, index) => assert.ok(AutoMovieGeometryVector3.distance(load.force, turned.loads![2 - index]!.force) < 1e-6));
    const halved = acceptStaged(measure(contacts.map((contact) => ({ ...contact, corners: [...contact.corners, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(contact.corners[0]!, contact.corners[1]!), 0.5)] })), { centre }));
    assert.ok(Math.abs(first.reserve - halved.reserve) < 1e-12);
    const scale: number = 7;
    const large = acceptStaged(measure(contacts.map((contact) => ({ ...contact, corners: contact.corners.map((corner) => AutoMovieGeometryVector3.scale(corner, scale)) })), { centre: AutoMovieGeometryVector3.scale(centre, scale), mass: 10 * scale * scale * scale }));
    assert.ok(Math.abs(large.reserve - scale * first.reserve) < 1e-12);
  });

  test("a scene that is turned by 45 degrees about the vertical has its forces turned with it", (): void => {
    const half: number = Math.PI / 8;
    const turn = (vector: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector({ x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }, vector);
    const tolerance: number = 1e-5;
    // Four pads at unlike heights, each on a slope of its own.
    const pads: readonly IAutoMovieResolvedContact[] = ([[-1, 0, -0.8], [1, 0.1, -0.9], [0.9, -0.1, 1], [-1.1, 0.05, 0.8]] as const).map(([x, y, z], relation) => {
      const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({ x: 0.2 * x, y: 1, z: -0.1 * z });
      const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(normal, { x: 1, y: 0, z: 0 }));
      const across: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(normal, along);
      return pad(relation, 0, { normal, friction: 1.2, corners: [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]].map(([a = 0, b = 0]) => AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled({ x, y, z }, along, a), across, b)) });
    });
    const asked = { centre: { x: 0.1, y: 0.8, z: -0.05 }, acceleration: { x: 1, y: 0, z: 0.5 }, turning: { x: 2, y: 1, z: -3 }, force: { x: -6, y: 0, z: 9 }, moment: { x: 1, y: -2, z: 0.5 } };
    const first = acceptStaged(measure(pads, { ...asked, tolerance }));
    const second = acceptStaged(measure(
      pads.map((one) => ({ ...one, normal: turn(one.normal!), corners: one.corners.map(turn) })),
      { centre: turn(asked.centre), acceleration: turn(asked.acceleration), turning: turn(asked.turning), force: turn(asked.force), moment: turn(asked.moment), tolerance },
    ));
    assert.ok(Math.abs(first.reserve - second.reserve) <= 2 * tolerance);
    assert.ok(first.loads && second.loads);
    first.loads.forEach(({ force }, index) => assert.ok(AutoMovieGeometryVector3.distance(turn(force), second.loads![index]!.force) < 1e-6 * 100));
  });

  test("friction bears a push across the ground alike in every direction", (): void => {
    // The pad bears 80 N of side force. The sum of both axes would already refuse 75 N along the diagonal.
    const corners: readonly IAutoMovieVector3[] = [{ x: -1, y: 0, z: -1 }, { x: 1, y: 0, z: -1 }, { x: 1, y: 0, z: 1 }, { x: -1, y: 0, z: 1 }];
    for (let eighth: number = 0; eighth < 8; ++eighth)
      for (const [push, borne] of [[7.5, true], [8.5, false]] as const) {
        const acceleration: IAutoMovieVector3 = { x: push * Math.cos(eighth * Math.PI / 4), y: 0, z: push * Math.sin(eighth * Math.PI / 4) };
        assert.equal(acceptStaged(measure([pad(0, 0, { corners })], { centre: { x: 0, y: 0.2, z: 0 }, acceleration })).loads !== null, borne);
      }
  });

  test("one plane is read the same with a pull too small to matter, which asks the general region", (): void => {
    const corners: readonly IAutoMovieVector3[] = [{ x: -0.3, y: 0, z: -0.2 }, { x: 0.4, y: 0, z: -0.1 }, { x: 0.2, y: 0, z: 0.5 }, { x: -0.1, y: 0, z: 0.3 }];
    const read = (pull: number): number => acceptStaged(measure(
      corners.map((corner, relation) => pad(relation, 0, { corners: [corner], pull })),
      { acceleration: { x: 0.4, y: 1, z: -0.3 }, loads: false },
    )).reserve;
    assert.ok(Math.abs(read(0) - read(1e-9)) < 1e-6);
  });

  test("an unknown friction is asked for by its relation", (): void => {
    const [error] = refuseStaged(measure([pad(0, 0, { friction: null })]));
    assert.equal(error?.kind, "missing");

    // loads:false skips reaction load solving (`loads === null`) and matches fresh reserve across edit and restore.
    const contacts: readonly IAutoMovieResolvedContact[] = [pad(0, -0.4), pad(1, 0.3), pad(2, 0.5)];
    const noLoads = acceptStaged(measure(contacts, { centre: { x: 0.1, y: 1, z: 0.03 }, loads: false }));
    assert.equal(noLoads.loads, null);
    const withLoads = acceptStaged(measure(contacts, { centre: { x: 0.1, y: 1, z: 0.03 }, loads: true }));
    assert.ok(withLoads.loads !== null);
    assert.equal(noLoads.reserve, withLoads.reserve);
    const edited = acceptStaged(measure(contacts, { centre: { x: 0.1, y: 1, z: 0.06 }, loads: false }));
    assert.notEqual(edited.reserve, noLoads.reserve);
    const restored = acceptStaged(measure(contacts, { centre: { x: 0.1, y: 1, z: 0.03 }, loads: false }));
    assert.deepEqual(restored, noLoads);
  });

  test("bounded friction pyramid stays conservatively within cos(pi/16) and reports undecided when search stalls", (): void => {
    // Non-flat contact set with a force ceiling (`most: 500`, `pull: 1e-9`) routes through `measureBoundedSupport`'s 16-sided inscribed friction pyramid.
    const corners: readonly IAutoMovieVector3[] = [{ x: -1, y: 0, z: -1 }, { x: 1, y: 0, z: -1 }, { x: 1, y: 0, z: 1 }, { x: -1, y: 0, z: 1 }];
    const bounded = [pad(0, 0, { corners, friction: 0.8, most: 500, pull: 1e-9 })];
    const cos16: number = Math.cos(Math.PI / 16); // ~0.98078528 (1.92% conservative inner bound)
    // At 11.25 deg (mid-edge between pyramid vertices), 0.8 * 10 * cos(pi/16) * 0.99 is borne while 0.8 * 10 * 1.005 is rejected.
    const angle: number = Math.PI / 16;
    const safePush: number = 8 * cos16 * 0.99;
    const overPush: number = 8 * 1.005;
    const safe = acceptStaged(measure(bounded, {
      centre: { x: 0, y: 0.2, z: 0 },
      acceleration: { x: safePush * Math.cos(angle), y: 0, z: safePush * Math.sin(angle) },
    }));
    assert.ok(safe.reserve >= 0 && safe.loads !== null);
    const over = acceptStaged(measure(bounded, {
      centre: { x: 0, y: 0.2, z: 0 },
      acceleration: { x: overPush * Math.cos(angle), y: 0, z: overPush * Math.sin(angle) },
    }));
    assert.equal(over.loads, null);

    // Direct stalled bounded-support search fails closed with kind: "undecided".
    const stalled = measureMassSupport(
      {
        mass: 10,
        gravity: { x: 0, y: -10, z: 0 },
        centre: { x: 0, y: 0.2, z: 0 },
        acceleration: { x: 1, y: 0, z: 0 },
        turning: { x: 0, y: 0, z: 0 },
        force: { x: 0, y: 0, z: 0 },
        moment: { x: 0, y: 0, z: 0 },
        contacts: bounded,
        tolerance: 1e-4,
        loads: false,
      },
      () => () => ({ type: "stalled" as const, place: { x: 0, z: 0, bearers: [] } }),
    );
    assert.equal(stalled.success, false);
    assert.equal(stalled.errors[0]?.kind, "undecided");
  });
});
