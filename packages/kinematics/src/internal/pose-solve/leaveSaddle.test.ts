import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieRigRange, IAutoMovieStagingGoal } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { sweepScene } from "../statement-measuring/sweepScene";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { wishFrame } from "../test/wishFrame";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;
const TOLERANCE: number = 0.001;

/** A body on stretched limbs that hang from it, each of two bars on hinges about X, without a declared end. */
function stand(at: readonly number[], [upper, lower]: readonly [number, number]): IAutoMovieRig {
  const hinge = (id: string, parent: string, child: string, x: number, y: number) => ({
    id, parent, child, frame: { position: { x, y, z: 0 }, rotation: STILL },
    motion: { type: "axes" as const, axes: [{ id: "turn", motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, range: { least: -180, most: 180 }, rest: 0 }] },
  });
  const link = (id: string) => ({ id, mass: null, solids: [] });
  return {
    type: "rig", id: "stand", materials: [{ id: "steel", friction: 0.4 }],
    links: [link("body"), ...at.flatMap((_, limb) => [link(`upper-${limb}`), link(`lower-${limb}`)])],
    joints: at.flatMap((x, limb) => [hinge(`top-${limb}`, "body", `upper-${limb}`, x, 0), hinge(`bend-${limb}`, `upper-${limb}`, `lower-${limb}`, 0, -upper)]),
    sites: at.map((_, limb) => ({
      id: `end-${limb}`, surface: { type: "point" as const },
      on: { type: "link" as const, id: `lower-${limb}`, frame: { position: { x: 0, y: -lower, z: 0 }, rotation: STILL } },
    })),
  };
}

/**
 * A body on two stretched limbs that mirror each other. Each top turns forward and outward by
 * other ranges, and the lower bar bends to one side only.
 *
 * @param at Where along X the limbs hang, in the order in which they are declared.
 */
function straddle(at: readonly number[], bars: readonly [number, number]): IAutoMovieRig {
  const plain: IAutoMovieRig = stand(at, bars);
  return {
    ...plain,
    joints: plain.joints!.map((joint, index) => {
      const outward: number = Math.sign(at[Math.floor(index / 2)]!);
      const forward = { id: "turn", motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, rest: 0 };
      const sideways = { id: "out", motion: "turn" as const, direction: { x: 0, y: 0, z: outward }, range: { least: -20, most: 45 }, rest: 0 };
      return {
        ...joint,
        motion: {
          type: "axes" as const,
          axes: index % 2 === 0 ? [{ ...forward, range: { least: -120, most: 30 } }, sideways] : [{ ...forward, range: { least: 0, most: 150 } }],
        },
      };
    }),
  };
}

/** Solve from the stated pose, or from other values, with or without a statement of them. */
function solve(rig: IAutoMovieRig, height: number | null, states: boolean, statements: readonly IAutoMovieStagingGoal[], begins?: readonly number[]): AutoMovieKinematicsPoseSolve.ISolved {
  const stated = stateBodies({
    bodies: [{ rig, fixed: height === null, place: { position: { x: 0, y: height ?? 0, z: 0 }, rotation: STILL } }],
    statements, tolerance: { distance: TOLERANCE },
  });
  const plain = askPose(stated);
  const asked = begins === undefined
    ? plain
    : { ...plain, near: { bodies: plain.near.bodies.map((one) => ({ ...one, values: Float64Array.from(begins) })) } };
  return acceptStaged(AutoMovieKinematicsPoseSolve.solve(states ? asked : { ...asked, habits: Int32Array.from(asked.costs.keys()) }));
}

/** From one end of two bars to the other by the law of cosines. */
function reach([a, b]: readonly [number, number], bend: number): number {
  return Math.sqrt(a * a + b * b + 2 * a * b * AutoMovieGeometryMath.cos((bend * Math.PI) / 180));
}

describe("Shared margins in a slope probe", () => {
  function probe(upper: number, y?: number) {
    const plain = stand([0], [upper, 0.5]);
    const rig: IAutoMovieRig = {
      ...plain,
      links: plain.links.map((link) => ({
        ...link,
        solids: [{
          kind: "box", id: link.id + "-box", material: "steel",
          halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
        }],
      })),
    };
    const stated = stateBodies({
      bodies: [{ rig }],
      statements: y === undefined ? [] : [wishFrame({
        id: "foot", rank: 1, of: { type: "body", body: "stand", frame: "end-0" },
        hold: { x: 0, y, z: 0 },
      })],
    });
    const { bodies, first } = AutoMovieKinematicsClearanceMeasuring.prepare({
      rigs: stated.staging.bodies.map((body) => body.rig),
    }).value;
    let reads = 0;
    let refusal: Error | undefined;
    const problem = stateProblem(askPose(stated, { solids: {
      bodies, first,
      pairs: [{ pair: { type: "apart", a: 0, b: 2, gap: 0.35 }, statement: null, rank: 200 }],
      get slack() {
        ++reads;
        if (refusal) throw refusal;
        return 0.0025;
      },
    } }));
    return { problem, reads: () => reads, refuse(error: Error) { refusal = error; } };
  }

  for (const y of [-1, -1.1]) test(`reach at target height ${y}`, () => {
    // The straight limb ends at -1. The two boxes leave 0.3 m against a 0.35 m margin.
    const { problem, reads } = probe(0.5, y);
    assert.equal(problem.limbs.size, 1);
    const before = reads();
    const slopes = readState(problem, problem.props.near, undefined, "nonPairSlopes");
    assert.equal(reads() > before, y === -1);
    assert.equal(problem.lengths.size, 1);
    const full = probe(0.5, y).problem;
    const expected = readState(full, full.props.near, undefined, true);
    assert.ok(expected.rows.flat().some((row) => row.pair === 0 && row.lower > 1));
    const changes = (rows: typeof slopes.rows) => rows.map((rank) => rank
      .filter((row) => row.pair === -1)
      .map(({ part, implied, change }) => ({ part, implied, change })));
    assert.deepEqual(changes(slopes.rows), changes(expected.rows));
    assert.deepEqual(problem.findings, full.findings);
  });

  test("a finite root can sweep its child beyond the representable range", () => {
    const { problem, refuse } = probe(Number.MAX_VALUE / 16);
    const refusal = new Error("stop before measuring the overflowing link");
    refuse(refusal);
    for (const sign of [-1, 1]) {
      const half = sign * 0.000005;
      const pose = { bodies: [{ ...problem.props.near.bodies[0]!, root: {
        position: { x: Number.MAX_VALUE, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: AutoMovieGeometryMath.sin(half), w: AutoMovieGeometryMath.cos(half) },
      } }] };
      const { placing } = sweepScene(problem.ground, pose, problem.props.part.unknowns);
      const frames = placing.links[0]!.frames;
      assert.equal(frames[0], Number.MAX_VALUE);
      assert.equal(frames[14] === Infinity, sign > 0);
      const read = () => readState(problem, pose, undefined, "nonPairSlopes");
      if (sign > 0) assert.throws(read, (error: unknown) => error === refusal);
      else read();
    }
  });
});

describe("A stretched limb that a wish asks to become shorter", (): void => {
  for (const states of [true, false]) {
    test(`a body sinks on stretched limbs whose ends stay, ${states ? "from a stated pose" : "with a free pose"}`, (): void => {
      for (const at of [[0], [0.12, -0.12], [0.3, 0.1, -0.1, -0.3]])
        for (const bars of [[0.45, 0.4], [3, 5]] as const) {
          const [whole, sunk]: readonly [number, number] = [bars[0] + bars[1], 0.94 * (bars[0] + bars[1])];
          const { answers, pose } = solve(stand(at, bars), whole, states, [
            ...at.map((x, limb) => wishFrame({ id: `stays-${limb}`, rank: 1, of: { type: "body", body: "stand", frame: `end-${limb}` }, hold: { x, y: 0, z: 0 } })),
            wishFrame({ id: "sinks", rank: 2, of: { type: "body", body: "stand" }, hold: { x: 0, y: sunk, z: 0, turnX: 0, turnY: 0, turnZ: 0 } }),
          ]);
          assert.ok(answers.every(({ outcome }) => outcome.type === "met"), `${at.length} limbs of ${whole}: ${JSON.stringify(answers.map(({ outcome }) => outcome))}`);
          // Each end stands under its own joint, so every limb is as long as the body is high.
          at.forEach((_, limb) => {
            const long: number = reach(bars, pose.bodies[0]!.values[2 * limb + 1]!);
            assert.ok(Math.abs(long - sunk) <= 2 * TOLERANCE, `limb ${limb} of ${at.length}: ${long} in place of ${sunk}`);
          });
        }
    });

    test(`limbs that mirror each other sink a body straight down in either order, ${states ? "from a stated pose" : "with a free pose"}`, (): void => {
      // A bend of ten degrees is enough for the second depth, far from the middle of the range of 150.
      for (const [bars, sunk] of ([[0.45, 0.4], [3, 5]] as const).flatMap((bars) => [0.94 * (bars[0] + bars[1]), reach(bars, 10)].map((sunk) => [bars, sunk] as const))) {
        const whole: number = bars[0] + bars[1];
        const [one, other] = [[0.12, -0.12], [-0.12, 0.12]].map((at) => {
          const { answers, pose } = solve(straddle(at, bars), whole, states, [
            ...at.map((x, limb) => wishFrame({ id: `stays-${limb}`, rank: 1, of: { type: "body", body: "stand", frame: `end-${limb}` }, hold: { x, y: 0, z: 0 } })),
            wishFrame({ id: "sinks", rank: 2, of: { type: "body", body: "stand" }, hold: { y: sunk, z: 0, turnX: 0, turnY: 0, turnZ: 0 } }),
          ]);
          assert.ok(answers.every(({ outcome }) => outcome.type === "met"), JSON.stringify(answers.map(({ outcome }) => outcome)));
          return pose.bodies[0]!;
        });
        for (const bend of [one!.values[2]!, one!.values[5]!])
          assert.ok(bend > 0 && Math.abs(reach(bars, bend) - sunk) <= 2 * TOLERANCE, `a bend of ${bend} for ${sunk} of ${whole}`);
        // Nothing tells left from right, so the body stays between its ends as exactly as a place is asked for.
        assert.ok(Math.abs(one!.root.position.x) <= TOLERANCE, `${whole}: ${one!.root.position.x} to the side`);
        for (const axis of ["x", "y", "z"] as const)
          assert.ok(Math.abs(one!.root.position[axis] - other!.root.position[axis]) <= TOLERANCE, `${axis}: ${one!.root.position[axis]} and ${other!.root.position[axis]}`);
      }
    });

    test(`a limb that is a hair from straight bends for a millimetre like a straight one, ${states ? "from a stated pose" : "with a free pose"}`, (): void => {
      const bars = [0.4, 0.4] as const;
      const rig = drawChain("limb", [{ least: -120, most: 30 }, { least: 0, most: 150 }].map((range, index) => ({ length: bars[index]!, freedom: { range } })));
      // Two bars of 0.4 m are 0.97 mm shorter from end to end when they bend by about 5.6 degrees.
      const wanted: number = 0.8 - 9.7e-4;
      for (const bent of [0, 0.03]) {
        const { pose } = solve(rig, null, states, [
          wishFrame({ id: "over", rank: 1, of: { type: "body", body: "limb", frame: "tip" }, hold: { y: wanted, z: 0 } }),
        ], [-bent / 2, bent]);
        const knee: number = pose.bodies[0]!.values[1]!;
        assert.ok(knee > 5 && Math.abs(reach(bars, knee) - wanted) <= 0.1 * TOLERANCE, `a knee of ${knee} from ${bent}`);
      }
    });

    test(`a chain that turns all the way round keeps the side to which it is bent, ${states ? "from a stated pose" : "with a free pose"}`, (): void => {
      const bars = [0.375, 0.5] as const;
      const rig = drawChain("limb", bars.map((length) => ({ length, freedom: { range: { least: -180, most: 180 } } })));
      for (const side of [1, -1]) {
        const { pose, stopped } = solve(rig, null, states, [
          wishFrame({ id: "nearer", rank: 1, of: { type: "body", body: "limb", frame: "tip" }, hold: { y: 0.825, z: 0 } }),
        ], [-1.143 * side, 2 * side]);
        const knee: number = pose.bodies[0]!.values[1]!;
        assert.equal(stopped, "settled");
        assert.ok(knee * side > 0 && Math.abs(reach(bars, knee) - 0.825) <= TOLERANCE, `a knee of ${knee} from ${2 * side}`);
      }
    });

    test(`a machine arm folds back along its own axis, ${states ? "from a stated pose" : "with a free pose"}`, (): void => {
      const bars = [12, 9] as const;
      // The last range has no end, so it has no middle to go to.
      for (const range of [{ least: -170, most: 170 }, null]) {
        const rig = drawChain("crane", bars.map((length) => ({ length, direction: { x: 0, y: 0, z: 1 }, freedom: { range } })));
        const { answers, pose } = solve(rig, null, states, [
          wishFrame({ id: "back", of: { type: "body", body: "crane", frame: "tip" }, hold: { x: 0, y: 19 } }),
        ]);
        assert.ok(answers.every(({ outcome }) => outcome.type === "met"), JSON.stringify(answers));
        assert.ok(Math.abs(reach(bars, pose.bodies[0]!.values[1]!) - 19) <= 2 * TOLERANCE);
      }
    });

    test(`a stretched limb stays the nearest where its joints end, ${states ? "from a stated pose" : "with a free pose"}`, (): void => {
      // Both hinges leave the straight line to the same side only, so the tip cannot stay over the first one.
      const ranges: readonly IAutoMovieRigRange[] = [{ least: 0, most: 90 }, { least: 0, most: 150 }];
      const rig = drawChain("limb", ranges.map((range) => ({ length: 0.5, freedom: { range } })));
      const { answers, pose, stopped } = solve(rig, null, states, [
        wishFrame({ id: "over", rank: 1, of: { type: "body", body: "limb", frame: "tip" }, hold: { z: 0 } }),
        wishFrame({ id: "lower", rank: 2, of: { type: "body", body: "limb", frame: "tip" }, hold: { y: 0.9 } }),
      ]);
      const [over, lower] = answers;
      assert.equal(stopped, "settled");
      assert.equal(over!.outcome.type, "met");
      assert.ok(lower!.outcome.type === "nearest" && Math.abs(lower!.outcome.remains.value - 0.1) <= TOLERANCE, JSON.stringify(lower));
      for (const value of pose.bodies[0]!.values) assert.ok(Math.abs(value) <= 0.2, pose.bodies[0]!.values.join());
    });
  }
});
