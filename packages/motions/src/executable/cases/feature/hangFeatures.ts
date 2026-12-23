import { AutoMovieArchetypeParallelBars, AutoMovieArchetypePullUpBar } from "@automovie/archetypes";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanHang as Hang } from "../../../templates/activity/exercise/AutoMovieMotionHumanHang";
import { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { exerciseSeen as seen } from "../internal/exerciseSeen";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { HIPS, SIDES, UP } = seen;

/** Each case judges what the hands hold, what rises to where and what stays straight. */
export function hangFeatures(): readonly IMotionFeatureCase[] {
  const bar = socialActCase.siteOf("bar", "bar");
  return [
    ...([["level", undefined, 80, 100], ["high", 125, 110, 135]] as const).map(([name, raise, least, most]) =>
      seen.play(`hang-leg-raise-${name}`, Hang.hangingLegRaise({
        ...SET, bar, width: 0.5, ...(raise === undefined ? {} : { raise }),
      }), [
        ...LIFTED, ...HUNG,
        ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
          seen.bent(`${side}UpperLeg`, ["top1", "top2"], least, most), seen.bent(`${side}LowerLeg`, ["top1", "top2"], -5, 12),
          seen.bent(`${side}LowerArm`, ["bottom1", "top1", "top2"], -5, 15),
          seen.rises(seen.joint(`${side}Foot`), "concentricStart1", "top1", 0.6), seen.rises(seen.joint(`${side}Foot`), "top1", "bottom1", -2, -0.6),
        ]),
        // The body hangs without a swing.
        seen.past(HIPS, BAR, seen.AHEAD, ["top1", "bottom1", "top2"], -0.25, 0.1),
        { type: "end", base: "standing" },
      ], { props: [pullUpBar(OVERHEAD, 0)] })),
    seen.play("hang-inverted-row", Hang.invertedRow({ ...SET, bar, width: 0.6 }), [
      ...LIFTED, ...GRIPPED,
      // The chest comes to the bar with the body straight from the heels.
      seen.past(seen.spot("sternum"), BAR, UP, ["top1", "top2"], -0.12, 0.05),
      seen.rises(seen.joint("upperChest"), "concentricStart1", "top1", 0.3), seen.rises(seen.joint("upperChest"), "eccentricStart1", "bottom1", -1, -0.3),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        seen.bent(`${side}LowerArm`, ["bottom1"], -5, 15), seen.bent(`${side}LowerArm`, ["top1", "top2"], 95, 135),
        seen.bent(`${side}UpperLeg`, ["bottom1", "top1", "top2"], -12, 12), seen.bent(`${side}LowerLeg`, ["bottom1", "top1", "top2"], -5, 12),
        seen.still(seen.spot(sided("heel", side)), "concentricStart1", "release"),
      ]),
      seen.clear(["hips", "chest"], ["bottom1", "top1", "top2"], 0.03),
      { type: "end", base: "lying" },
    ], { props: [pullUpBar(LOW, BENEATH)], before: [SUPINE] }),
    seen.play("hang-neutral-pull-up", Hang.neutralPullUp({
      ...SET, handles: { left: socialActCase.siteOf("bar", "barLeft"), right: socialActCase.siteOf("bar", "barRight") },
    }), [
      ...LIFTED, ...HUNG,
      seen.past(seen.spot("chin"), { type: "site", prop: "bar", site: "barLeft" }, UP, ["top1", "top2"], 0),
      ...SIDES.map((side) => seen.bent(`${side}LowerArm`, ["bottom1"], -5, 15)),
      // The palms look at one another: the back of each hand lies on its outer side.
      ...SIDES.map((side) =>
        seen.past(seen.spot(sided("handBack", side)), seen.spot(sided("palm", side)), seen.outward(side), ["concentricStart1", "bottom1"], 0.01)),
      { type: "end", base: "standing" },
    ], { props: [handles()] }),
  ];
}

const TEMPO = { eccentricDuration: 1.6, bottomPauseDuration: 0.3, concentricDuration: 1.2 } as const;
const SET = { count: 2, pause: 0.4, enter: 1.2, release: 1, tempo: TEMPO } as const;

const LIFTED: readonly IMotionFeaturePromise[] = [
  seen.order("concentricStart1", "top1", "eccentricStart1", "bottom1", "concentricStart2", "top2", "eccentricStart2", "bottom2", "release"),
  seen.lasts("concentricStart1", "top1", TEMPO.concentricDuration), seen.lasts("top1", "eccentricStart1", SET.pause),
  seen.lasts("eccentricStart1", "bottom1", TEMPO.eccentricDuration), seen.lasts("bottom1", "concentricStart2", TEMPO.bottomPauseDuration),
];

/** Both hands keep their grip. */
const GRIPPED: readonly IMotionFeaturePromise[] = (["leftHand", "rightHand"] as const).map((part) => ({
  type: "contact", part, kind: "grip", with: "bar", open: true, during: seen.through("concentricStart1", "release"),
}));

/** The body hangs from both hands with neither foot on the floor. */
const HUNG: readonly IMotionFeaturePromise[] = [
  ...GRIPPED,
  ...SIDES.map((side) => seen.foot(side, false, seen.through("concentricStart1", "release"))),
  seen.clear(["leftFoot", "rightFoot"], ["concentricStart1", "top1", "bottom1", "top2"]),
];

const BAR: IMotionFeaturePoint = { type: "site", prop: "bar", site: "bar" };

/** Metres to a bar that somebody of average height reaches from the floor with the shoulders drawn up. */
const OVERHEAD: number = 2.12;

/** Metres to a bar within an arm's length of somebody who lies under it. */
const LOW: number = 0.76;

/** Metres ahead to where the chest lies after lying back from the mark. */
const BENEATH: number = -1.1;

const SUPINE = AutoMovieMotionHumanFloor.lieDown({
  from: "standing", kind: "supine", side: "right", lead: "right", kneel: 1.2, stage: 1.2, hold: 0.5,
});

function pullUpBar(height: number, z: number): IAutoMovieMotionPerformance.IProp {
  return socialActCase.fixture("bar", AutoMovieArchetypePullUpBar.create({
    location: here(), kind: "gym", height, length: 1.15, diameter: 0.031, upright: 0.03, mass: 27.5,
  }), socialActCase.at(0, 0, z));
}

/** Two parallel bars overhead that run the way the performer faces, a shoulder's width apart. */
function handles(): IAutoMovieMotionPerformance.IProp {
  return socialActCase.fixture("bar", AutoMovieArchetypeParallelBars.create({
    location: here(), kind: "dipStation", spacing: 0.42, upright: 0.025, mass: 40,
    height: OVERHEAD, diameter: 0.034, length: 1.2, posts: 1.1,
  }), socialActCase.at(0, 0, 0));
}
