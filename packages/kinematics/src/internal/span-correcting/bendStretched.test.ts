import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { recallPoses } from "../target-solving/recallPoses";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { ISolvedKnot } from "./ISolvedKnot";
import { bendStretched } from "./bendStretched";

const OPEN = { type: "open" } as const;
const MIDDLE = 0.5;

/** Degrees by which the first hinge of a limb leans at the known second beside the middle. The second one bends back by twice that. */
const LEAN = 10;

describe("bendStretched", (): void => {
  // The limb is straight in the middle. One second beside it lies in the hold and tells how it bends, the other lies outside.
  for (const [name, length] of [["a leg", 0.4375], ["a boom", 3]] as const)
    for (const [way, from, to, inside, outside] of [["behind", 0.2, 1, 1, 0.1], ["ahead of", 0, 0.8, 0, 0.9]] as const) {
      const solve = (
        begin: number,
        end: number,
        isKeyed: boolean = false,
        returnAngle: number = 0,
        lean: number = LEAN,
        splitBase: boolean = false,
        limits?: { readonly speed?: number; readonly acceleration?: number },
        closingVelocity: number = 0,
      ): ISolvedKnot => {
        const baseRig = createReachRig("limb", ["x", "x"], length, 0);
        const rig = limits === undefined
          ? baseRig
          : {
              ...baseRig,
              joints: baseRig.joints?.map((joint) =>
                joint.motion.type === "axes"
                  ? {
                      ...joint,
                      motion: {
                        ...joint.motion,
                        axes: joint.motion.axes.map((axis) => ({
                          ...axis,
                          ...(limits.speed !== undefined ? { speed: limits.speed } : {}),
                          ...(limits.acceleration !== undefined ? { acceleration: limits.acceleration } : {}),
                        })),
                      },
                    }
                  : joint,
              ),
            };
        const timed = timeStaging({
          ...TRIAL_SETTING, id: "bends", end: atMoment("end"),
          bodies: [placeBody("limb", rig, {}, true)],
          statements: [momentAt("begin", 0), momentAt("from", begin), momentAt("to", end), momentAt("end", 1), {
            type: "relation", id: "plant", meet: "frames", during: spanOf(atMoment("from"), atMoment("to")),
            a: offsetFrom({ type: "world" }, { x: 0, y: 0, z: 2 * length }), b: onBody("limb", "tip"),
            hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN },
          }, ...(isKeyed ? [momentAt("middle", MIDDLE), {
            type: "keys" as const, id: "straightens", body: "limb", pace: { type: "keyed" as const },
            keys: ["begin", "middle", "end"].map((name) => ({ at: atMoment(name), values: ["h0", "h1"].map((of) => ({ of, value: 0 })) })),
          }] : [])],
        });
        const plant: number = timed.staging.statements.findIndex((one) => one.statement.id === "plant");
        const life = { start: 0, end: 1 };
        const poseOf = (
          values: readonly number[],
          rates: readonly number[],
          vz: number = 0,
        ): IAutoMovieResolvedPose => ({
          bodies: [{
            body: 0, root: TRIAL_ORIGIN, values: Float64Array.from(values), rates: Float64Array.from(rates),
            velocity: { linear: { x: 0, y: 0, z: vz }, angular: { x: 0, y: 0, z: 0 } },
          }],
        });
        const knotOf = (second: number, pose: IAutoMovieResolvedPose): ISolvedKnot => ({ second, pose, asked: [], parts: [] });
        const knots: readonly ISolvedKnot[] = [
          { ...knotOf(MIDDLE, poseOf([0, 0], [0, 0], closingVelocity)), yields: Int32Array.of(plant) },
          knotOf(inside, poseOf([-lean, 2 * lean], [
            returnAngle / (2 * (inside - MIDDLE)), -returnAngle / (inside - MIDDLE),
          ])),
          knotOf(outside, poseOf([0, 0], [0, 0])),
        ].sort((a, b) => a.second - b.second);
        const mid = (MIDDLE + inside) / 2;
        const flat = splitBase
          ? {
              kind: "scalar" as const,
              width: 1 as const,
              times: Float64Array.of(0, mid, 1),
              coefficients: new Float64Array(8),
            }
          : null;
        const pieces = [{
          body: 0, interval: life, holder: -1, place: standCurve("place", [0, 0, 0], life), attitude: standCurve("attitude", [0, 0, 0, 1], life),
          coordinates: [flat, flat], still: new Float64Array(2),
        }];
        const unknowns = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }];
        let calls = 0;
        const play = { ...timed, passes: { ...timed.passes, ...recallPoses({
          solvePose: (unit, request) => {
            ++calls;
            return timed.passes.solvePose(unit, request);
          },
        }) } };
        const read = (all: readonly ISolvedKnot[]) =>
          acceptStaged(bendStretched(play, { pieces }, { interval: life, unknowns }, all));
        const cold = read(knots);
        const count = calls;
        assert.ok(count > 0);
        assert.deepEqual(read(knots), cold);
        assert.equal(calls, count);
        const changed = knots.map((one) => one.second === inside
          ? knotOf(inside, poseOf([-LEAN / 2, LEAN], [0, 0]))
          : one);
        const edited = read(changed);
        assert.ok(calls > count);
        assert.deepEqual(edited, acceptStaged(bendStretched(timed, { pieces }, { interval: life, unknowns }, changed)));
        return cold.find(({ second }) => second === MIDDLE)!;
      };
      const mean: number = LEAN / (inside - MIDDLE);
      // The ends stand at the straight chain, so the square of a bend that comes to rest is `3 s^2 - 2 s^3`, 7/27 at a third of the way.
      const rested: number = (27 * Math.sqrt(7 / 27) - 7) / 4;

      test(`a one-sided bend ${way} a straight ${name} keeps the earlier solution if its cubic crosses a stop`, () => {
        const atEdge = (angle: number, lean: number = LEAN, splitBase: boolean = false) => {
          const knot = way === "behind"
            ? solve(MIDDLE, 1, false, angle, lean, splitBase)
            : solve(0, MIDDLE, false, angle, lean, splitBase);
          const [held, free] = way === "behind" ? [knot.pose, knot.before] : [knot.before ?? knot.pose, knot.pose];
          assert.ok(!free || free.bodies[0]!.rates!.every((v) => v === 0));
          return held.bodies[0]!.rates!;
        };
        // A shank that returns with its mean rate sets out with 2.058 times that rate. Its cubic then
        // peaks at 1.090 times its last value, and the old one, which sets out at rest, at 1.053 times.
        const leaves: number = (27 * Math.sqrt(11 / 27) - 9) / 4;
        // At lean 80 deg (shank 160 deg) the old cubic peaks at 168.6 deg <= 170 and the new one at 174.4 deg.
        // Reject the entire pair so the straight foot retains its velocity.
        assert.deepEqual([...atEdge(160, 80)], [0, 0]);
        // An interior base knot between the two solved seconds does not change the cubic.
        assert.deepEqual([...atEdge(160, 80, true)], [0, 0]);
        // A control point outside the range is insufficient evidence.
        // At lean 70 deg the far control stands at 140 * 4 / 3 = 187 deg, but the vertex is at 152.6 deg.
        const kept = atEdge(140, 70);
        near(kept[1]! / mean, 14 * leaves, 0.02, "the returning shank");
        near(kept[0]! / mean, -7 * leaves, 0.02, "the other hinge follows");
        // An ongoing hold uses one shared rate on both sides and still rejects a stop crossing.
        const ongoing = solve(from, to, false, 160, 80);
        assert.equal(ongoing.before, undefined);
        assert.deepEqual([...ongoing.pose.bodies[0]!.rates!], [0, 0]);
      });

      test(`a one-sided bend ${way} a straight ${name} keeps the earlier solution if its cubic exceeds a joint speed or acceleration limit`, () => {
        const atEdge = (
          limits: { readonly speed?: number; readonly acceleration?: number },
          closingVelocity: number = 0,
        ): Float64Array => {
          const knot = way === "behind"
            ? solve(MIDDLE, 1, false, 0, LEAN, false, limits, closingVelocity)
            : solve(0, MIDDLE, false, 0, LEAN, false, limits, closingVelocity);
          const held = way === "behind" ? knot.pose : (knot.before ?? knot.pose);
          return held.bodies[0]!.rates!;
        };
        // At lean 10 deg over 0.5 s from rest, the original cubic peaks at 60 deg/s while
        // the stretched-limb tangent starts at 2 * rested * 20 ≈ 67.5 deg/s.
        assert.deepEqual([...atEdge({ speed: 64 })], [0, 0]);
        near(atEdge({ speed: 80 })[1]!, 2 * rested * mean, 0.02 * Math.abs(mean), "accepted under higher speed limit");
        // With the root closing at full rate (closing = 3), the stretched-limb tangent raises
        // endpoint acceleration from 6 * 40 / 0.5 = 480 deg/s2 to ~772 deg/s2.
        const closingVelocity: number = (inside - MIDDLE > 0 ? 1 : -1) * 0.2 * length;
        assert.deepEqual([...atEdge({ acceleration: 600 }, closingVelocity)], [0, 0]);
        const fast: Float64Array = atEdge({ acceleration: 900 }, closingVelocity);
        assert.ok(Math.abs(fast[1]!) > 3 * Math.abs(2 * mean), JSON.stringify([...fast]));
      });

      for (const isKeyed of [false, true])
        test(`${name} that is straight inside of its hold has one rate where only the second ${way} it is held too${isKeyed ? ", whatever the weaker keys of its joints ask" : ""}`, (): void => {
          const { before, pose } = solve(from, to, isKeyed);
          assert.equal(before, undefined);
          [-rested * mean, 2 * rested * mean].forEach((rate, k) => near(pose.bodies[0]!.rates![k]!, rate, 0.02 * Math.abs(mean), `The rate of hinge ${k}`));
        });

      test(`${name} that is straight where its hold ${way === "behind" ? "begins" : "ends"} has a rate for each side`, (): void => {
        const { before, pose } = way === "behind" ? solve(MIDDLE, 1) : solve(0, MIDDLE);
        const [held, free] = way === "behind" ? [pose, before!] : [before!, pose];
        near(held.bodies[0]!.rates![1]!, 2 * rested * mean, 0.02 * Math.abs(mean), "The held side");
        near(free.bodies[0]!.rates![1]!, 0, 1e-9, "The free side");
      });
    }
});
