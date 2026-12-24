import { AutoMovieArchetypePillow, AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionFrameTarget, IAutoMovieMotionPerformance } from "@automovie/interface";
import { AutoMovieMotionHumanIdle as Idle } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { X, at, fixture, inHand, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/idleFixtures.ts", line: 1, column: 1,
};

/** The times of a comfortable position, in seconds. */
const COMFORT = { settle: 0.9, release: 0.8, hold: 5 } as const;

/** One staging of each way to pass the time: on the feet, on a seat, against a wall and on the floor. */
export function idleFixtures(): readonly MotionFixture[] {
  const { backAgainstWall } = Idle.LEANING;
  return [
    work({ play: act("idleStanding", { ...Idle.STANDING.neutral, hold: 6 }) }),
    work({ play: act("coldShiver", { ...Idle.COLD.shivering, hold: 6 }) }),
    on("dining", act("idleSeated", { ...Idle.SEATED.attentive, hold: 6 })),
    work({
      play: act("idleLeaning", {
        ...COMFORT, hands: backAgainstWall.hands,
        bearing: { posture: backAgainstWall.posture, against: [{ effector: { type: "back" }, on: world(0, 1.25, -0.25, 90, X) }] },
      }),
    }),
    work({
      before: [act("lieDown", { from: "standing", kind: "supine", side: "right", lead: "right", kneel: 1.2, stage: 1.2, hold: 0.5 })],
      play: act("idleLying", { ...Idle.LYING.awakeCalm, hold: 6 }),
    }),
    on("sofa", act("sofaLoungeSprawl", { ...COMFORT, seat: "chair", arm: "left", posture: { pitch: -24, joints: {} }, legs: Idle.LEGS.stretched })),
    curledUp(),
    work({
      before: [act("sitOnFloor", { side: "right", lead: "right", kneel: 1.2, stage: 1.2, hold: 0.5 })],
      play: act("floorHugKnees", { ...COMFORT, bearing: { posture: { pitch: 14, joints: {} }, feet: Idle.LEGS.drawnUp } }),
    }),
    on("office", act("officeChairSwivelLean", { ...Idle.SWIVEL.idle, chair: "chair", hold: 6 })),
  ];
}

/** Both feet drawn up on a sofa beside a hugged cushion. */
function curledUp(): MotionFixture {
  const beside = (x: number): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: siteOf("chair", "seat"), axes: "heading", x: { metres: x }, z: { metres: 0.1 },
  });
  return on("sofa", act("curlUpWithPillow", {
    ...COMFORT,
    bearing: {
      posture: { pitch: -8, joints: {} }, feet: { left: { on: beside(0.45), lift: 0.05 }, right: { on: beside(0.32), lift: 0.05 } },
    },
    pillow: {
      prop: "pillow", lead: "left", pose: at(0, 0.12, 0), against: { site: "centerHug", target: { type: "site", site: "sternum" } },
      support: { side: "right", site: "rightCornerGrip", freedom: { type: "fixed" } },
    },
  }), [inHand("pillow", AutoMovieArchetypePillow.create({
    location: LOCATION, id: "pillow", kind: "throwCushion", ...AutoMovieArchetypePillow.REFERENCE.throwCushion,
  }), "left", "leftCornerGrip")]);
}

/** An act of somebody who sat down on a seat before it. */
function on(
  kind: "dining" | "sofa" | "office", play: SceneBuild.Action, props: readonly IAutoMovieMotionPerformance.IProp[] = [],
): MotionFixture {
  const subject = kind === "sofa"
    ? AutoMovieArchetypeSeat.create({ location: LOCATION, id: "chair", kind, places: 2, mass: 20, seatDepth: 0.55, backHeight: 0.4, armHeight: 0.25 }, 1)
    : AutoMovieArchetypeSeat.create({ location: LOCATION, id: "chair", kind, mass: 15, ...(kind === "dining" ? {} : { seatWidth: 0.48 }) }, 1);
  return work({
      props: [fixture("chair", subject, at(0, 0, kind === "dining" ? 0 : -0.3)), ...props],
      before: [act("seatedTransitionsSit", { seat: siteOf("chair", "seat"), descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5 })],
    play,
  });
}
