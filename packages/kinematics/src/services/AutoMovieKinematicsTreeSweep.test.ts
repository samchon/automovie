import type { IAutoMovieResolvedPose, IAutoMovieResolvedRig } from "@automovie/interface";
import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { BALL_AND_SLIDE_RIG } from "../internal/test/BALL_AND_SLIDE_RIG";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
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

  test("the change of an attitude and of a ball at any swing agree with finite differences", (): void => {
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
      assert.equal(mass, null);
      rig.coordinates.forEach((_, index) => {
        const [before, after] = [-step, step].map((by) => acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
          rig, want: {}, pose: { ...at, values: values.map((value, other) => (other === index ? value + by : value)) },
        })));
        assert.ok(before && after);
        const [b, a] = [before.frames.slice(7 * last + 3), after.frames.slice(7 * last + 3)];
        const back: Float64Array = Float64Array.of(-(b[0] ?? 0), -(b[1] ?? 0), -(b[2] ?? 0), b[3] ?? 0);
        const between: Float64Array = new Float64Array(4);
        const turned: Float64Array = new Float64Array(3);
        AutoMovieGeometryRotationVectorOperations.multiplyTurns(a, 0, back, 0, between, 0);
        AutoMovieGeometryRotationVectorOperations.vectorOfTurn(between[0] ?? 0, between[1] ?? 0, between[2] ?? 0, between[3] ?? 0, turned, 0);
        for (let axis = 0; axis < 3; axis += 1) {
          const degrees: number = ((turned[axis] ?? 0) * 180) / Math.PI / (2 * step);
          assert.ok(Math.abs((derivatives?.[0]?.[(3 + axis) * width + 6 + index] ?? Number.NaN) - degrees) < 1e-7);
        }
      });
    }
  });

  test("velocities are the change of the frames and mass queries return null without mass computation", (): void => {
    const step: number = 1e-5;
    const { turnOfVector } = AutoMovieGeometryRotationVectorOperations;
    const lamp: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: BALL_AND_SLIDE_RIG }));
    for (const rig of [lamp, ...rigs()]) {
      const rates: Float64Array = Float64Array.from(rig.coordinates, (one, index) => (one.motion === "slide" ? 0.2 : 30 - 7 * index));
      const values: Float64Array = Float64Array.from(rig.coordinates, (one, index) => one.rest + (one.motion === "slide" ? 0.1 : 5 + index));
      const velocity = { linear: { x: 0.3, y: -0.2, z: 1 }, angular: { x: 20, y: -35, z: 50 } };
      const { mass, velocities } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: { ...pose(rig), values, rates, velocity }, want: { velocities: true, mass: true } }));
      assert.ok(velocities);
      assert.equal(mass, null);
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
      rig.links.forEach((_, index) => {
        for (let axis = 0; axis < 3; axis += 1) {
          const slope: number = ((after?.[7 * index + axis] ?? 0) - (before?.[7 * index + axis] ?? 0)) / (2 * step);
          assert.ok(Math.abs((velocities[6 * index + axis] ?? Number.NaN) - slope) < 1e-7);
        }
      });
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

  test("mass reduction modes return null without reading link masses", (): void => {
    const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: GROUND_RIG }));
    for (const mode of [true, "centre", "inertia", "action", "actionInertia"] as const) {
      const swept = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: { mass: mode } }));
      assert.equal(swept.mass, null);
      assert.equal(swept.centre, undefined);
      assert.equal(swept.inertia, undefined);
      assert.equal(swept.action, undefined);
    }
  });

  test("sweep skips mass reads and rest/sweep preserve edit/restore parity", (): void => {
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

    const askedMass = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig: watchedRig,
      pose: neutral,
      want: { mass: true },
    }));
    assert.equal(massReads, 0);
    assert.equal(askedMass.mass, null);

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
