import { AutoMovieMotionHumanGait as Gait } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act, to }: typeof SceneBuild = SceneBuild;
const { work } = MotionFixture;

/** One staging of each styled walk, straight ahead or straight back. */
export function gaitFixtures(): readonly MotionFixture[] {
  const near = { to: to(0, 4) } as const;
  return [
    act("timidWalk", { ...Gait.TIMID, ...near }),
    act("sneak", { ...Gait.SNEAKS.crouchCreep, ...near }),
    act("powerWalk", { ...Gait.POWER_WALK, ...near }),
    act("panickedRun", { ...Gait.PANIC, to: to(0, 10) }),
    act("angryMarch", { ...Gait.ANGRY, ...near }),
    act("formalParadeMarch", { ...Gait.PARADE, ...near }),
    act("exhaustedStumble", { ...Gait.EXHAUSTED, ...near }),
    act("intoxicatedStagger", { ...Gait.DRUNK, ...near }),
    act("limp", { ...Gait.INJURIES.ankle, ...near, injured: "left" }),
    act("lumbarSupportWalk", { ...Gait.LUMBAR, ...near, support: ["left", "right"] }),
    act("elderlyWalk", { ...Gait.ELDERLY.walk, ...near }),
    act("joyfulSkip", { ...Gait.JOYFUL.bouncyWalk, ...near }),
    act("joyfulSkip", { ...Gait.JOYFUL.skip, path: [near.to], seconds: 3 }),
    act("runwayStrut", { ...Gait.RUNWAY, ...near }),
    act("cautiousRetreatWalk", {
      ...Gait.RETREAT, to: to(0, -2.5), face: 0, facing: { type: "toward", toward: to(0, 3) },
      watched: { type: "world", transform: { position: { x: 0, y: 1.5, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    }),
  ].map((play) => work({ before: [], play }));
}
