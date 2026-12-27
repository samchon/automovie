import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieRigLink, IAutoMovieStaging, IAutoMovieStagingMeetingLaw, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { curveState } from "../motion-measuring/curveState";
import { eventsOfImpacts } from "../strike-resolving/eventsOfImpacts";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";

const { asin, atan2, cos, degrees, radians, sin } = AutoMovieGeometryMath;

/** Second at which the goal brings the head to the block. */
const HIT: number = 1;

/** Heads that one joint drives down to a block whose top lies at height 0. Each touches it with its corner `tip`. */
const DRIVES: readonly IDrive[] = [
  // The face of the head stands 0.3 m above the block and goes down by as much as the rail.
  { name: "a head on a rail", motion: "slide", centre: { x: 0, y: -0.05, z: 0 }, half: { x: 0.05, y: 0.05, z: 0.05 }, height: 0.4, block: 0, meets: -0.3, speedOf: (rate) => -rate },
  // The low far corner of a bar of 1 m is met where sin(a) - 0.05 cos(a) = -0.3, and goes down by the slope of that.
  {
    name: "a bar on a hinge", motion: "turn", centre: { x: 0.5, y: 0, z: 0 }, half: { x: 0.5, y: 0.05, z: 0.05 }, height: 0.3, block: 1,
    meets: degrees(atan2(0.05, 1) - asin(0.3 / Math.sqrt(1.0025))),
    speedOf: (rate, value) => -radians(rate) * (cos(radians(value)) + 0.05 * sin(radians(value))),
  },
];

describe.each(DRIVES)("$name that a goal brings to a solid block", (drive): void => {
  test("a world goal on a link without a solid has one rate and no impact", () => {
    const input = stageOf(drive, 0.9, 0, { type: "solid", rebound: 0.5, friction: 0 });
    const [arm, block] = input.bodies;
    assert.ok(arm && block && arm.rig.type === "rig");
    const links = arm.rig.links.map((link) => ({ ...link, solids: [] }));
    const { timed, movement: { pieces }, detail } = playRounds({
      ...input, bodies: [{ ...arm, rig: { ...arm.rig, links } }, block],
    });
    const curve = pieces.find(({ body }) => body === 0)!.coordinates[0]!;
    const [place, left] = curveState(curve, HIT, "left");
    near(place[0]!, drive.meets, withinOf(drive), detail);
    near(curveState(curve, HIT, "right")[1][0]!, left[0]!, withinOf(drive) / HIT, detail);
    assert.deepEqual(eventsOfImpacts(timed, pieces, 2 * HIT), [], detail);
  });

  test("passes a place that a goal states without a speed as fast as its keys do", (): void => {
    const { movement: { pieces }, detail } = playRounds(stageOf(drive, 0.9, 0, { type: "pass" }));
    const curve = pieces.find(({ body }) => body === 0)!.coordinates[0]!;
    near(curveState(curve, HIT, "right")[0][0]!, drive.meets, withinOf(drive), `it comes to the place, ${detail}`);
    for (const side of ["left", "right"] as const)
      near(curveState(curve, HIT, side)[1][0]!, drive.meets / HIT, Math.abs(drive.meets) * 0.01, `rate on the ${side} side, ${detail}`);
  });

  // Its keys pass the block too high or too low, so the goal corrects them. A goal below the top asks for a
  // place that the block holds, and the two surfaces meet first.
  for (const [share, depth] of [[0.9, 0], [1.1, 0], [0.9, 0.02], [1.1, 0.02]] as const)
    test(`arrives with the speed of its keys, which lead to ${share} of the way, for a goal ${depth} m deep`, (): void => {
      const { meets, speedOf } = drive;
      const { timed, movement: { pieces }, detail } = playRounds(stageOf(drive, share, depth, { type: "solid", rebound: 0.5, friction: 0 }));
      const curve = pieces.find(({ body }) => body === 0)!.coordinates[0]!;
      const [[value], [rate]] = curveState(curve, HIT, "left");
      near(value!, meets, withinOf(drive), `it comes to the block, ${detail}`);
      // The keys pass this second with one rate, and nothing asks for another one before the touch.
      near(rate!, meets / HIT, Math.abs(meets) * 0.01, `it is not braked before the block, ${detail}`);
      const impacts = eventsOfImpacts(timed, pieces, 2 * HIT);
      assert.deepEqual(impacts.map(({ second }) => second), [HIT], `one impact, ${detail}`);
      near(impacts[0]!.speed!, speedOf(meets / HIT, meets), 0.01, "speed of the impact");
    });

  // The stated speed belongs to the arrival alone. What the touch throws back starts from it, and not from the movement
  // that would have gone on into the block.
  for (const [share, rebound] of [[0.9, 0], [0.9, 0.5], [1, 0], [1, 0.5]] as const)
    for (const speed of [0.6, 1.2])
      test(`arrives with a stated speed of ${speed} m/s and leaves with ${rebound} of it, where its keys lead to ${share} of the way`, (): void => {
        const { meets, speedOf } = drive;
        const { timed, movement: { pieces }, detail } = playRounds(stageOf(drive, share, 0,{ type: "solid", rebound, friction: 0 }, speed));
        const curve = pieces.find(({ body }) => body === 0)!.coordinates[0]!;
        const [[value], [left]] = curveState(curve, HIT, "left");
        const [, [right]] = curveState(curve, HIT, "right");
        near(value!, meets, withinOf(drive), `it comes to the block, ${detail}`);
        near(speedOf(left!, meets), speed, 0.01, `speed of the arrival, ${detail}`);
        near(-speedOf(right!, meets), rebound * speed, 0.01, `speed behind the touch, ${detail}`);
        near(eventsOfImpacts(timed, pieces, 2 * HIT)[0]!.speed!, speed, 0.01, "speed of the impact");
      });
});

/** What the tolerance of a distance is for the joint. The corner of the bar lies 1 m from its hinge. */
function withinOf({ motion }: IDrive): number {
  return TRIAL_SETTING.tolerance.distance * (motion === "turn" ? 180 / Math.PI : 1);
}

function stageOf({ motion, centre, half, height, block: at, meets, speedOf }: IDrive, share: number, depth: number, law: IAutoMovieStagingMeetingLaw, speed?: number): IAutoMovieStaging {
  const block: IAutoMovieRig = createBlockRig({ id: "block", half: { x: 0.4, y: 0.05, z: 0.4 }, mass: null, sites: [] });
  const head: IAutoMovieRigLink = {
    id: "head",
    mass: { mass: 2, centre, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
    solids: [{ kind: "box", id: "headSolid", material: "surface", halfExtents: half, transform: { ...TRIAL_ORIGIN, position: centre } }],
  };
  const corner: IAutoMovieVector3 = { x: centre.x + half.x, y: centre.y - half.y, z: 0 };
  const rig: IAutoMovieRig = {
    type: "rig", id: "drive", materials: block.materials!,
    links: [{ ...head, id: "stand", solids: [] }, head],
    sites: [{ id: "tip", material: "surface", surface: { type: "point" }, on: { type: "link", id: "head", frame: { ...TRIAL_ORIGIN, position: corner } } }],
    joints: [{
      id: "joint", parent: "stand", child: "head", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "way", motion, rest: 0, direction: motion === "turn" ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 }, range: { least: 3 * meets, most: -meets } }] },
    }],
  };
  return {
    ...TRIAL_SETTING, id: "driven", gravity: { x: 0, y: 0, z: 0 }, end: { ...atMoment("begin"), offset: 2 * HIT },
    bodies: [
      placeBody("drive", rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: height, z: 0 } } }, true),
      placeBody("block", block, { place: { ...TRIAL_ORIGIN, position: { x: at, y: -0.05, z: 0 } } }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("hit", HIT), momentAt("back", 2 * HIT),
      {
        type: "base", id: "drives", body: "drive", during: spanOf(atMoment("begin"), atMoment("back")), pace: { type: "keyed" },
        keys: ([["begin", 0, meets / HIT], ["hit", share * meets, meets / HIT], ["back", 0, 0]] as const).map(([moment, value, rate]) => ({
          at: atMoment(moment), values: [{ of: "joint", axis: "way", value, rate }],
        })),
      },
      {
        type: "goal", id: "hits", when: { type: "moment", at: atMoment("hit") },
        aim: {
          type: "frame", in: TRIAL_WORLD, frame: onBody("drive", "tip"),
          hold: { x: { type: "open" }, y: { type: "held", value: -depth }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          // A corner that a hinge brings down also goes back, because it lies below the hinge.
          ...(speed === undefined ? {} : {
            velocity: { linear: { x: motion === "turn" ? -height * speed / -speedOf(degrees(1), meets) : 0, y: -speed, z: 0 } },
            speedTolerance: 0.01,
          }),
        },
      },
      {
        type: "meeting", id: "stops", during: spanOf(atMoment("begin")), a: { bodies: ["drive"] }, b: { bodies: ["block"] }, law,
      },
    ],
  };
}

interface IDrive {
  readonly name: string;
  readonly motion: "slide" | "turn";

  /** Centre and half extents of the head from its joint, metres. */
  readonly centre: IAutoMovieVector3;
  readonly half: IAutoMovieVector3;

  /** Height of the joint above the block, and place of the block along X, metres. */
  readonly height: number;
  readonly block: number;

  /** Value of the joint at which the head meets the block, metres or degrees. */
  readonly meets: number;

  /** Metres per second towards the block for a rate at a value of the joint. */
  readonly speedOf: (rate: number, value: number) => number;
}
