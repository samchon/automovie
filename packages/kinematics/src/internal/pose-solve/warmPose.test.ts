import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { frameOfLink } from "../frame-moving/frameOfLink";
import { sweepScene } from "../statement-measuring/sweepScene";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { goalOnValue } from "../test/trial/goalOnValue";
import { wishFrame } from "../test/wishFrame";
import type { IPoseProblem } from "./IPoseProblem";
import { beginPose } from "./beginPose";
import { findBlocked } from "./findBlocked";
import { readState } from "./readState";
import { searchPose } from "./searchPose";
import { solvePose } from "./solvePose";
import { stateProblem } from "./stateProblem";
import { tryDirect } from "./tryDirect";
import { warmPose } from "./warmPose";

const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;
const HALF_Z = { x: 0, y: 0, z: 1, w: 0 } as const;
const TILTED = { type: "bounded", least: -30, most: 30 } as const;

/**
 * Build a generic 5-link rig with trunk/girdle ancestors, a spherical ball-joint
 * upper limb, a straight hinge mid-joint (starting at 0 deg), and a movable distal
 * end-effector reaching a stationary target site on the opposite side of its root.
 */
function buildFiveLinkBallArmRig(): IAutoMovieRig {
  const freedom = (least: number, most: number) => ({
    range: { least, most },
    rest: 0,
  });
  return {
    type: "rig",
    id: "ball-arm",
    links: [
      { id: "trunk", mass: null, solids: [] },
      { id: "upperTrunk", mass: null, solids: [] },
      { id: "girdle", mass: null, solids: [] },
      { id: "upperLimb", mass: null, solids: [] },
      { id: "lowerLimb", mass: null, solids: [] },
      { id: "effector", mass: null, solids: [] },
    ],
    joints: [
      {
        id: "upperTrunk",
        parent: "trunk",
        child: "upperTrunk",
        frame: { position: { x: 0, y: 0.12, z: 0 }, rotation: STILL },
        motion: {
          type: "axes",
          axes: [
            { id: "pitch", motion: "turn", direction: { x: 1, y: 0, z: 0 }, ...freedom(-15, 30) },
            { id: "yaw", motion: "turn", direction: { x: 0, y: 1, z: 0 }, ...freedom(-10, 10) },
          ],
        },
      },
      {
        id: "girdle",
        parent: "upperTrunk",
        child: "girdle",
        frame: { position: { x: -0.04, y: 0.08, z: 0 }, rotation: STILL },
        motion: {
          type: "axes",
          axes: [
            { id: "protract", motion: "turn", direction: { x: 0, y: 1, z: 0 }, ...freedom(-15, 15) },
            { id: "elevate", motion: "turn", direction: { x: 0, y: 0, z: 1 }, ...freedom(-10, 45) },
          ],
        },
      },
      {
        id: "upperLimb",
        parent: "girdle",
        child: "upperLimb",
        frame: { position: { x: -0.16, y: 0, z: 0 }, rotation: STILL },
        motion: {
          type: "ball",
          axis: { x: -1, y: 0, z: 0 },
          side: { x: 0, y: 0, z: 1 },
          x: freedom(-170, 170),
          y: freedom(-170, 170),
          twist: freedom(-110, 135),
        },
      },
      {
        id: "lowerLimb",
        parent: "upperLimb",
        child: "lowerLimb",
        frame: { position: { x: -0.3, y: 0, z: 0 }, rotation: STILL },
        motion: {
          type: "axes",
          axes: [
            { id: "bend", motion: "turn", direction: { x: 0, y: 1, z: 0 }, ...freedom(0, 145) },
            { id: "roll", motion: "turn", direction: { x: -1, y: 0, z: 0 }, ...freedom(-80, 80) },
          ],
        },
      },
      {
        id: "effector",
        parent: "lowerLimb",
        child: "effector",
        frame: { position: { x: -0.26, y: 0, z: 0 }, rotation: STILL },
        motion: {
          type: "axes",
          axes: [
            { id: "flex", motion: "turn", direction: { x: 0, y: 1, z: 0 }, ...freedom(-70, 70) },
            { id: "deviate", motion: "turn", direction: { x: 0, y: 0, z: 1 }, ...freedom(-30, 40) },
          ],
        },
      },
    ],
    sites: [
      {
        id: "oppositeTrunk",
        surface: { type: "point" },
        on: {
          type: "link",
          id: "trunk",
          frame: {
            position: { x: 0.08, y: 0.1, z: 0.14 },
            rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
          },
        },
      },
      {
        id: "palm",
        surface: { type: "point" },
        on: {
          type: "link",
          id: "effector",
          frame: {
            position: { x: -0.08, y: -0.015, z: 0 },
            rotation: { x: 0, y: 0, z: 1, w: 0 },
          },
        },
      },
    ],
    ends: [
      {
        id: "arm",
        from: "trunk",
        site: "palm",
        rest: { position: { x: -0.84, y: 0.185, z: 0 }, rotation: STILL },
        bend: {
          type: "toward",
          joint: "lowerLimb",
          direction: { x: 0, y: 0, z: -1 },
        },
      },
    ],
  };
}

describe("warmPose", (): void => {
  test("folds offset pins on the allowed branch for fixed and moving roots", (): void => {
    const sides: readonly number[] = [-1, 1];
    const swing = { range: { least: -120, most: 120 }, rest: 0 };
    for (const fixed of [false, true]) {
      for (const axis of [1, -1]) {
        const axial: number = axis > 0 ? 0 : 0.04;
        const rig: IAutoMovieRig = {
          type: "rig",
          id: "bracket",
          links: ["base", "a0", "b0", "a1", "b1"].map((id: string) => ({
            id, mass: null, solids: [],
          })),
          joints: sides.flatMap((side: number, i: number): IAutoMovieRigJoint[] => [
            {
              id: `pivot${i}`, parent: "base", child: `a${i}`,
              frame: { position: { x: side * 0.15, y: 0, z: 0 }, rotation: STILL },
              motion: {
                type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: -1, y: 0, z: 0 },
                x: swing, y: swing, twist: { range: { least: -90, most: 90 }, rest: 0 },
              },
            },
            {
              id: `fold${i}`, parent: `a${i}`, child: `b${i}`,
              frame: { position: { x: 0, y: -0.4, z: 0 }, rotation: STILL },
              motion: {
                type: "axes",
                axes: [{
                  motion: "turn", id: "bend", direction: { x: axis, y: 0, z: 0 },
                  range: axis > 0 ? { least: 0, most: 150 } : { least: -150, most: 0 },
                  rest: 0,
                }],
              },
            },
          ]),
          sites: sides.map((side: number, i: number) => ({
            id: `tip${i}`, surface: { type: "point" },
            on: {
              type: "link", id: `b${i}`,
              frame: { position: { x: side * axial, y: -0.4, z: 0.08 }, rotation: STILL },
            },
          })),
          ends: sides.map((side: number, i: number) => ({
            id: `pair${i}`, site: `tip${i}`, from: "base",
            rest: { position: { x: side * (0.15 + axial), y: -0.8, z: 0.08 }, rotation: STILL },
            bend: { type: "toward", joint: `fold${i}`, direction: { x: 0, y: 0, z: 1 } },
          })),
        };
        for (const shift of [0, 0.06]) {
          const pins: IAutoMovieStagingStatement[] = sides.map((side: number, i: number) =>
            wishFrame({
              id: `pin${i}`, of: { type: "body", body: rig.id, frame: `tip${i}` },
              hold: { x: side * (0.15 + axial), y: 0, z: 0.08 + i * shift }, rank: 1,
            }),
          );
          if (axis < 0) pins.reverse();
          if (!fixed)
            pins.push(wishFrame({
              id: "move", of: { type: "body", body: rig.id },
              hold: { x: 0, y: 0.6, z: 0 }, rank: 2,
            }));
          const stated: stateBodies.IStated = stateBodies({
            bodies: [{ rig, fixed, place: { position: { x: 0, y: fixed ? 0.6 : 0.8, z: 0 }, rotation: STILL } }],
            statements: pins,
          });
          const props = askPose(stated, { guess: stated.pose });
          const request: AutoMovieKinematicsPoseSolve.IProps = {
            ...props, habits: Int32Array.from(props.costs.keys()),
          };
          const problem: IPoseProblem = stateProblem(request);
          const warm: IAutoMovieResolvedPose | null = warmPose(problem, beginPose(problem));
          assert.ok(warm);
          const state = readState(problem, warm);
          assert.ok(state.misses[1]!.most <= 1, JSON.stringify(state.misses));
          const solved = acceptStaged(AutoMovieKinematicsPoseSolve.solve(request));
          assert.ok(solved.answers.every(({ outcome }) => outcome.type === "met"), JSON.stringify(solved.answers));
          const values: Float64Array = solved.pose.bodies[0]!.values;
          for (const index of [3, 7])
            assert.ok(axis * values[index]! > 0 && axis * values[index]! <= 150);
          if (shift === 0) {
            for (const [i, sign] of [1, -1, -1, 1].entries())
              assert.ok(Math.abs(values[i]! - sign * values[i + 4]!) <= 1e-6);
          } else assert.ok(axis * (values[3]! - values[7]!) > 1);
        }
      }
    }
  });

  test.each(["trunk", "upperTrunk"])("warm-starts a 5-link spherical-shoulder + straight-elbow + movable-wrist arm across its own trunk at %s", (link): void => {
    const original = buildFiveLinkBallArmRig();
    // Keep the same world target at rest. The upper trunk can move, but
    // turning the arm cannot carry the site on it along with the hand.
    const rig: IAutoMovieRig = link === "trunk" ? original : {
      ...original,
      sites: original.sites!.map((site) => {
        if (site.id !== "oppositeTrunk" || site.on.type !== "link") return site;
        const { frame } = site.on;
        return { ...site, on: { ...site.on, id: link, frame: {
          ...frame, position: { ...frame.position, y: frame.position.y - 0.12 },
        } } };
      }),
    };
    const across: IAutoMovieStagingStatement = {
      type: "relation",
      id: "across",
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      meet: "frames",
      a: { type: "body", body: "ball-arm", frame: "oppositeTrunk" },
      b: {
        type: "offset",
        from: { type: "body", body: "ball-arm", frame: "palm" },
        by: { position: { x: 0, y: 0, z: 0 }, rotation: HALF_Z },
      },
      hold: { turnX: TILTED, turnY: { type: "open" }, turnZ: TILTED },
    };
    const stated: stateBodies.IStated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [across],
    });
    const poseProps = askPose(stated);
    const problem: IPoseProblem = stateProblem({
      ...poseProps,
      habits: Int32Array.from(poseProps.costs.keys()),
    });
    const begun: IAutoMovieResolvedPose = beginPose(problem);
    const warmed: IAutoMovieResolvedPose | null = warmPose(problem, begun);
    assert.ok(warmed !== null, "expected spherical 5-link chain with explicit bend hinge to warm-start");

    const own = problem.bodies[0]!;
    const hingeLink: number = own.rig.links.findIndex(({ id }) => id === "lowerLimb");
    const effectorLink: number = own.rig.links.findIndex(({ id }) => id === "effector");
    const trunkSite = rig.sites!.find(({ id }) => id === "oppositeTrunk")!;
    assert.ok(trunkSite.on.type === "link");
    const reference = trunkSite.on;
    const referenceLink = own.rig.links.findIndex(({ id }) => id === reference.id);
    const hingeStart: number = own.rig.links[hingeLink]!.first;
    const effectorStart: number = own.rig.links[effectorLink]!.first;
    const warmedValues: Float64Array = warmed.bodies[0]!.values;
    assert.ok(
      Math.abs(warmedValues[hingeStart]!) > 10,
      `expected elbow hinge to bend out of straight singularity, got ${warmedValues[hingeStart]}`,
    );
    assert.equal(warmedValues[effectorStart], begun.bodies[0]!.values[effectorStart]);
    assert.equal(warmedValues[effectorStart + 1], begun.bodies[0]!.values[effectorStart + 1]);

    const distOf = (pose: IAutoMovieResolvedPose): number => {
      const swept = sweepScene(problem.ground, pose, []).placing.links[0]!.frames;
      const effectorWorld = frameOfLink(swept, effectorLink);
      const anchor = frameOfLink(swept, referenceLink);
      const targetWorld = AutoMovieGeometryVector3.add(anchor.position, AutoMovieGeometryQuaternion.rotateVector(anchor.rotation, reference.frame.position));
      return AutoMovieGeometryVector3.distance(effectorWorld.position, targetWorld);
    };
    assert.ok(
      distOf(warmed) < distOf(begun) - 0.3,
      `expected warmPose to substantially close gap (${distOf(begun).toFixed(3)} -> ${distOf(warmed).toFixed(3)})`,
    );

    const solved = acceptStaged(
      solvePose({ ...poseProps, habits: Int32Array.from(poseProps.costs.keys()), rounds: 200 }),
    );
    assert.ok(
      solved.answers.every(({ outcome }) => outcome.type === "met"),
      `expected full solvePose to meet across-trunk touch: ${JSON.stringify(solved.answers)}`,
    );
  });

  test("folds a chain of a stated posture only where its range or its own bend leaves it one side", (): void => {
    const reach: number = 0.9;
    const foldFrom = (least: number, most: number, value: number): number | null => {
      const stated: stateBodies.IStated = stateBodies({
        bodies: [{
          rig: drawChain("leg", [{ length: 0.5 }, { length: 0.5, freedom: { range: { least, most } } }], {
            ends: [{ id: "end", from: "base", site: "tip", rest: { position: { x: 0, y: 1, z: 0 }, rotation: STILL } }],
          }),
          fixed: true, values: [{ of: "joint-2", axis: "turn", value }],
        }],
        statements: [wishFrame({ id: "nearer", of: { type: "body", body: "leg", frame: "tip" }, hold: { x: 0, y: reach, z: 0 } })],
      });
      const problem: IPoseProblem = stateProblem(askPose(stated));
      return warmPose(problem, beginPose(problem))?.bodies[0]!.values[1] ?? null;
    };
    // Two links of half a metre whose ends are 0.9 m apart.
    const bend: number = 2 * AutoMovieGeometryMath.acos(reach) * 180 / Math.PI;
    for (const [least, most, value, wanted] of [[-110, 5, 4, -bend], [0, 110, 0, bend]] as const)
      assert.ok(Math.abs(foldFrom(least, most, value)! - wanted) <= 1e-6, `${value} of ${least} to ${most}`);
    // Either side would serve.
    assert.equal(foldFrom(-110, 110, 0), null);
    // A chain that is bent already has told its side.
    for (const value of [-30, 30])
      assert.ok(Math.abs(foldFrom(-110, 110, value)! - Math.sign(value) * bend) <= 1e-6, `${value}`);
    // A bend of four degrees takes 0.6 mm from its length of a metre, which is within the tolerance.
    for (const value of [-4, -1, 1, 4])
      assert.ok(Math.abs(foldFrom(-110, 110, value)! - Math.sign(value) * bend) <= 1e-6, `${value}`);
  });

  test("a stretched leg folds below a place beside its plane only where its first joint swings there", (): void => {
    const turn = (id: string, direction: { x: number; y: number; z: number }) =>
      ({ id, motion: "turn" as const, direction, range: { least: -120, most: 120 }, rest: 0 });
    const across = turn("across", { x: 1, y: 0, z: 0 });
    const aside = turn("aside", { x: 0, y: 0, z: 1 });
    const about = turn("about", { x: 0, y: 1, z: 0 });
    for (const [axes, folds] of [[[across, aside], true], [[across], false], [[across, about], false]] as const) {
      const stated = stateBodies({
        bodies: [{
          rig: drawChain("leg", [
            { length: 0.5, motion: { type: "axes", axes: [...axes] } },
            { length: 0.5, freedom: { range: { least: 0, most: 150 } } },
            { length: 0.1, motion: { type: "axes", axes: [across, aside] } },
          ]),
          fixed: true,
        }],
        statements: [wishFrame({ id: "aside", of: { type: "body", body: "leg", frame: "tip" }, hold: { x: 0.3, y: 0.95, z: 0 } })],
      });
      const problem: IPoseProblem = stateProblem(askPose(stated));
      const warmed = warmPose(problem, beginPose(problem));
      if (!folds) assert.equal(warmed, null);
      else {
        // The ankle goes to 0.3 m aside and 0.85 m up, which is as far as two bars of half a metre with this bend reach.
        const bend: number = 2 * AutoMovieGeometryMath.acos(AutoMovieGeometryMath.hypot(0.3, 0.85)) * 180 / Math.PI;
        assert.ok(warmed);
        assert.ok(Math.abs(warmed.bodies[0]!.values[axes.length]! - bend) <= 1e-6, warmed.bodies[0]!.values.join());
      }
    }
  });

  test("keeps rejecting planar non-ball chains with a movable distal hinge", (): void => {
    const planar: IAutoMovieRig = drawChain(
      "planar-three",
      [{ length: 0.5 }, { length: 0.5 }, { length: 0.25 }],
      {
        ends: [
          {
            id: "reach",
            from: "base",
            site: "tip",
            rest: { position: { x: 0, y: 1.25, z: 0 }, rotation: STILL },
            bend: { type: "toward", joint: "joint-2", direction: { x: 0, y: 0, z: 1 } },
          },
        ],
      },
    );
    const stated: stateBodies.IStated = stateBodies({
      bodies: [{ rig: planar, fixed: true }],
      statements: [
        wishFrame({
          id: "reach-target",
          of: { type: "body", body: "planar-three", frame: "tip" },
          hold: { x: 0.4, y: 0.6, z: 0 },
        }),
      ],
    });
    const poseProps = askPose(stated);
    const problem: IPoseProblem = stateProblem({
      ...poseProps,
      habits: Int32Array.from(poseProps.costs.keys()),
    });
    const begun: IAutoMovieResolvedPose = beginPose(problem);
    assert.equal(warmPose(problem, begun), null);
  });

  test.each([false, true])("a leg with three hip axes takes a direct turn only for a stated sole attitude (%s)", (turned): void => {
    const legRig: IAutoMovieRig = {
      type: "rig",
      id: "axes-leg",
      links: ["hips", "thigh", "shin", "foot"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [
        {
          id: "hip",
          parent: "hips",
          child: "thigh",
          frame: { position: { x: 0.1, y: 0, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [
              { id: "flex", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -120, most: 120 }, rest: 0 },
              { id: "abd", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -60, most: 60 }, rest: 0 },
              { id: "rot", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -60, most: 60 }, rest: 0 },
            ],
          },
        },
        {
          id: "knee",
          parent: "thigh",
          child: "shin",
          frame: { position: { x: 0, y: -0.45, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [
              { id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 145 }, rest: 0 },
            ],
          },
        },
        {
          id: "ankle",
          parent: "shin",
          child: "foot",
          frame: { position: { x: 0, y: -0.45, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [
              { id: "flex", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -60, most: 60 }, rest: 0 },
              { id: "inv", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -40, most: 40 }, rest: 0 },
            ],
          },
        },
      ],
      sites: [
        {
          id: "sole",
          surface: { type: "point" },
          on: { type: "link", id: "foot", frame: { position: { x: 0, y: -0.06, z: 0.05 }, rotation: STILL } },
        },
      ],
      ends: [
        {
          id: "leg",
          from: "hips",
          site: "sole",
          rest: { position: { x: 0.1, y: -0.96, z: 0.05 }, rotation: STILL },
          bend: { type: "toward", joint: "knee", direction: { x: 0, y: 0, z: 1 } },
        },
      ],
    };
    const stated: stateBodies.IStated = stateBodies({
      bodies: [{ rig: legRig, fixed: true, place: { position: { x: 0, y: 0.85, z: 0 }, rotation: STILL } }],
      statements: [
        wishFrame({
          id: "step",
          of: { type: "body", body: "axes-leg", frame: "sole" },
          hold: {
            x: 0.22, y: 0.04, z: 0.28,
            ...(turned && { turnX: 0, turnY: 0, turnZ: 0 }),
          },
          rank: 1,
        }),
      ],
    });
    const poseProps = askPose(stated);
    const request: AutoMovieKinematicsPoseSolve.IProps = {
      ...poseProps,
      habits: Int32Array.from(poseProps.costs.keys()),
    };
    const problem: IPoseProblem = stateProblem(request);
    const begun: IAutoMovieResolvedPose = beginPose(problem);
    const warmed: IAutoMovieResolvedPose | null = warmPose(problem, begun);
    if (!turned) {
      // A point leaves the bend plane to the declared knee direction.
      const values = (warmed ?? begun).bodies[0]!.values;
      assert.equal(values[2], begun.bodies[0]!.values[2]);
      return;
    }
    assert.ok(warmed !== null, "3-orthogonal-axis upper leg must warm-start analytically in 3D");
    const state = readState(problem, warmed);
    assert.ok(
      state.misses[1]!.most <= 1,
      `expected analytic warm start to meet 3D sole target directly, got misses=${JSON.stringify(state.misses)}`,
    );
  });
});

test("a fold that puts the upper link into a solid turns about the line to its place and keeps its end there", (): void => {
  const swing = { range: { least: -170, most: 170 }, rest: 0 };
  const box = (half: number, y: number) => ({
    kind: "box" as const, id: "box", material: "surface", halfExtents: { x: half, y: half, z: half },
    transform: { position: { x: 0, y, z: 0 }, rotation: STILL },
  });
  // Two links of 0.3 m hang from a ball joint, and the upper one has a small box short of the elbow.
  const arm: IAutoMovieRig = {
    type: "rig",
    id: "arm",
    materials: [{ id: "surface" }],
    links: [
      { id: "base", mass: null, solids: [] },
      { id: "upper", mass: null, solids: [box(0.03, -0.27)] },
      { id: "fore", mass: null, solids: [] },
    ],
    joints: [
      {
        id: "shoulder", parent: "base", child: "upper", frame: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
        motion: { type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: -1, y: 0, z: 0 }, x: swing, y: swing, twist: swing },
      },
      {
        id: "elbow", parent: "upper", child: "fore", frame: { position: { x: 0, y: -0.3, z: 0 }, rotation: STILL },
        motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 150 }, rest: 0 }] },
      },
    ],
    sites: [{ id: "tip", surface: { type: "point" }, on: { type: "link", id: "fore", frame: { position: { x: 0, y: -0.3, z: 0 }, rotation: STILL } } }],
    ends: [{
      id: "reach", site: "tip", from: "base", rest: { position: { x: 0, y: -0.6, z: 0 }, rotation: STILL },
      bend: { type: "toward", joint: "elbow", direction: { x: 0, y: 0, z: 1 } },
    }],
  };
  const pin = wishFrame({ id: "pin", of: { type: "body", body: "arm", frame: "tip" }, hold: { x: 0, y: -0.45, z: 0 }, rank: 1 });
  const alone = stateProblem(askPose(stateBodies({ bodies: [{ rig: arm, fixed: true }], statements: [pin] })));
  const elbowOf = (pose: IAutoMovieResolvedPose) => frameOfLink(sweepScene(alone.ground, pose, []).placing.links[0]!.frames, 2).position;
  const elbow = elbowOf(warmPose(alone, beginPose(alone))!);

  // A box of 0.2 m stands beside the elbow of that fold and reaches 16 mm into the box of the upper link.
  const rock: IAutoMovieRig = { type: "rig", id: "rock", materials: [{ id: "surface" }], links: [{ id: "body", mass: null, solids: [box(0.1, 0)] }] };
  const stated: stateBodies.IStated = stateBodies({
    bodies: [
      { rig: arm, fixed: true },
      { rig: rock, fixed: true, place: { position: { x: elbow.x + 0.114, y: elbow.y, z: elbow.z }, rotation: STILL } },
    ],
    statements: [pin, {
      type: "goal", id: "gap", when: { type: "moment", at: { type: "instant", id: "start" } },
      aim: { type: "measure", measure: { type: "clearance", a: { bodies: ["arm"] }, b: { bodies: ["rock"] } }, within: { least: 0 }, tolerance: 0.005 },
    }],
  });
  const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: stated.staging.bodies.map(({ rig }) => rig) }).value;
  const solids = {
    bodies: prepared.bodies,
    first: prepared.first,
    slack: 0.0025,
    pairs: [{
      pair: { type: "apart" as const, a: prepared.first[0]! + 1, b: prepared.first[1]!, gap: 0 },
      statement: stated.numbers.get("gap")!,
      rank: 1000,
    }],
  };
  const problem: IPoseProblem = stateProblem(askPose(stated, { solids }));
  const depthOf = (pose: IAutoMovieResolvedPose): number => findBlocked(solids, sweepScene(problem.ground, pose, []), 0, 1)!.depth;

  const plain = warmPose({ ...problem, props: { ...problem.props, solids: null } }, beginPose(problem))!;
  assert.ok(depthOf(plain) > 0.01, `${depthOf(plain)}`);
  const turned = warmPose(problem, beginPose(problem))!;
  assert.equal(depthOf(turned), 0);
  const fore = frameOfLink(sweepScene(problem.ground, turned, []).placing.links[0]!.frames, 2);
  const tip = AutoMovieGeometryVector3.add(fore.position, AutoMovieGeometryQuaternion.rotateVector(fore.rotation, { x: 0, y: -0.3, z: 0 }));
  assert.ok(AutoMovieGeometryVector3.distance(tip, { x: 0, y: -0.45, z: 0 }) <= 1e-6, `${tip.x}, ${tip.y}, ${tip.z}`);
});

const turnAxis = (id: string, direction: { x: number; y: number; z: number }, least: number = -170) =>
  ({ id, motion: "turn" as const, direction, range: { least, most: 170 }, rest: 0 });

// The same arm on a shoulder that is no ball joint. Three perpendicular hinges turn the bend about the line to the
// place as a ball does, also where only a point is asked. One hinge cannot, so the elbow bends to its other side.
test.each([
  ["three perpendicular hinges", [turnAxis("flex", { x: 1, y: 0, z: 0 }), turnAxis("abduct", { x: 0, y: 0, z: 1 }), turnAxis("twist", { x: 0, y: 1, z: 0 })]],
  ["one hinge parallel to the elbow", [turnAxis("flex", { x: 1, y: 0, z: 0 })]],
] as const)("a fold into a solid is cleared on a shoulder of %s and keeps its end there", (_name, axes): void => {
  const box = (half: number, y: number) => ({
    kind: "box" as const, id: "box", material: "surface", halfExtents: { x: half, y: half, z: half },
    transform: { position: { x: 0, y, z: 0 }, rotation: STILL },
  });
  const arm: IAutoMovieRig = {
    type: "rig",
    id: "arm",
    materials: [{ id: "surface" }],
    links: [
      { id: "base", mass: null, solids: [] },
      { id: "upper", mass: null, solids: [box(0.03, -0.27)] },
      { id: "fore", mass: null, solids: [] },
    ],
    joints: [
      {
        id: "shoulder", parent: "base", child: "upper", frame: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
        motion: { type: "axes", axes: [...axes] },
      },
      {
        id: "elbow", parent: "upper", child: "fore", frame: { position: { x: 0, y: -0.3, z: 0 }, rotation: STILL },
        motion: { type: "axes", axes: [turnAxis("bend", { x: 1, y: 0, z: 0 }, -150)] },
      },
    ],
    sites: [{ id: "tip", surface: { type: "point" }, on: { type: "link", id: "fore", frame: { position: { x: 0, y: -0.3, z: 0 }, rotation: STILL } } }],
    ends: [{
      id: "reach", site: "tip", from: "base", rest: { position: { x: 0, y: -0.6, z: 0 }, rotation: STILL },
      bend: { type: "toward", joint: "elbow", direction: { x: 0, y: 0, z: 1 } },
    }],
  };
  const pin = wishFrame({ id: "pin", of: { type: "body", body: "arm", frame: "tip" }, hold: { x: 0, y: -0.45, z: 0 }, rank: 1 });
  const alone = stateProblem(askPose(stateBodies({ bodies: [{ rig: arm, fixed: true }], statements: [pin] })));
  const elbow = frameOfLink(sweepScene(alone.ground, warmPose(alone, beginPose(alone))!, []).placing.links[0]!.frames, 2).position;
  const rock: IAutoMovieRig = { type: "rig", id: "rock", materials: [{ id: "surface" }], links: [{ id: "body", mass: null, solids: [box(0.1, 0)] }] };
  const stated: stateBodies.IStated = stateBodies({
    bodies: [
      { rig: arm, fixed: true },
      { rig: rock, fixed: true, place: { position: { x: elbow.x + 0.114, y: elbow.y, z: elbow.z }, rotation: STILL } },
    ],
    statements: [pin, {
      type: "goal", id: "gap", when: { type: "moment", at: { type: "instant", id: "start" } },
      aim: { type: "measure", measure: { type: "clearance", a: { bodies: ["arm"] }, b: { bodies: ["rock"] } }, within: { least: 0 }, tolerance: 0.005 },
    }],
  });
  const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: stated.staging.bodies.map(({ rig }) => rig) }).value;
  const solids = {
    bodies: prepared.bodies,
    first: prepared.first,
    slack: 0.0025,
    pairs: [{
      pair: { type: "apart" as const, a: prepared.first[0]! + 1, b: prepared.first[1]!, gap: 0 },
      statement: stated.numbers.get("gap")!,
      rank: 1000,
    }],
  };
  const problem: IPoseProblem = stateProblem(askPose(stated, { solids }));
  const depthOf = (pose: IAutoMovieResolvedPose): number => findBlocked(solids, sweepScene(problem.ground, pose, []), 0, 1)!.depth;

  const plain = warmPose({ ...problem, props: { ...problem.props, solids: null } }, beginPose(problem))!;
  assert.ok(depthOf(plain) > 0.01, `${depthOf(plain)}`);
  const cleared = warmPose(problem, beginPose(problem))!;
  assert.equal(depthOf(cleared), 0);
  const fore = frameOfLink(sweepScene(problem.ground, cleared, []).placing.links[0]!.frames, 2);
  const tip = AutoMovieGeometryVector3.add(fore.position, AutoMovieGeometryQuaternion.rotateVector(fore.rotation, { x: 0, y: -0.3, z: 0 }));
  assert.ok(AutoMovieGeometryVector3.distance(tip, { x: 0, y: -0.45, z: 0 }) <= 1e-6, `${tip.x}, ${tip.y}, ${tip.z}`);
});

test("one free hinge reaches past fixed links from the first sweep", (): void => {
  const at = { type: "instant", id: "start" } as const;
  const tip = { type: "body", body: "arm", frame: "tip" } as const;
  for (const count of [4, 8]) {
    const half = count / 2;
    const rig = drawChain("arm", Array.from({ length: count }, () => ({ length: 1 / count })));
    const stated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [goalOnPlace("place", at, tip, { x: 0, y: 0.9, z: 0.3 })],
    });
    const question = askPose({
      ...stated, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(half) }],
    });
    const original = stateProblem(question);
    let sweeps = 0;
    const ground = { ...original.ground, get sweepPlan() {
      ++sweeps;
      return original.ground.sweepPlan!;
    } };
    const problem = { ...original, ground };
    const start = readState(problem, beginPose(problem), undefined, true);
    const control = tryDirect(problem, start, question.rounds);
    assert.ok(control.state);
    const cold = sweeps;
    sweeps = 0;
    const solved = searchPose(problem);
    const values = solved.state.pose.bodies[0]!.values;
    assert.equal(solved.stopped, "settled");
    assert.deepEqual(solved.state.findings, []);
    assert.deepEqual(problem.findings, []);
    assert.ok(solved.state.misses.every(({ most }) => most <= 1));
    for (const [axis, value] of values.entries()) {
      if (axis !== half) assert.equal(value, 0);
      else {
        assert.ok(Math.abs(value - 36.86989765) < 0.001);
        assert.ok(Math.abs(value - control.state.pose.bodies[0]!.values[axis]!) < 0.001);
      }
    }
    assert.equal(solved.rounds, 0);
    assert.ok(cold > 2);
    assert.ok(sweeps <= 2, `${sweeps} sweeps, ${cold} without an analytic start`);
  }
});

test("a point selects only an allowed hinge turn and all components still count", (): void => {
  const place = (x: number, most: number, rest: number) => {
    const stated = stateBodies({
      bodies: [{ rig: drawChain("arm", [{
        length: 0.5, freedom: { range: { least: -170, most }, rest },
      }]), fixed: true }],
      statements: [goalOnPlace("reach", { type: "instant", id: "start" },
        { type: "body", body: "arm", frame: "tip" }, { x, y: 0, z: 0.5 })],
    });
    return acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated)));
  };
  // The shorter route from -150 degrees would cross the lower stop.
  const full = place(0, 170, -150);
  assert.equal(full.rounds, 0);
  assert.ok(Math.abs(full.pose.bodies[0]!.values[0]! - 90) < 0.001);
  assert.equal(full.answers.length, 3);
  assert.ok(full.answers.every(({ outcome }) => outcome.type === "met"));
  assert.deepEqual(full.limits, []);
  const stopped = place(0, 45, 0);
  assert.ok(stopped.rounds > 0);
  assert.equal(stopped.pose.bodies[0]!.values[0], 45);
  assert.ok(stopped.answers.some(({ outcome }) => outcome.type !== "met"));
  assert.ok(stopped.limits.some(({ field }) => field === "range"));
  // This target has the correct radial projection, but lies outside the plane.
  const offset = place(0.02, 170, 0);
  assert.ok(offset.answers.some(({ outcome }) =>
    (outcome.type === "nearest" || outcome.type === "impossible") &&
    Math.abs(outcome.remains.value - 0.02) < 1e-8));
});

test("a hinge angle alone needs no sweep and two requests for the tip share one", (): void => {
  const at = { type: "instant", id: "start" } as const;
  const tip = { type: "body", body: "finger", frame: "tip" } as const;
  for (const places of [0, 1, 2]) {
    const stated = stateBodies({
      bodies: [{ rig: drawChain("finger", [{ length: 0.05 }]), fixed: true }],
      statements: [
        goalOnValue({ id: "curl", at, body: "finger", of: "joint-1", axis: "turn", value: 90, spread: 0 }),
        ...Array.from({ length: places }, (_, i) => goalOnPlace("end" + i, at, tip, { x: 0, y: 0, z: 0.05 })),
      ],
    });
    const problem = stateProblem(askPose(stated));
    assert.equal(problem.statements.length, places + 1);
    const begun = beginPose(problem);
    let sweeps = 0;
    // sweepScene reads the plan once on entry, even when it has no columns to place.
    const ground = { ...problem.ground, get sweepPlan() {
      ++sweeps;
      return problem.ground.sweepPlan!;
    } };
    const warmed = warmPose({ ...problem, ground }, begun);
    if (places === 0) assert.equal(warmed, null);
    assert.equal(sweeps, places === 0 ? 0 : 1);
    const { scene } = readState(problem, begun);
    const before = sweeps;
    assert.deepEqual(warmPose({ ...problem, ground }, begun, scene), warmed);
    assert.equal(sweeps, before);
    const solved = acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated)));
    assert.ok(Math.abs(solved.pose.bodies[0]!.values[0]! - 90) <= 0.1);
  }
});
