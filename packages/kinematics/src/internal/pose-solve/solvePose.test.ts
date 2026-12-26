import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPose, IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieRigSite, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { EXCAVATOR_RIG } from "../test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { nudgePose } from "../test/nudgePose";
import { stateBodies } from "../test/stateBodies";
import { wishFrame } from "../test/wishFrame";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { beginPose } from "./beginPose";
import { readState } from "./readState";
import { solvePose } from "./solvePose";
import { solveSteps } from "./solveSteps";
import { stateProblem } from "./stateProblem";
import { tryDirect } from "./tryDirect";

describe("The search of a pose", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 } as const;
  /** A value inside the range of every coordinate, no two of them at the same share. */
  const inside = ({ coordinates }: IAutoMovieResolvedRig): Float64Array => Float64Array.from(coordinates, ({ least, most }, index) =>
    (least === -Infinity || most === Infinity ? 0.2 : least + (most - least) * (0.42 + 0.2 * ((index * 0.618) % 1))));
  const bear = (body: string, frame: string): IAutoMovieStagingStatement => ({
    type: "relation", id: frame, during: { type: "interval", from: { type: "instant", id: "start" }, to: null }, meet: "surfaces",
    a: { type: "body", body: "ground", frame: "top" }, b: { type: "body", body, frame }, hold: {},
  });
  const LEGS: readonly string[] = ["fore-left", "fore-right", "hind-left", "hind-right"];
  /** Three bodies of unlike build over the ground, each with the sites on which it stands. */
  const STANDING: readonly (readonly [rig: IAutoMovieRig, height: number, sites: readonly string[]])[] = [
    [TWO_LEGGED_RIG, 1.42, ["left-sole", "right-sole"]], [FOUR_LEGGED_RIG, 1.6, LEGS.map((name) => `${name}-hoof`)], [EXCAVATOR_RIG, 0, ["track-left", "track-right"]],
  ];

  /** A chain with every kind of thing that a rig keeps by itself, and none of it at rest. */
  const plate = (id: string, link: string, y: number, half: number): IAutoMovieRigSite => ({
    id, on: { type: "link", id: link, frame: { position: { x: 0.02, y, z: 0.03 }, rotation: still } }, material: "steel",
    surface: { type: "patch", outline: [{ x: -half, z: -half }, { x: half, z: -half }, { x: half, z: half }, { x: -half, z: half }] },
  });
  const LINKED: IAutoMovieRig = drawChain("linked", [
    { length: 0.5 }, { length: 0.4, direction: { x: 0, y: 0, z: 1 } }, { length: 0.3 }, { length: 0.3, direction: { x: 0, y: 0.6, z: 0.8 } }, { length: 0.2 },
  ], {
    sites: [plate("bed", "base", 0.1, 0.6), plate("lid", "link-5", 0.1, 0.05), { id: "anchor", surface: { type: "point" }, on: { type: "link", id: "base", frame: { position: { x: 0.1, y: 0.2, z: 0.4 }, rotation: still } } }],
    couplings: [
      { type: "table", id: "geared", leader: { of: "joint-1" }, follower: { of: "joint-3" }, rows: [{ leader: -170, follower: -100 }, { leader: 0, follower: 0 }, { leader: 170, follower: 50 }] },
      { type: "sum", id: "shared", terms: [{ coordinate: { of: "joint-2" }, factor: 1 }, { coordinate: { of: "joint-4" }, factor: -0.5 }], range: { least: -20, most: 30 } },
      { type: "loop", id: "closed", a: "tip", b: "anchor", hold: { y: { type: "open" }, turnX: { type: "bounded", least: -10, most: 10 }, turnY: { type: "open" }, turnZ: { type: "held", value: 20 } } },
    ],
    relations: [{ type: "covered", id: "lies", of: "lid", on: "bed", tolerance: 0.001 }],
    ends: [{
      id: "chain", from: "base", site: "tip", rest: { position: { x: 0, y: 1.7, z: 0 }, rotation: still },
      bend: { type: "table", joint: "joint-3", rows: [{ place: { x: 0, y: 1, z: 1 }, direction: { x: 0, y: 0, z: 1 } }, { place: { x: 1, y: 1, z: 0 }, direction: { x: 0.6, y: 0, z: 0.8 } }] },
    }],
  });
  const all = (props: AutoMovieKinematicsPoseSolve.IProps): AutoMovieKinematicsPoseSolve.IProps => ({ ...props, habits: Int32Array.from(props.costs.keys()) });

  test("every row changes with every unknown as a small step says", (): void => {
    const step: number = 1e-5;
    const cases: Readonly<Record<string, AutoMovieKinematicsPoseSolve.IProps>> = {
      linked: all(askPose(stateBodies({ bodies: [{ rig: LINKED }], statements: [wishFrame({ id: "asked", of: { type: "body", body: "linked", frame: "tip" }, hold: { x: 0.2, y: 0.9, turnZ: 10 } })] }))),
      ...Object.fromEntries(STANDING.map(([rig, height, sites]) => {
        const stated: stateBodies.IStated = stateBodies({
          bodies: [{ rig: GROUND_RIG, fixed: true }, { rig, place: { position: { x: 0.1, y: height, z: -0.2 }, rotation: still } }], statements: sites.map((site) => bear(rig.id, site)),
        });
        return [rig.id, all(askPose(stated, {
          masses: [{ bodies: Int32Array.of(1), centre: [0, 1, null], velocity: { x: 0, y: 0, z: 0 }, rank: 300, edges: [{ normal: { x: 0.6, y: 0, z: 0.8 }, most: 0.1 }] }],
          // A rule in the plane of travel needs a movement.
          near: { bodies: stated.pose.bodies.map((one) => ({ ...one, velocity: { linear: { x: 0.4, y: 0, z: 1.2 }, angular: { x: 0, y: 0, z: 0 } }, rates: new Float64Array(one.values.length) })) },
        }))];
      })),
    };
    for (const [name, props] of Object.entries(cases)) {
      const problem: IPoseProblem = stateProblem(props);
      const { unknowns } = props.part;
      const turned: IAutoMovieResolvedPose = { bodies: props.near.bodies.map((one) => ({ ...one, values: inside(props.staging.bodies[one.body]!.rig) })) };
      const roots: readonly number[] = problem.freedoms.map(({ kind, axis }) => (kind === "shift" ? 0.03 * (axis + 1) : kind === "spin" ? 7 - 5 * axis : 0));
      const pose: IAutoMovieResolvedPose = nudgePose(turned, unknowns, roots);
      const read = (at: IAutoMovieResolvedPose): readonly IPoseRow[] => readState(problem, at).rows.flat();
      /** What a row still asks, which also counts a wanted value that moves by itself. */
      const lackOf = ({ lower, upper }: IPoseRow): number => (lower === -Infinity ? upper : lower);
      const rows: readonly IPoseRow[] = read(pose);
      // The rigs state a rule for the free turn of one chain, of two and of none.
      assert.equal(problem.bends.length, ({ linked: 1, [TWO_LEGGED_RIG.id]: 2 } as Readonly<Record<string, number>>)[name] ?? 0, name);
      if (name === "linked") assert.deepEqual(new Set(rows.map(({ limit }) => limit?.part ?? null)), new Set(["geared", "shared", "closed", "lies", null]));
      problem.freedoms.forEach(({ scale }, unknown) => {
        const [behind, ahead] = [-step, step].map((size) => read(nudgePose(pose, unknowns, problem.freedoms.map((_, index) => (index === unknown ? size * scale : 0)))));
        assert.equal(ahead!.length, rows.length);
        rows.forEach((row, index) => {
          const [slope, wanted] = [row.change[unknown]!, (lackOf(behind![index]!) - lackOf(ahead![index]!)) / (2 * step)];
          const size: number = row.change.reduce((most, one) => Math.max(most, Math.abs(one)), 1);
          assert.ok(Math.abs(slope - wanted) <= 1e-5 * size, `${name}, row ${index} of ${row.limit?.field ?? row.part}, unknown ${unknown}: ${slope} in place of ${wanted}`);
        });
      });
    }
  });

  test("a table has the slope of each side at one of its rows", (): void => {
    const stated: stateBodies.IStated = stateBodies({ bodies: [{ rig: drawChain("geared", [{ length: 0.5 }, { length: 0.5 }], {
      couplings: [{ type: "table", id: "geared", leader: { of: "joint-1" }, follower: { of: "joint-2" }, rows: [{ leader: -170, follower: -170 }, { leader: 0, follower: 0 }, { leader: 170, follower: 34 }] }],
    }), fixed: true }], statements: [] });
    const problem: IPoseProblem = stateProblem(askPose(stated));
    const [row] = readState(problem, stated.pose).rows.flat();
    // A tenth of the angle's tolerance is one error, and the follower gives one for each degree.
    const degree: number = 180 / Math.PI / 0.01;
    [-degree, degree].forEach((wanted, unknown) => assert.ok(Math.abs(row!.change[unknown]! - wanted) < 1e-6 * degree));
    // Whether the follower moves does not matter, only the side to which the leader goes.
    for (const other of [-1, 0, 1]) {
      assert.equal(row!.along!(Float64Array.of(-1, other)), null);
      const grown: Float64Array = row!.along!(Float64Array.of(1, other))!;
      [-0.2 * degree, degree].forEach((wanted, unknown) => assert.ok(Math.abs(grown[unknown]! - wanted) < 1e-6 * degree));
    }
  });

  test("beyond a measured border the nearest place on it is found, also where the border bends inward", (): void => {
    const freedom = { range: { least: -170, most: 170 }, rest: 0 } as const;
    /** Azimuth from `+X` toward `-Z` and greatest angle from `+Y`, with a dent at the second row. */
    const border: readonly (readonly [at: number, most: number])[] = [[0, 60], [90, 40], [180, 60], [270, 55]];
    const rig: IAutoMovieRig = drawChain("hitch", [{ length: 1, motion: {
      type: "ball", axis: { x: 0, y: 1, z: 0 }, side: { x: 1, y: 0, z: 0 }, x: freedom, y: freedom, twist: freedom,
      border: { pole: { x: 0, y: 1, z: 0 }, from: { x: 1, y: 0, z: 0 }, rows: border.map(([at, most]) => ({ at, most })) },
    } }]);
    const { sin, cos, hypot } = AutoMovieGeometryMath;
    const pointAt = (at: number, angle: number): readonly [x: number, y: number, z: number] => {
      const [azimuth, polar] = [(at * Math.PI) / 180, (angle * Math.PI) / 180];
      return [sin(polar) * cos(azimuth), cos(polar), -sin(polar) * sin(azimuth)];
    };
    const edge = (at: number): readonly [x: number, y: number, z: number] => {
      const row: number = border.filter(([begin]) => begin <= at).length - 1;
      const [[from, less], [to, more]] = [border[row]!, border[row + 1] ?? [360, border[0]![1]]];
      return pointAt(at, less + ((more - less) * (at - from)) / (to - from));
    };
    for (const at of [20, 80, 90, 95, 160, 250]) {
      const [x, y, z] = pointAt(at, 75);
      const stated: stateBodies.IStated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [wishFrame({ id: "asked", of: { type: "body", body: "hitch", frame: "tip" }, hold: { x, y, z } })] });
      const { pose } = acceptStaged(solvePose({ ...askPose(stated), rounds: 200 }));
      const [turnX, turnY] = pose.bodies[0]!.values;
      const size: number = hypot(turnX!, turnY!);
      const share: number = sin((size * Math.PI) / 180) / size;
      // The swing about `+X` leads the axis from `+Y` to `+Z`, and the one about `-Z` leads it to `+X`.
      const reached: readonly number[] = [turnY! * share, cos((size * Math.PI) / 180), turnX! * share];
      const away = (one: readonly number[]): number => hypot(one[0]! - x, one[1]! - y, one[2]! - z);
      const nearest: number = Math.min(...Array.from({ length: 3600 }, (_, step) => away(edge(step / 10))));
      const { distance } = stated.staging.staging.tolerance;
      assert.ok(Math.abs(away(reached) - nearest) <= 2 * distance, `${at} degrees: ${away(reached)} in place of ${nearest}`);
    }
  });

  test("the first try and the full solver find one pose", (): void => {
    for (const [rig, height, sites] of STANDING.slice(0, 2)) {
      const build = (place: IAutoMovieResolvedPose | null, lower: number, forward: number): AutoMovieKinematicsPoseSolve.IProps => {
        const stated: stateBodies.IStated = stateBodies({
          bodies: [{ rig: GROUND_RIG, fixed: true }, { rig, place: { position: { x: 0, y: height, z: 0 }, rotation: still } }],
          statements: [
            ...sites.map((site) => bear(rig.id, site)),
            wishFrame({ id: "carried", of: { type: "body", body: rig.id }, hold: { x: 0, y: height - lower, z: forward, turnX: 0, turnY: 0, turnZ: 0 } }),
          ],
        });
        // A straight leg shows no side, so all of them begin bent.
        const bent: IAutoMovieResolvedPose = { bodies: stated.pose.bodies.map((one) => ({ ...one, values: one.values.map((value, index) => {
          const { least, most, of } = stated.staging.bodies[one.body]!.rig.coordinates[index]!;
          return sites.some((site) => of.startsWith(site.split("-")[0]!)) && Math.min(-least, most) < 10 ? value + (most > -least ? 40 : -40) : value;
        }) })) };
        return askPose(stated, { near: place ?? bent });
      };
      const { pose, answers } = acceptStaged(solvePose({ ...build(null, 0.12, 0), rounds: 200 }));
      assert.ok(answers.every(({ outcome }) => outcome.type === "met"), rig.id);
      const { bodies } = build(null, 0, 0).near;
      const stands: IAutoMovieResolvedPose = { bodies: bodies.map((one) => pose.bodies.find(({ body }) => body === one.body) ?? one) };
      for (const away of [0.01, 0.05, 0.1, 0.2])
        for (const [lower, forward] of [[0.12 + away, 0], [0.12, away], [0.12 + away / 2, -away]] as const) {
          const problem: IPoseProblem = stateProblem(build(stands, lower, forward));
          const begun: IPoseState = readState(problem, beginPose(problem));
          const { state } = tryDirect(problem, begun, 60);
          assert.ok(state !== null || away > 0.01, `${rig.id} needs the full solver ${away} m away`);
          if (state === null) continue;
          const full = solveSteps(problem, begun, 200);
          assert.ok(full.stopped === "settled" && full.eased);
          problem.freedoms.forEach(({ width }, unknown) => assert.ok(Math.abs(state.departure[unknown]! - full.state.departure[unknown]!) <= 1e-3 * width, `${rig.id}, ${away} m, unknown ${unknown}`));
        }
    }
  });

  test("a small rigid body coupled with an articulated bearer reaches a far target within 20 rounds", (): void => {
    const arm: IAutoMovieRig = drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]);
    const cube: IAutoMovieRig = {
      type: "rig",
      id: "cube",
      links: [{ id: "box", mass: null, solids: [] }],
      sites: [
        { id: "top", surface: { type: "point" }, on: { type: "link", id: "box", frame: { position: { x: 0, y: 0.04, z: 0 }, rotation: still } } },
        { id: "bottom", surface: { type: "point" }, on: { type: "link", id: "box", frame: { position: { x: 0, y: -0.04, z: 0 }, rotation: still } } },
      ],
    };
    const stated: stateBodies.IStated = stateBodies({
      bodies: [
        { rig: arm, fixed: true },
        { rig: cube, place: { position: { x: 0, y: 0.96, z: 0 }, rotation: still } },
      ],
      statements: [
        {
          type: "relation",
          id: "grip",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
          meet: "frames",
          a: { type: "body", body: "arm", frame: "tip" },
          b: { type: "body", body: "cube", frame: "top" },
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        },
        wishFrame({
          id: "place",
          of: { type: "body", body: "cube", frame: "bottom" },
          hold: { x: 0, y: 0.6, z: 0.3 },
        }),
      ],
    });
    const bent: IAutoMovieResolvedPose = {
      bodies: stated.pose.bodies.map((one) =>
        one.body === 0 ? { ...one, values: Float64Array.of(15, -30) } : one,
      ),
    };
    const solved = acceptStaged(
      solvePose({ ...askPose(stated, { near: bent, habits: Int32Array.of() }), rounds: 20 }),
    );
    assert.ok(solved.answers.every(({ outcome }) => outcome.type === "met"));
  });
});
