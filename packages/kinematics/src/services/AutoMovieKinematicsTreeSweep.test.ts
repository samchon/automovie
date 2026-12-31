import type { IAutoMovieResolvedPose, IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieRigMass, IAutoMovieRigSolid } from "@automovie/interface";
import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { BALL_AND_SLIDE_RIG } from "../internal/test/BALL_AND_SLIDE_RIG";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { drawChain } from "../internal/test/drawChain";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

describe("One pass over a body", (): void => {
  test("a rest sweep returns only the requested links at their declared rest", () => {
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: EXCAVATOR_RIG }));
    const selected = AutoMovieKinematicsTreeSweep.rest(EXCAVATOR_RIG, new Set(["stick"]));
    assert.ok(selected);
    assert.deepEqual([...selected.keys()], ["stick"]);
    const { frames } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: {} }));
    const offset = 7 * rig.links.findIndex((one) => one.id === "stick");
    const { position } = selected.get("stick")!;
    for (const [i, value] of [position.x, position.y, position.z].entries())
      assert.ok(Math.abs(value + i + 1 - frames[offset + i]!) < 1e-10);
  });
  const pose = (rig: IAutoMovieResolvedRig, change: (value: number, index: number) => number = (value) => value): IAutoMovieResolvedPose.IBody => ({
    body: 0, root: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    values: Float64Array.from(rig.coordinates, (one, index) => change(one.rest, index)), velocity: null, rates: null,
  });
  const rigs = (): readonly IAutoMovieResolvedRig[] => [TWO_LEGGED_RIG, FOUR_LEGGED_RIG, EXCAVATOR_RIG]
    .map((rig) => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })));

  test("links stand where the joints put them", (): void => {
    const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: EXCAVATOR_RIG }));
    const boom: number = rig.coordinates.findIndex((one) => one.of === "boom");
    const { frames } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig, (value, index) => (index === boom ? -90 : value)), want: {} }));
    const stick: number = 7 * rig.links.findIndex((link) => link.id === "stick");
    const expected: readonly number[] = [1, 2 + 0.8 + 0.8 + 5, 3 + 0.9];
    expected.forEach((value, axis) => assert.ok(Math.abs((frames[stick + axis] ?? 0) - value) < 1e-9));
  });

  test("a derivative agrees with the difference of two frames", (): void => {
    for (const rig of rigs()) {
      const last: number = rig.links.length - 1;
      const base = pose(rig, (value, index) => value + 3 + index);
      const { derivatives } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: base, want: { derivatives: Int32Array.of(last) } }));
      const width: number = 6 + rig.coordinates.length;
      rig.coordinates.forEach((_, index) => {
        const at = (by: number): Float64Array => acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
          rig, want: {}, pose: { ...base, values: base.values.map((value, other) => (other === index ? value + by : value)) },
        })).frames;
        const [before, after] = [at(-1e-3), at(1e-3)];
        for (let axis = 0; axis < 3; axis += 1) {
          const slope: number = ((after[7 * last + axis] ?? 0) - (before[7 * last + axis] ?? 0)) / 2e-3;
          assert.ok(Math.abs((derivatives?.[0]?.[axis * width + 6 + index] ?? Number.NaN) - slope) < 1e-6);
        }
      });
    }
  });

  test("the change of an attitude, of a ball at any swing and of the common mass agree with differences", (): void => {
    const step: number = 1e-3;
    const lamp: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: BALL_AND_SLIDE_RIG }));
    const swings = [0, 1e-6, 90, 150, 178].flatMap((size) => [0, 77, 200, 311].map((way) => Float64Array.of(40, 0.3, size * Math.cos(way), size * Math.sin(way), 25)));
    const cases = [
      ...swings.map((values) => ({ rig: lamp, values })),
      ...rigs().map((rig) => ({ rig, values: Float64Array.from(rig.coordinates, (one, index) => one.rest + 4 - index / 3) })),
    ];
    for (const { rig, values } of cases) {
      const last: number = rig.links.length - 1;
      const width: number = 6 + rig.coordinates.length;
      const at = { ...pose(rig), values };
      const { derivatives, mass } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: at, want: { derivatives: Int32Array.of(last), mass: true } }));
      rig.coordinates.forEach((_, index) => {
        const [before, after] = [-step, step].map((by) => acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
          rig, want: { mass: true }, pose: { ...at, values: values.map((value, other) => (other === index ? value + by : value)) },
        })));
        assert.ok(before?.mass && after?.mass);
        const [b, a] = [before.frames.slice(7 * last + 3), after.frames.slice(7 * last + 3)];
        const back: Float64Array = Float64Array.of(-(b[0] ?? 0), -(b[1] ?? 0), -(b[2] ?? 0), b[3] ?? 0);
        const between: Float64Array = new Float64Array(4);
        const turned: Float64Array = new Float64Array(3);
        AutoMovieGeometryRotationVectorOperations.multiplyTurns(a, 0, back, 0, between, 0);
        AutoMovieGeometryRotationVectorOperations.vectorOfTurn(between[0] ?? 0, between[1] ?? 0, between[2] ?? 0, between[3] ?? 0, turned, 0);
        const centre: readonly number[] = [
          after.mass.centre.x - before.mass.centre.x, after.mass.centre.y - before.mass.centre.y, after.mass.centre.z - before.mass.centre.z,
        ];
        for (let axis = 0; axis < 3; axis += 1) {
          const degrees: number = ((turned[axis] ?? 0) * 180) / Math.PI / (2 * step);
          assert.ok(Math.abs((derivatives?.[0]?.[(3 + axis) * width + 6 + index] ?? Number.NaN) - degrees) < 1e-7);
          assert.ok(Math.abs((mass?.derivative[axis * width + 6 + index] ?? Number.NaN) - (centre[axis] ?? 0) / (2 * step)) < 1e-9);
        }
      });
    }
  });

  test("velocities are the change of the frames, and both momenta are the sums over the links", (): void => {
    const step: number = 1e-5;
    const { turnOfVector, turnVector } = AutoMovieGeometryRotationVectorOperations;
    const lamp: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: BALL_AND_SLIDE_RIG }));
    for (const rig of [lamp, ...rigs()]) {
      const rates: Float64Array = Float64Array.from(rig.coordinates, (one, index) => (one.motion === "slide" ? 0.2 : 30 - 7 * index));
      const values: Float64Array = Float64Array.from(rig.coordinates, (one, index) => one.rest + (one.motion === "slide" ? 0.1 : 5 + index));
      const velocity = { linear: { x: 0.3, y: -0.2, z: 1 }, angular: { x: 20, y: -35, z: 50 } };
      const { mass, velocities, frames } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: { ...pose(rig), values, rates, velocity }, want: { velocities: true, mass: true } }));
      assert.ok(velocities && mass);
      const [before, after] = [-step, step].map((by) => {
        const turn: Float64Array = new Float64Array(4);
        const share: number = (by * Math.PI) / 180;
        turnOfVector(share * velocity.angular.x, share * velocity.angular.y, share * velocity.angular.z, turn, 0);
        const root = {
          position: { x: 1 + by * velocity.linear.x, y: 2 + by * velocity.linear.y, z: 3 + by * velocity.linear.z },
          rotation: { x: turn[0] ?? 0, y: turn[1] ?? 0, z: turn[2] ?? 0, w: turn[3] ?? 1 },
        };
        return acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, want: {}, pose: { ...pose(rig), root, values: values.map((value, index) => value + by * (rates[index] ?? 0)) } })).frames;
      });
      const momentum: number[] = [0, 0, 0];
      const pushed: number[] = [0, 0, 0];
      rig.links.forEach((link, index) => {
        for (let axis = 0; axis < 3; axis += 1) {
          const slope: number = ((after?.[7 * index + axis] ?? 0) - (before?.[7 * index + axis] ?? 0)) / (2 * step);
          assert.ok(Math.abs((velocities[6 * index + axis] ?? Number.NaN) - slope) < 1e-7);
        }
        const own = rig.rig.links.find((one) => one.id === link.id)?.mass;
        assert.ok(own);
        // The link by itself: its centre against the common one, and its inertia times its turning speed in its own axes.
        const speed: readonly number[] = [3, 4, 5].map((axis) => ((velocities[6 * index + axis] ?? 0) * Math.PI) / 180);
        const [w0 = 0, w1 = 0, w2 = 0] = speed;
        const out: Float64Array = new Float64Array(12);
        turnVector(frames, 7 * index + 3, own.centre.x, own.centre.y, own.centre.z, out, 0);
        const [cx = 0, cy = 0, cz = 0] = out;
        const [rx, ry, rz] = [
          (frames[7 * index] ?? 0) + cx - mass.centre.x, (frames[7 * index + 1] ?? 0) + cy - mass.centre.y, (frames[7 * index + 2] ?? 0) + cz - mass.centre.z,
        ];
        const [vx, vy, vz] = [
          (velocities[6 * index] ?? 0) + w1 * cz - w2 * cy, (velocities[6 * index + 1] ?? 0) + w2 * cx - w0 * cz, (velocities[6 * index + 2] ?? 0) + w0 * cy - w1 * cx,
        ];
        [vx, vy, vz].forEach((speed, axis) => { pushed[axis] = (pushed[axis] ?? 0) + own.mass * speed; });
        const back: Float64Array = Float64Array.of(-(frames[7 * index + 3] ?? 0), -(frames[7 * index + 4] ?? 0), -(frames[7 * index + 5] ?? 0), frames[7 * index + 6] ?? 1);
        turnVector(back, 0, w0, w1, w2, out, 3);
        const [a = 0, b = 0, c = 0] = out.subarray(3);
        turnVector(
          frames, 7 * index + 3, own.moments.x * a + own.products.z * b + own.products.y * c, own.products.z * a + own.moments.y * b + own.products.x * c,
          own.products.y * a + own.products.x * b + own.moments.z * c, out, 6,
        );
        momentum[0] = (momentum[0] ?? 0) + own.mass * (ry * vz - rz * vy) + (out[6] ?? 0);
        momentum[1] = (momentum[1] ?? 0) + own.mass * (rz * vx - rx * vz) + (out[7] ?? 0);
        momentum[2] = (momentum[2] ?? 0) + own.mass * (rx * vy - ry * vx) + (out[8] ?? 0);
      });
      assert.ok(mass.velocity);
      for (const [axis, speed] of [mass.velocity.x, mass.velocity.y, mass.velocity.z].entries())
        assert.ok(Math.abs(speed * mass.mass - (pushed[axis] ?? 0)) < 1e-10 * mass.mass, rig.rig.id);
      const speeds: readonly number[] = [0.3, -0.2, 1, 20, -35, 50, ...rates];
      momentum.forEach((value, axis) => {
        const read: number = speeds.reduce((sum, speed, freedom) => sum + speed * (mass.turning[axis * speeds.length + freedom] ?? 0), 0);
        assert.ok(Math.abs(read - value) < 1e-10 * Math.max(1, Math.abs(value)) * (rig.mass ?? 1), `${rig.rig.id} ${read} ${value}`);
      });
    }
  });

  test.each([4, 8])("partial mass requests share one reduction for %i joints", (count) => {
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
      rig: drawChain("chain", Array.from({ length: count }, () => ({ length: 0.25 }))),
    }));
    const base = pose(rig, (_, i) => 10 - 3 * i);
    const zero = { x: 0, y: 0, z: 0 };
    const linear = { x: 1, y: -2, z: 3 };
    const angular = { x: 12, y: 19, z: -6 };
    const rates = Float64Array.from(base.values, (_, i) => i % 2 ? -7 : 9);
    for (const cut of [false, true]) {
      const first = count / 2;
      const active = cut ? first : count + 1;
      const moving = {
        ...base, rates, velocity: { linear, angular },
        ...(cut && { parted: [{ link: first, frame: base.root, velocity: null }] }),
      };
      let tensors = 0;
      const masses: IAutoMovieRigMass[] = rig.links.map(() => ({
        mass: 2, centre: { x: 0, y: 0.125, z: 0 }, products: zero,
        get moments() { ++tensors; return { x: 2, y: 1, z: 2 }; },
      }));
      const read = (mass: NonNullable<AutoMovieKinematicsTreeSweep.IWant["mass"]>, at: IAutoMovieResolvedPose.IBody = moving) => {
        tensors = 0;
        const swept = AutoMovieKinematicsTreeSweep.sweep({ rig, pose: at, masses, want: { mass } });
        assert.equal(swept.warnings, undefined);
        return acceptStaged(swept);
      };
      const whole = read(true).mass!;
      assert.equal(tensors, active);
      assert.equal(whole.mass, 2 * active);
      const common = { mass: whole.mass, centre: whole.centre };
      const centre = read("centre");
      assert.equal(tensors, 0);
      assert.equal(centre.mass, null);
      assert.deepEqual(centre.centre, common);
      const still = read("action", { ...moving, rates: new Float64Array(count), velocity: null });
      assert.equal(tensors, 0);
      assert.deepEqual(still.action, { ...common, velocity: zero, turning: zero });
      const speeds = [linear.x, linear.y, linear.z, angular.x, angular.y, angular.z, ...rates];
      const times = (matrix: Float64Array) => {
        const row = (i: number) => speeds.reduce((sum, speed, col) => sum + speed * matrix[i * speeds.length + col]!, 0);
        return { x: row(0), y: row(1), z: row(2) };
      };
      const action = { ...common, velocity: times(whole.derivative), turning: times(whole.turning) };
      const inertia = { ...common, turning: Float64Array.from({ length: 9 }, (_, i) =>
        whole.turning[Math.floor(i / 3) * speeds.length + 3 + i % 3]!) };
      for (const mode of ["inertia", "action", "actionInertia"] as const) {
        const result = read(mode);
        assert.equal(tensors, active);
        assert.equal(result.mass, null);
        assert.deepEqual(result.inertia, mode === "action" ? undefined : inertia);
        assert.deepEqual(result.action, mode === "inertia" ? undefined : action);
      }
      const bare = AutoMovieKinematicsTreeSweep.sweep({ rig, pose: moving, want: { mass: "actionInertia" } });
      const points = AutoMovieKinematicsTreeSweep.sweep({ rig, pose: moving, want: { mass: true, velocities: true } });
      assert.deepEqual(bare.warnings, points.warnings);
      const movingPoints = acceptStaged(bare);
      const fullPoints = acceptStaged(points).mass!;
      assert.equal(movingPoints.action!.mass, 0);
      assert.deepEqual(movingPoints.action!.centre, fullPoints.centre);
      assert.deepEqual(movingPoints.action!.velocity, fullPoints.velocity);
      assert.deepEqual(movingPoints.action!.turning, zero);
      assert.deepEqual(movingPoints.inertia!.turning, new Float64Array(9));
    }
  });

  test("a sliding action needs no tensor even beside a frame derivative", () => {
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: BALL_AND_SLIDE_RIG }));
    let tensors = 0;
    const masses = rig.links.map(({ id }) => {
      const own = BALL_AND_SLIDE_RIG.links.find((link) => link.id === id)!.mass!;
      return { ...own, get moments() { ++tensors; return own.moments; } };
    });
    const derivatives = Int32Array.of(rig.links.length - 1);
    const linear = { x: 2, y: -3, z: -1 };
    const still = { x: 0, y: 0, z: 0 };
    for (const rotate of [false, true]) {
      const angular = rotate ? { x: 3, y: -5, z: 9 } : still;
      const rates = Float64Array.from(rig.coordinates, ({ motion }) => !rotate && motion === "slide" ? 0.7 : 0);
      const at = { ...pose(rig), velocity: { linear, angular }, rates };
      const request = { rig, masses, pose: at };
      const want = { derivatives, velocities: true };
      const whole = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ ...request, want: { ...want, mass: true } }));
      tensors = 0;
      const partial = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ ...request, want: { ...want, mass: "action" } }));
      assert.equal(tensors, rotate ? masses.length : 0);
      assert.deepEqual(partial.derivatives, whole.derivatives);
      assert.deepEqual(partial.velocities, whole.velocities);
      assert.deepEqual(partial.action!.velocity, whole.mass!.velocity);
      const speeds = [linear.x, linear.y, linear.z, angular.x, angular.y, angular.z, ...rates];
      const row = (i: number) => speeds.reduce((sum, speed, col) =>
        sum + speed * whole.mass!.turning[i * speeds.length + col]!, 0);
      assert.deepEqual(partial.action!.turning, { x: row(0), y: row(1), z: row(2) });
      assert.notDeepEqual(partial.action!.turning, still);
      const alone = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ ...request, want: { mass: "action" } }));
      assert.deepEqual(alone.action, partial.action);
    }
  });

  test("a nested sweep cannot change the outer selection of links", () => {
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: TWO_LEGGED_RIG }));
    const base = pose(rig);
    const last = rig.links.length - 1;
    const want = { links: Int32Array.of(last), derivatives: Int32Array.of(last) };
    const expected = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: base, want }));
    let nested = false;
    const outer = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig, want, pose: {
        ...base,
        get root() {
          if (!nested) {
            nested = true;
            const inner = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
              rig, pose: base, want: { links: Int32Array.of(0) },
            }));
            assert.ok(Number.isNaN(inner.frames[7 * last]));
          }
          return base.root;
        },
      },
    }));
    assert.ok(nested);
    assert.ok(Number.isFinite(outer.frames[7 * last]));
    assert.deepEqual(outer, expected);
  });

  test("a box that turns about its centre has the momentum of a box", (): void => {
    const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
      rig: {
        type: "rig", id: "box",
        links: [{ id: "box", solids: [], mass: { mass: 24, centre: { x: 0, y: 0, z: 0 }, moments: { x: 50, y: 40, z: 26 }, products: { x: 0, y: 0, z: 0 } } }],
      },
    }));
    const { mass } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: { mass: true } }));
    // 24 kg of 2 by 3 by 4 m, one degree per second about each axis.
    [50, 40, 26].forEach((moment, axis) => assert.ok(Math.abs((mass?.turning[6 * axis + 3 + axis] ?? 0) - (moment * Math.PI) / 180) < 1e-12));
    for (let axis = 0; axis < 3; axis += 1) for (let shift = 0; shift < 3; shift += 1) assert.equal(Math.abs(mass?.turning[6 * axis + shift] ?? 1), 0);
  });

  test("links that nobody reads are not computed, and the others keep their bits", (): void => {
    const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: TWO_LEGGED_RIG }));
    const whole = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: {} })).frames;
    const last: number = rig.links.length - 1;
    const some = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: { links: Int32Array.of(last) } })).frames;
    const above: Set<number> = new Set();
    for (let link: number = last; link >= 0; link = rig.links[link]?.parent ?? -1) above.add(link);
    assert.ok(above.size < rig.links.length);
    rig.links.forEach((_, link) => {
      for (let entry = 7 * link; entry < 7 * link + 7; entry += 1) assert.ok(Object.is(some[entry], above.has(link) ? whole[entry] : Number.NaN));
    });
  });

  test("speeds that nobody states are 0, and that is told only when velocities are asked", (): void => {
    const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: EXCAVATOR_RIG }));
    const answer = AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: { velocities: true } });
    assert.ok(acceptStaged(answer).velocities!.every((one) => one === 0));
    assert.deepEqual(answer.warnings?.map(({ kind, severity }) => [kind, severity]), [["missing", "warning"]]);
    assert.equal(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: {} }).warnings, undefined);
  });

  test("the centre of mass is the mean of the links", (): void => {
    for (const rig of rigs()) {
      const { frames, mass } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: { mass: true } }));
      const height: number = rig.links.reduce((sum, link, index) => {
        const own = rig.rig.links.find((one) => one.id === link.id)?.mass;
        const arm: Float64Array = new Float64Array(3);
        AutoMovieGeometryRotationVectorOperations.turnVector(frames, 7 * index + 3, own?.centre.x ?? 0, own?.centre.y ?? 0, own?.centre.z ?? 0, arm, 0);
        return sum + (own?.mass ?? 0) * ((frames[7 * index + 1] ?? 0) + (arm[1] ?? 0));
      }, 0);
      assert.ok(Math.abs((mass?.centre.y ?? 0) - height / (rig.mass ?? 1)) < 1e-9);
    }
  });

  test("a mass that nobody states is that of the solids in water, and a warning names it", (): void => {
    const box = (id: string, x: number): IAutoMovieRigSolid => ({
      kind: "box", id, material: "steel", halfExtents: { x: 0.1, y: 0.2, z: 0.3 }, transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const link = (id: string, solids: readonly IAutoMovieRigSolid[], mass: IAutoMovieRigMass | null) => ({ id, mass, solids });
    const half: IAutoMovieRigMass = { mass: 48, centre: { x: 0, y: 0, z: 0 }, moments: { x: 1, y: 1, z: 1 }, products: { x: 0, y: 0, z: 0 } };
    const rigged = (links: IAutoMovieRig["links"]): IAutoMovieResolvedRig => acceptStaged(AutoMovieKinematicsRigAdmission.admit({
      rig: {
        ...GROUND_RIG, id: "pair", sites: [], materials: [{ id: "steel" }], links,
        joints: [{ id: "arm", parent: "a", child: "b", frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, motion: { type: "axes", axes: [] } }],
      },
    }));
    const weigh = (rig: IAutoMovieResolvedRig) => AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: { mass: true } });
    // The box has 0.2 x 0.4 x 0.6 m, so 48 kg of water.
    const assumed = weigh(rigged([link("a", [], half), link("b", [box("b", 0.5)], null)]));
    const { mass, centre } = acceptStaged(assumed).mass!;
    assert.ok(Math.abs(mass - 96) < 1e-9);
    // The two centres lie at 1 and 2.5 m in world coordinates.
    assert.ok(Math.abs(centre.x - 1.75) < 1e-9);
    assert.deepEqual(assumed.warnings?.map(({ kind, segments }) => [kind, segments]), [["missing", ["links", 1, "mass"]]]);
    // Without a mass and a solid both links count alike for the centre, and nothing else.
    const nothing = weigh(rigged([link("a", [], null), link("b", [], null)]));
    const none = acceptStaged(nothing).mass!;
    assert.equal(none.mass, 0);
    assert.ok(Math.abs(none.centre.x - 1.5) < 1e-12);
    assert.ok([...none.derivative].every(Number.isFinite) && none.turning.every((one) => one === 0));
    assert.equal(nothing.warnings?.length, 3);
  });

  test("a body is weighed only when that is asked", (): void => {
    const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: GROUND_RIG }));
    assert.equal(acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: {} })).mass, null);
    // The ground slab displaces 100 by 100 by 1 cubic metres of water.
    const weighed = AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: { mass: true } });
    assert.equal(acceptStaged(weighed).mass?.mass, 10_000_000);
    assert.deepEqual(weighed.warnings?.map(({ kind }) => kind), ["missing"]);
  });

  test("sweep skips mass reads without want.mass or when reusing masses, and rest/sweep preserve edit/restore parity", (): void => {
    const baseRig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: EXCAVATOR_RIG }));
    let massReads = 0;
    const watchedRig: IAutoMovieResolvedRig = {
      ...baseRig,
      rig: {
        ...baseRig.rig,
        links: baseRig.rig.links.map((link) => ({
          ...link,
          get mass() {
            ++massReads;
            return link.mass;
          },
        })),
      },
    };
    const neutral = pose(watchedRig);
    const noMass = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig: watchedRig, pose: neutral, want: { links: Int32Array.of(0) } }));
    assert.equal(massReads, 0);
    assert.equal(noMass.mass, null);

    // Precomputed masses are reused without re-reading rig link masses.
    const reused = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig: watchedRig,
      pose: neutral,
      want: { mass: true },
      masses: Array.from(baseRig.rig.links, (_, i) => ({
        mass: i === 0 ? 10 : 0,
        centre: { x: 0, y: 0, z: 0 },
        moments: { x: 1, y: 1, z: 1 },
        products: { x: 0, y: 0, z: 0 },
      })),
    }));
    assert.equal(massReads, 0);
    assert.equal(reused.mass?.mass, 10);

    // Rest sweep and posed sweep preserve edit and restore parity.
    const names = baseRig.rig.links.map(({ id }) => id);
    const restA = AutoMovieKinematicsTreeSweep.rest(baseRig.rig, new Set([names[0]!, names[1]!]));
    const restB = AutoMovieKinematicsTreeSweep.rest(baseRig.rig, new Set([names[0]!]));
    const restRestored = AutoMovieKinematicsTreeSweep.rest(baseRig.rig, new Set([names[0]!, names[1]!]));
    assert.ok(restA !== null && restB !== null && restRestored !== null);
    assert.deepEqual(restRestored, restA);
    const editedPose = { ...neutral, values: Float64Array.from(neutral.values, (v, i) => (i === 0 ? v + 10 : v)) };
    const sweptA = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig: baseRig, pose: neutral, want: { mass: true } }));
    const sweptB = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig: baseRig, pose: editedPose, want: { mass: true } }));
    const sweptRestored = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig: baseRig, pose: neutral, want: { mass: true } }));
    assert.notDeepEqual(sweptB.frames, sweptA.frames);
    assert.deepEqual(sweptRestored, sweptA);

    // Direct velocity sweep (velocities without derivatives) matches full Jacobian velocity sweep bit-for-bit (Object.is) across ball/hinge/slide joints.
    const movingPose = {
      ...neutral,
      root: { position: { x: 0.25, y: 0.5, z: 1 }, rotation: neutral.root.rotation },
      velocity: { linear: { x: 0.3, y: -0.2, z: 0.5 }, angular: { x: 12, y: -18, z: 7 } },
      values: Float64Array.from(neutral.values, (_, i) => (i % 3 === 0 ? 15 : i % 3 === 1 ? -10 : 5)),
      rates: Float64Array.from(neutral.values, (_, i) => (i % 2 === 0 ? 25 : -15)),
    };
    const direct = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig: baseRig,
      pose: movingPose,
      want: { velocities: true },
    }));
    const withDeriv = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig: baseRig,
      pose: movingPose,
      want: { velocities: true, derivatives: Int32Array.of(baseRig.links.length - 1) },
    }));
    assert.deepEqual(direct.frames, withDeriv.frames);
    assert.ok(direct.velocities !== null && withDeriv.velocities !== null);
    for (let i = 0; i < direct.velocities.length; ++i) {
      assert.ok(
        Object.is(direct.velocities[i], withDeriv.velocities[i]),
        `velocity[${i}] direct=${direct.velocities[i]} deriv=${withDeriv.velocities[i]}`,
      );
    }
    // Also verify bit-for-bit Object.is parity on BALL_AND_SLIDE_RIG and a stationary-parent axes turn + mixed slide+turn joint.
    const lampRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: BALL_AND_SLIDE_RIG }));
    const lampPose = {
      body: 0,
      root: { position: { x: 0.15, y: 0.5, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      velocity: { linear: { x: -0.2, y: 0.4, z: 0.1 }, angular: { x: 9, y: -14, z: 6 } },
      values: Float64Array.of(35, 0.25, 20, -15, 30),
      rates: Float64Array.of(22, -0.45, 18, -27, 11),
    };
    const lampDirect = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig: lampRig,
      pose: lampPose,
      want: { velocities: true },
    }));
    const lampDeriv = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig: lampRig,
      pose: lampPose,
      want: { velocities: true, derivatives: Int32Array.of(2) },
    }));
    assert.deepEqual(lampDirect.frames, lampDeriv.frames);
    assert.ok(lampDirect.velocities !== null && lampDeriv.velocities !== null);
    for (let i = 0; i < lampDirect.velocities.length; ++i) {
      assert.ok(
        Object.is(lampDirect.velocities[i], lampDeriv.velocities[i]),
        `lamp velocity[${i}] direct=${lampDirect.velocities[i]} deriv=${lampDeriv.velocities[i]}`,
      );
    }

    const mixedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
      rig: {
        type: "rig",
        id: "mixed-hinge-slide",
        links: [
          { id: "root", solids: [], mass: null },
          { id: "hinge", solids: [], mass: null },
          { id: "slider", solids: [], mass: null },
        ],
        joints: [
          {
            id: "hingeJoint",
            parent: "root",
            child: "hinge",
            frame: { position: { x: 0, y: 0.5, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [
                { id: "spin", motion: "turn", direction: { x: 0, y: 0.8, z: 0.6 }, range: { least: -180, most: 180 }, rest: 0 },
              ],
            },
          },
          {
            id: "slideJoint",
            parent: "hinge",
            child: "slider",
            frame: { position: { x: 0.2, y: 0.3, z: -0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [
                { id: "preTurn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -180, most: 180 }, rest: 0 },
                { id: "reach", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: 0 },
                { id: "postTurn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -180, most: 180 }, rest: 0 },
              ],
            },
          },
        ],
      },
    }));
    const mixedPose = {
      body: 0,
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      velocity: null,
      values: Float64Array.of(12, 23, 0.35, -17),
      rates: Float64Array.of(40, -15, 0.6, 22),
    };
    const mixedDirect = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig: mixedRig,
      pose: mixedPose,
      want: { velocities: true },
    }));
    const mixedDeriv = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig: mixedRig,
      pose: mixedPose,
      want: { velocities: true, derivatives: Int32Array.of(2) },
    }));
    assert.deepEqual(mixedDirect.frames, mixedDeriv.frames);
    assert.ok(mixedDirect.velocities !== null && mixedDeriv.velocities !== null);
    for (let i = 0; i < mixedDirect.velocities.length; ++i) {
      assert.ok(
        Object.is(mixedDirect.velocities[i], mixedDeriv.velocities[i]),
        `mixed velocity[${i}] direct=${mixedDirect.velocities[i]} deriv=${mixedDeriv.velocities[i]}`,
      );
    }
  });
});
