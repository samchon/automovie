import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRig, IAutoMovieStagingGoal } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { settleStep } from "../leg-solving/settleStep";
import { layBase } from "../root-carrying/layBase";
import { rootSections } from "../root-carrying/rootSections";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { supportRig } from "../test/support/supportRig";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";

/** Bodies that jump from unlike supports. */
const JUMPING: readonly IJumping[] = [
  { name: "two feet", rig: supportRig(), height: 1, soles: [["leftSole", 0.125, 0], ["rightSole", -0.125, 0]], yaw: 0 },
  {
    name: "four legs", rig: FOUR_LEGGED_RIG, height: 1.6, yaw: 180,
    soles: [["fore-left-hoof", 0.2, 1.3], ["fore-right-hoof", -0.2, 1.3], ["hind-left-hoof", 0.2, -0.3], ["hind-right-hoof", -0.2, -0.3]],
  },
  { name: "a load on a drive", rig: createDriveRig(), height: 0.5, soles: [["pad", 0, 0]], yaw: 0 },
];

/** Seconds of the moments of a jump. */
const LOW = 0.4;
const LEAVES = 0.65;
const LANDS = 0.85;
const ENDS = 1.4;

/** Degrees about +X that the crouch states. The takeoff states none. */
const LEANS = 4;

describe("The attitude that a body states where its support ends", (): void => {
  for (const jumping of JUMPING)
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

  for (const jumping of JUMPING)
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
 */
function jump({ rig, height, soles, yaw }: IJumping, from?: string): IPitches {
  const { id } = rig;
  const contacts = (name: string, during: ReturnType<typeof spanOf>) => soles.map(([site, x, z]) =>
    meetAt(`${name}-${site}`, during, offsetFrom(onBody("ground", "floor"), { x, y: 0, z }, turnBy("y", yaw)), onBody(id, site), {
      hold: { turnX: { type: "open" } },
    }));
  return withTimed({
    ...TRIAL_SETTING, id: "jump", end: atMoment("end"),
    bodies: [placeGround(), placeBody(id, rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: height, z: 0 } } })],
    statements: [
      momentAt("begin", 0), momentAt("low", LOW), momentAt("leave", LEAVES), momentAt("land", LANDS), momentAt("end", ENDS),
      ...contacts("leaves", spanOf(atMoment("begin"), atMoment("leave"))),
      ...contacts("lands", spanOf(atMoment("land"))),
      goalOnPlace("sinks", atMoment("low"), onBody(id), { x: 0, y: height - 0.12, z: 0 }),
      pitched("leans", "low", id, LEANS),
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
    const { timed: declared, movement, targets, plans } = leadTargets(timed, first, step);
    const conflicts: readonly unknown[] = told.slice();
    const settled = acceptStaged(settleStep(declared, movement, movement, step, targets, () => ({ next: null, rounds: [] })));
    assert.equal(settled.type, "settled");
    const pitchIn = ({ pieces }: Pick<IMovement, "pieces">, second: number = LEAVES): number => pitchOf(acceptStaged(readPose({
      passes: timed.passes, staging: timed.staging, bodies: [1], pieces, second, side: "left",
    })).bodies[0]!.root.rotation);
    const target = targets.find(({ second }) => second === LEAVES);
    assert.ok(target !== undefined, "the takeoff has no pose of its own");
    return {
      posed: pitchOf(target.knot.pose.bodies.find(({ body }) => body === 1)!.root.rotation),
      led: pitchIn(movement),
      settled: pitchIn(settled.movement),
      crouched: pitchIn(movement, LOW),
      conflicts,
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

/** A machine: a load of 5 kg that tilts about its centre on a mast, and a slider that lifts the mast from its pad. */
function createDriveRig(): IAutoMovieRig {
  const block: IAutoMovieRig = createBlockRig({ id: "load", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 5, sites: [] });
  return {
    ...block,
    links: [...block.links, { id: "mast", mass: null, solids: [] }, { id: "runner", mass: null, solids: [] }],
    joints: [{
      id: "hinge", parent: "loadBody", child: "mast", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "tilt", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -30, most: 30 }, rest: 0 }] },
    }, {
      id: "slider", parent: "mast", child: "runner", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{
        id: "reach", motion: "slide", direction: { x: 0, y: -1, z: 0 }, range: { least: 0.1, most: 1 }, rest: 0.5,
      }] },
    }],
    sites: [{
      id: "pad", material: "surface", surface: { type: "point" },
      on: { type: "link", id: "runner", frame: { ...TRIAL_ORIGIN, rotation: turnBy("z", 180) } },
    }],
  };
}

/** The pitch of the root at the takeoff after each stage, degrees, with what explains a miss. */
interface IPitches {
  readonly posed: number;
  readonly led: number;
  readonly settled: number;

  /** The pitch at the crouch, degrees. */
  readonly crouched: number;

  /** What `leadTargets` names as a conflict. */
  readonly conflicts: readonly unknown[];

  /** Which targets place the root. */
  readonly lays: readonly { readonly second: number; readonly roots: readonly number[]; readonly laid: boolean }[];

  /** The ways of the root, with the seconds of the poses that they meet. */
  readonly ways: readonly { readonly start: number; readonly until: number; readonly meets: readonly number[] }[];

  readonly sections: readonly { readonly by: string | number; readonly holder: number; readonly start: number; readonly end: number }[];
}

interface IJumping {
  readonly name: string;
  readonly rig: IAutoMovieRig;

  /** Height at which the root stands, metres. */
  readonly height: number;

  /** Each site that bears, with the place of the ground under it. */
  readonly soles: readonly (readonly [site: string, x: number, z: number])[];

  /** Degrees by which the sites face the other way than the ground. */
  readonly yaw: number;
}
