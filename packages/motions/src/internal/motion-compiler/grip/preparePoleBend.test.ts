import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { HUMAN_SEQUENTIAL_CONVEX_DEFAULTS } from "../coupled/HUMAN_SEQUENTIAL_CONVEX_DEFAULTS";
import { createHumanSequentialConvexProblem } from "../coupled/createHumanSequentialConvexProblem";
import { prepareHumanSequentialConvexMinimise } from "../coupled/prepareHumanSequentialConvexMinimise";
import { preparePoleBend } from "./preparePoleBend";
import { prepareRodBendCost } from "./prepareRodBendCost";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** A hinge's frame, whose `+Y` is the axis it turns about: the chain's `+X`. */
const HINGE: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: -Math.SQRT1_2,
  w: Math.SQRT1_2,
};
const DEGREE: number = Math.PI / 180;

describe("prepareRodBendCost", () => {
  test("prices a hinge at its rigidity over its dual length", () => {
    // `_split_cable_material_force_law_matches_ei_gj` of newton/tests/
    // test_cable.py: a joint's torque is `EI / h * 2 tan(a / 2) / cos(a / 2)^2`.
    const { weights, linearise } = prepareRodBendCost([0, 0.08, 0.16]);
    const [row] = linearise!([0.031]);
    const torque: number = (weights![0]! / 0.16) * row!.value * row!.slope[0]!;
    const expected: number =
      ((1 / 0.08) * 2 * Math.tan(0.0155)) / Math.cos(0.0155) ** 2;
    assert.ok(Math.abs(torque - expected) <= 1e-5 * expected);
  });

  test("spreads a fixed end turn evenly over even links", () => {
    // The bend rows of newton/examples/vbd/example_cable_bend_twist_analytic.py:
    // fourteen links whose last is turned by 30, 60 and 90 degrees.
    const places: readonly number[] = Array.from({ length: 15 }, (_, i) => 0.1 * i);
    for (const target of [30, 60, 90]) {
      const { x } = prepareHumanSequentialConvexMinimise(
        createHumanSequentialConvexProblem({
          costs: [prepareRodBendCost(places)],
          constraints: [
            {
              equality: true,
              g: (angles) => [
                angles.reduce((sum, angle) => sum + angle, 0) - target * DEGREE,
              ],
            },
          ],
          low: new Array<number>(13).fill(-Infinity),
          high: new Array<number>(13).fill(Infinity),
        }),
        {
          ...HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
          minTrustBoxSize: 1e-5,
          minApproxImprove: 1e-10,
        },
      )(places.slice(2).map((place) => place / 10));
      for (const angle of x)
        assert.ok(Math.abs(angle - (target * DEGREE) / 13) < 0.02 * DEGREE);
    }
  });
});

describe("preparePoleBend", () => {
  test("rests along the elastica of a slender rod", () => {
    const length: number = 3;
    const places: readonly number[] = Array.from({ length: 31 }, (_, i) => (length * (i + 1)) / 32);
    const bend = fitter(places, places.map(() => 45), length);
    for (const share of [0.98, 0.9, 0.75, 0.6]) {
      const turns: readonly number[] = bend(share * length);
      const slope = AutoMovieCoreMath.preparePinnedElasticaSlope(
        AutoMovieCoreMath.preparePinnedElasticaParameter()(share),
      );
      turns.forEach((turn: number, i: number): void => {
        const expected: number = (slope((i + 0.5) / 32) - slope((i + 1.5) / 32)) / DEGREE;
        assert.ok(
          Math.abs(turn - expected) < 0.25,
          `hinge ${i} turns ${turn} and not ${expected} at ${share}`,
        );
      });
    }
  });

  test("balances its end load at every free hinge of uneven links and limits", () => {
    const places: readonly number[] = [0.1, 0.35, 0.5, 0.95, 1.2, 1.3, 1.75, 2.1];
    const limits: readonly number[] = [40, 12, 40, 9, 40, 5, 14, 40];
    const length: number = 2.4;
    const ends: readonly number[] = [0, ...places, length];
    const { tip } = prepared(places, limits, length);
    const bend = fitter(places, limits, length);
    const stopped: Set<number> = new Set();
    for (const share of [0.999, 0.99, 0.95, 0.9, 0.85, 0.8]) {
      const turns: readonly number[] = bend(share * length);
      const reached: IAutoMovieVector3 = requireMotionValue(tip(turns, 0));
      const across: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(reached, {
        x: 0,
        y: length,
        z: 0,
      });
      assert.ok(
        Math.abs(AutoMovieCoreVector3.length(across) - share * length) <= 1e-4,
        `the ends stand ${share} of the length apart`,
      );
      const frames = chain(places, turns);
      // Statics: the load along the line of the ends bends each hinge by its
      // offset from that line, and a stopped hinge takes no more than its limit.
      const loads: readonly number[] = turns.map((turn: number, i: number): number => {
        const offset: number = AutoMovieCoreVector3.length(
          AutoMovieCoreVector3.cross(
            AutoMovieCoreVector3.normalize(across),
            AutoMovieCoreVector3.subtract(reached, frames[i]!.translation),
          ),
        );
        const half: number = (turn * DEGREE) / 2;
        const dual: number = (ends[i + 2]! - ends[i]!) / 2;
        return (2 * Math.tan(half)) / Math.cos(half) ** 2 / dual / offset;
      });
      const free: readonly number[] = loads.filter(
        (_: number, i: number): boolean => turns[i]! < limits[i]! - 0.05,
      );
      const load: number = free.reduce((sum, one) => sum + one, 0) / free.length;
      loads.forEach((one: number, i: number): void => {
        assert.ok(turns[i]! >= -1e-9 && turns[i]! <= limits[i]! + 1e-9);
        if (turns[i]! >= limits[i]! - 0.05) {
          stopped.add(i);
          assert.ok(one <= load * 1.05, `hinge ${i} stops past its load`);
        } else
          assert.ok(
            Math.abs(one - load) <= 0.05 * load,
            `hinge ${i} carries ${one} and not ${load} at ${share}`,
          );
      });
    }
    assert.ok(stopped.size > 0, "some hinge stops at its limit");
  });

  test("refuses a distance outside what the hinges reach and names the range", () => {
    const places: readonly number[] = [0.5, 1, 1.5];
    const limits: readonly number[] = [20, 20, 20];
    const { fit, tip } = prepared(places, limits, 2);
    const least: number = AutoMovieCoreVector3.distance(
      requireMotionValue(tip(limits, 0)),
      { x: 0, y: 2, z: 0 },
    );
    for (const chord of [2.1, least - 0.1]) {
      const { kind, axis, feasible } = readMotionFinding(fit(chord, 0));
      assert.deepEqual([kind, axis], ["reach", "vault.props.plant"]);
      assert.ok(feasible?.kind === "range" && feasible.maximum === 2);
      if (chord < 2) assert.ok(Math.abs(feasible.minimum! - least) < 2e-3);
    }
    assert.deepEqual(requireMotionValue(fit(2, 0)), [0, 0, 0]);
  });
});

/** The fitted turns of a chain, in degrees. */
function fitter(
  places: readonly number[],
  limits: readonly number[],
  length: number,
): (chord: number) => readonly number[] {
  const { fit } = prepared(places, limits, length);
  return (chord) => requireMotionValue(fit(chord, 0));
}

/** The bend of a straight chain held at its top. */
function prepared(
  places: readonly number[],
  limits: readonly number[],
  length: number,
) {
  return requireMotionValue(
    preparePoleBend(createChain(places, limits), { x: 0, y: length, z: 0 }, "vault", 0),
  );
}

/** A chain along `+Y` with a hinge at each place and its own limit. */
function createChain(
  places: readonly number[],
  limits: readonly number[],
): IAutoMovieMotionHumanProp {
  const affordances = (turns: readonly number[]): IAutoMovieAffordance[] => {
    const posed: readonly IAutoMovieAffordance["frame"][] = chain(places, turns);
    return [
      { id: "tip", kind: "surface", extent: null, frame: posed.at(-1)! },
      ...places.map(
        (_: number, i: number): IAutoMovieAffordance => ({
          id: `bend${i}`,
          kind: "hinge",
          extent: null,
          travel: limits[i]!,
          frame: posed[i]!,
        }),
      ),
    ];
  };
  return {
    subject: "pole",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    points: {},
    affordances: affordances(places.map(() => 0)),
    articulate: (state) => ({
      affordances: affordances(places.map((_, i) => state[`bend${i}`] ?? 0)),
    }),
  };
}

/** Every hinge's frame and the tip's, each riding the hinge above it. */
function chain(
  places: readonly number[],
  turns: readonly number[],
): readonly IAutoMovieAffordance["frame"][] {
  const frames: IAutoMovieAffordance["frame"][] = [];
  let translation: IAutoMovieVector3 = { x: 0, y: places.at(-1)!, z: 0 };
  let angle: number = 0;
  for (let i: number = places.length - 1; i >= 0; --i) {
    angle += turns[i]! * DEGREE;
    const rotation: IAutoMovieQuaternion = {
      x: Math.sin(angle / 2),
      y: 0,
      z: 0,
      w: Math.cos(angle / 2),
    };
    frames[i] = {
      translation,
      rotation: AutoMovieCoreQuaternion.multiply(rotation, HINGE),
      scale: { x: 1, y: 1, z: 1 },
    };
    translation = AutoMovieCoreVector3.add(
      translation,
      AutoMovieCoreQuaternion.rotateVector(rotation, {
        x: 0,
        y: (i === 0 ? 0 : places[i - 1]!) - places[i]!,
        z: 0,
      }),
    );
  }
  frames.push({ translation, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } });
  return frames;
}
