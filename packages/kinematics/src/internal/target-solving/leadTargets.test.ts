import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieStagingGoal } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { settleStep } from "../leg-solving/settleStep";
import { layBase } from "../root-carrying/layBase";
import { rootSections } from "../root-carrying/rootSections";
import { acceptStaged } from "../test/acceptStaged";
import { JUMPING_BODIES } from "../test/support/JUMPING_BODIES";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { createBlockRig } from "../test/trial/createBlockRig";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { findTargets } from "./findTargets";
import { leadTargets } from "./leadTargets";
import { prepareTargetTimes } from "./prepareTargetTimes";

/** Seconds of the moments of a jump. */
const LOW = 0.4;
const RISES = 0.5;
const LEAVES = 0.65;
const LANDS = 0.85;
const ENDS = 1.4;

/** Degrees about +X that the crouch states. The takeoff states none. */
const LEANS = 4;

describe("The attitude that a body states where its support ends", (): void => {
  for (const jumping of JUMPING_BODIES)
    test(`${jumping.name} leaves the ground at it`, (): void => {
      const pitches: IPitches = jump(jumping);
      const facts: string = JSON.stringify(pitches);
      const { angle } = TRIAL_SETTING.tolerance;
      // Without the crouch the takeoff would have nothing to turn back.
      near(pitches.crouched, LEANS, angle, `the crouch ${facts}`);
      // Each stage takes its attitude from the one before it, so the first that misses is the cause.
      near(pitches.posed, 0, angle, `the pose of the target ${facts}`);
      near(pitches.led, 0, angle, `the way through the targets ${facts}`);
      near(pitches.settled, 0, angle, `the finished step ${facts}`);
      assert.deepEqual(pitches.conflicts, [], facts);
    });

  for (const jumping of JUMPING_BODIES)
    test(`${jumping.name} meets every laid root height geometrically without implicit mass shifting`, (): void => {
      const pitches: IPitches = jump(jumping);
      assert.equal(pitches.masses, 0, "pure animator must not create implicit mass records");
      const laidHeights = pitches.heights.filter((_, index) => pitches.lays[index]!.laid);
      assert.ok(laidHeights.length > 0, "the targets must lay at least one root pose");
      for (const { second, posed, played } of laidHeights)
        near(posed, played, TRIAL_SETTING.tolerance.distance, `${second} s ${JSON.stringify(pitches.heights)}`);
      const low = pitches.heights.find(({ second }) => second === LOW);
      assert.ok(low !== undefined, "missing crouch target");
      near(low.played, jumping.height - 0.12, TRIAL_SETTING.tolerance.distance, JSON.stringify(pitches.heights));
    });

  // The wish for an attitude opens the root and states no place, so the place stays on its authored trajectory without implicit mass shifting.
  for (const jumping of JUMPING_BODIES)
    test(`${jumping.name} keeps its authored height at a wish for its attitude alone without implicit mass shifting`, (): void => {
      const pitches: IPitches = jump(jumping, undefined, true);
      assert.equal(pitches.masses, 0, "pure animator must not create implicit mass records");
      const { posed, played } = pitches.heights.find(({ second }) => second === RISES)!;
      near(posed, played, TRIAL_SETTING.tolerance.distance, JSON.stringify(pitches));
    });

  test("given targets cost no target discovery, while the discovering control exceeds that bound", (): void => {
    withTimed({
      ...TRIAL_SETTING, id: "given", end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody(
          "box",
          createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
          { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1, z: 0 } } },
        ),
      ],
      statements: [
        momentAt("begin", 0), momentAt("reach", 0.5), momentAt("end", 1),
        goalOnPlace("goes", atMoment("reach"), onBody("box"), { x: 0.2, y: 0.1, z: 0 }),
      ],
    }, (declaration) => {
      const step: number = declaration.steps.findIndex(({ stretches }) =>
        stretches.some(({ body }) => declaration.staging.bodies[body]!.id === "box"));
      assert.ok(step >= 0);
      const base: IMovement = { ...acceptStaged(layBase(declaration)), led: [], corrections: [], masses: [] };
      const first: IMovement = acceptStaged(firstWay(declaration, base, step));
      const times = prepareTargetTimes(declaration);
      let reads = 0;
      const counted = {
        activity: times.activity,
        get rows() {
          ++reads;
          return times.rows;
        },
      };
      const found = findTargets(declaration, step, counted);
      const control: number = reads;
      assert.ok(found.length > 0 && control > 0, `control discovery reads ${control}`);
      reads = 0;
      const { targets } = leadTargets(declaration, first, step, undefined, undefined, counted, found);
      assert.equal(reads, 0, `given targets must not discover them again (reads ${reads})`);
      assert.ok(control > reads);
      assert.deepEqual(targets.map(({ second }) => second), found.map(({ second }) => second));
    });
  });

  for (const jumping of JUMPING_BODIES)
    test(`${jumping.name} is told when its way begins no earlier than the takeoff`, (): void => {
      const pitches: IPitches = jump(jumping, "leave");
      // The ways of the root and of the joints are laid by themselves, and each tells of the one wish.
      assert.deepEqual([...new Set(pitches.conflicts)], [LEAVES], JSON.stringify(pitches));
    });
});

/**
 * Crouch, jump and land on the same place, and read the pitch at the takeoff after each stage.
 *
 * @param from The moment at which the way to the attitude of the takeoff is stated to begin. Absent, none is stated.
 * @param isLevel Whether the body is wished to be upright on its way from the crouch to the takeoff.
 */
function jump({ rig, height, soles, yaw }: (typeof JUMPING_BODIES)[number], from?: string, isLevel: boolean = false): IPitches {
  const { id } = rig;
  const contacts = (name: string, during: ReturnType<typeof spanOf>) => soles.map(([site, x, z]) =>
    meetAt(`${name}-${site}`, during, offsetFrom(onBody("ground", "floor"), { x, y: 0, z }, turnBy("y", yaw)), onBody(id, site), {
      hold: { turnX: { type: "open" } },
    }));
  return withTimed({
    ...TRIAL_SETTING, id: "jump", end: atMoment("end"),
    bodies: [placeGround(), placeBody(id, rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: height, z: 0 } } })],
    statements: [
      momentAt("begin", 0), momentAt("low", LOW), momentAt("rise", RISES), momentAt("leave", LEAVES), momentAt("land", LANDS), momentAt("end", ENDS),
      ...contacts("leaves", spanOf(atMoment("begin"), atMoment("leave"))),
      ...contacts("lands", spanOf(atMoment("land"))),
      goalOnPlace("sinks", atMoment("low"), onBody(id), { x: 0, y: height - 0.12, z: 0 }),
      pitched("leans", "low", id, LEANS),
      ...(isLevel ? [pitched("level", "rise", id, 0)] : []),
      { ...pitched("upright", "leave", id, 0), ...(from === undefined ? {} : { approach: { from: atMoment(from) } }) },
    ],
  }, (declaration): IPitches => {
    const told: unknown[] = [];
    const timed: ITimed = {
      ...declaration,
      passes: { ...declaration.passes, tell: ({ kind, value }) => { if (kind === "conflict") told.push(value); } },
    };
    const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 1));
    assert.ok(step >= 0);
    const base: IMovement = { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] };
    const first: IMovement = acceptStaged(firstWay(timed, base, step));
    const found = findTargets(timed, step);
    const { timed: declared, movement, targets, plans } = leadTargets(timed, first, step, undefined, undefined, undefined, found);
    const conflicts: readonly unknown[] = told.slice();
    const settled = acceptStaged(settleStep(declared, movement, movement, step, targets, () => ({ next: null, rounds: [] })));
    assert.equal(settled.type, "settled");
    const rootIn = ({ pieces }: Pick<IMovement, "pieces">, second: number) => acceptStaged(readPose({
      passes: timed.passes, staging: timed.staging, bodies: [1], pieces, second, side: "left",
    })).bodies[0]!.root;
    const pitchIn = (moved: Pick<IMovement, "pieces">, second: number = LEAVES): number => pitchOf(rootIn(moved, second).rotation);
    const target = targets.find(({ second }) => second === LEAVES);
    assert.ok(target !== undefined, "the takeoff has no pose of its own");
    return {
      posed: pitchOf(target.knot.pose.bodies.find(({ body }) => body === 1)!.root.rotation),
      led: pitchIn(movement),
      settled: pitchIn(settled.movement),
      crouched: pitchIn(movement, LOW),
      masses: settled.movement.masses.length,
      conflicts,
      heights: targets.map(({ second, knot }) => ({
        second, posed: knot.pose.bodies.find(({ body }) => body === 1)!.root.position.y, played: rootIn(settled.movement, second).position.y,
      })),
      lays: targets.map(({ second, roots, laid }) => ({ second, roots, laid: laid.some(({ root }) => root) })),
      ways: plans.filter(({ freedom }) => freedom === "root").map(({ start, until, meets }) => ({ start, until, meets: meets.map((one) => targets[one.target]!.second) })),
      sections: rootSections(timed, true).filter(({ body }) => body === 1).map(({ by, holder, interval }) => ({ by: typeof by === "object" ? "way" : by, holder, ...interval })),
    };
  });
}

/** The wish that a root is turned about +X of the world. */
function pitched(id: string, at: string, body: string, value: number): IAutoMovieStagingGoal {
  const open = { type: "open" as const };
  return {
    type: "goal", id, when: { type: "moment", at: atMoment(at) },
    aim: {
      type: "frame", in: TRIAL_WORLD, frame: onBody(body),
      hold: { x: open, y: open, z: open, turnX: { type: "held", value }, turnY: open, turnZ: open },
    },
  };
}

/** Degrees by which +Z of a frame is turned about +X out of the horizontal. */
function pitchOf(rotation: IAutoMovieQuaternion): number {
  const { y, z } = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
  return AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(-y, z));
}

/** The pitch of the root at the takeoff after each stage, degrees, with what explains a miss. */
interface IPitches {
  readonly posed: number;
  readonly led: number;
  readonly settled: number;

  /** The pitch at the crouch, degrees. */
  readonly crouched: number;

  /** Number of implicit mass records produced during settlement. */
  readonly masses: number;

  /** What `leadTargets` names as a conflict. */
  readonly conflicts: readonly unknown[];

  /** Metres of the root over the ground in the pose of each target, and in the finished step. */
  readonly heights: readonly { readonly second: number; readonly posed: number; readonly played: number }[];

  /** Which targets place the root. */
  readonly lays: readonly { readonly second: number; readonly roots: readonly number[]; readonly laid: boolean }[];

  /** The ways of the root, with the seconds of the poses that they meet. */
  readonly ways: readonly { readonly start: number; readonly until: number; readonly meets: readonly number[] }[];

  readonly sections: readonly { readonly by: string | number; readonly holder: number; readonly start: number; readonly end: number }[];
}
