import { AutoMovieArchetypeBench } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanPlay, IAutoMovieMotionPerformance } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanTrunkHold as TrunkHold } from "../../../templates/activity/exercise/AutoMovieMotionHumanTrunkHold";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { exerciseSeen as seen } from "../internal/exerciseSeen";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { AHEAD, HIPS, SIDES, UP } = seen;

/** Each case judges which parts leave the floor, which stay on it and how straight the body is. */
export function trunkHoldFeatures(): readonly IMotionFeatureCase[] {
  const held = seen.through("held", "release");
  return [
    seen.play("trunk-hold-forearm-plank", TrunkHold.forearmPlank(HOLD), [
      seen.order("held", "release"), seen.lasts("held", "release", HOLD.hold),
      // The head, the hips and the ankles lie in one line, and only forearms and toes bear.
      seen.level(HIPS, seen.joint("head"), ["held", "release"]),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        seen.level(HIPS, seen.joint(`${side}Foot`), ["held", "release"]),
        seen.bent(`${side}UpperLeg`, ["held", "release"], -12, 12), seen.bent(`${side}LowerLeg`, ["held", "release"], -5, 12),
        seen.bent(`${side}LowerArm`, ["held", "release"], 75, 105),
        { type: "height", bones: [`${side}LowerArm`], during: held, minimum: -0.01, maximum: 0.02 },
        // The elbow is under its shoulder.
        { type: "apart", a: seen.joint(`${side}LowerArm`), b: seen.joint(`${side}UpperArm`), on: "floor", during: held, maximum: 0.1 },
        seen.foot(side, true, held),
      ]),
      seen.clear(["hips", "chest", "leftLowerLeg", "rightLowerLeg"], ["held", seen.between("held", "release"), "release"], 0.03),
      { type: "end", base: "lying" },
    ], { before: [LAID.prone] }),
    seen.play("trunk-hold-hollow-hold", TrunkHold.hollowHold(HOLD), [
      seen.order("held", "release"), seen.lasts("held", "release", HOLD.hold),
      { type: "height", bones: ["hips"], during: held, minimum: -0.01, maximum: 0.02 },
      seen.rises(seen.joint("upperChest"), "enter", "held", 0.03),
      seen.clear(["leftFoot", "rightFoot", "leftHand", "rightHand"], ["held", "release"], 0.08),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        seen.bent(`${side}LowerLeg`, ["held", "release"], -5, 10), seen.bent(`${side}LowerArm`, ["held", "release"], -5, 10),
        seen.bent(`${side}UpperArm`, ["held", "release"], 150, 185), seen.bent(`${side}UpperLeg`, ["held", "release"], 10, 35),
        { type: "travel", point: seen.joint(`${side}Foot`), from: "held", to: "release", maximum: 0.02 },
      ]),
      { type: "end", base: "lying" },
    ], { before: [LAID.supine] }),
    ...SIDES.map((side) =>
      seen.play(`trunk-hold-dead-bug-${side}`, TrunkHold.deadBug({ ...SET, ...EASED, side }), [
        DOWN_AND_UP, ...DOWN_PACE,
        ...crossed(side, "bottom1"), ...crossed(AutoMovieMotionHumanSide.other(side), "bottom2"),
        // Between the repetitions both hands and both knees are up.
        ...SIDES.flatMap((limb) => [raisedArm(limb, "top1"), raisedThigh(limb, "top1")]),
        seen.still(HIPS, "eccentricStart1", "top2", 0.02), seen.still(seen.joint("upperChest"), "eccentricStart1", "top2", 0.02),
        { type: "end", base: "lying" },
      ], { before: [LAID.supine] })),
    seen.play("trunk-hold-superman", TrunkHold.superman({ ...SET, ...EASED }), [
      seen.order("concentricStart1", "top1", "eccentricStart1", "bottom1", "concentricStart2", "top2", "bottom2", "release"),
      seen.lasts("concentricStart1", "top1", TEMPO.concentricDuration), seen.lasts("top1", "eccentricStart1", SET.pause),
      seen.lasts("eccentricStart1", "bottom1", TEMPO.eccentricDuration),
      seen.clear(["leftHand", "rightHand", "leftFoot", "rightFoot"], ["top1", "top2"], 0.04),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        seen.rises(seen.joint(`${side}Hand`), "concentricStart1", "top1", 0.05), seen.rises(seen.joint(`${side}Foot`), "concentricStart1", "top1", 0.05),
        seen.rises(seen.joint(`${side}Hand`), "eccentricStart1", "bottom1", -0.6, -0.05),
        seen.bent(`${side}LowerLeg`, ["top1", "top2"], -5, 10), seen.bent(`${side}LowerArm`, ["top1", "top2"], -5, 10),
      ]),
      // The trunk stays down.
      { type: "height", bones: ["hips", "chest"], during: seen.through("concentricStart1", "bottom2"), minimum: -0.01, maximum: 0.02 },
      { type: "end", base: "lying" },
    ], { before: [LAID.prone] }),
    seen.play("trunk-hold-bench-dip", dip({}), [
      DOWN_AND_UP, ...DOWN_PACE,
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        seen.bent(`${side}LowerArm`, ["bottom1", "bottom2"], 80, 100), seen.bent(`${side}LowerArm`, ["top1"], -5, 15),
        {
          type: "contact", part: side === "left" ? "leftHand" : "rightHand", with: "bench", open: true,
          during: seen.through("eccentricStart1", "release"),
        },
        seen.still(seen.spot(sided("heel", side)), "eccentricStart1", "release"),
        seen.past(seen.spot(sided("heel", side)), EDGE, AHEAD, ["eccentricStart1"], 0.4),
      ]),
      // The hips go down in front of the bench and never sit on it.
      seen.past(seen.spot("seat"), EDGE, AHEAD, ["eccentricStart1", "bottom1", "top1", "bottom2"], 0),
      seen.past(EDGE, seen.spot("seat"), UP, ["bottom1", "bottom2"], 0.02),
      seen.rises(HIPS, "bottom1", "top1", 0.12), seen.upright(["bottom1", "bottom2"], 20),
      { type: "end", base: "seated" },
    ], { props: [bench()], before: [SEATED] }),
    seen.play("trunk-hold-bench-dip-shallow", dip({ depth: 45 }), [
      ...SIDES.map((side) => seen.bent(`${side}LowerArm`, ["bottom1", "bottom2"], 35, 55)),
      seen.rises(HIPS, "bottom1", "top1", 0.03, 0.12),
    ], { props: [bench()], before: [SEATED] }),
  ];
}

const HOLD = { enter: 1.2, hold: 2.5, release: 1.2 } as const;
const TEMPO = { eccentricDuration: 1.4, bottomPauseDuration: 0.3, concentricDuration: 1 } as const;
const SET = { count: 2, pause: 0.5, tempo: TEMPO } as const;
const EASED = { enter: 1.2, release: 1.2 } as const;

const DOWN_AND_UP: IMotionFeaturePromise =
  seen.order("eccentricStart1", "bottom1", "concentricStart1", "top1", "eccentricStart2", "bottom2", "top2", "release");
const DOWN_PACE: readonly IMotionFeaturePromise[] = [
  seen.lasts("eccentricStart1", "bottom1", TEMPO.eccentricDuration),
  seen.lasts("bottom1", "concentricStart1", TEMPO.bottomPauseDuration),
  seen.lasts("concentricStart1", "top1", TEMPO.concentricDuration),
  seen.lasts("top1", "eccentricStart2", SET.pause),
];

/** An arm and the opposite leg are just off the floor, straight, and the other two stay up. */
function crossed(arm: AutoMovieHumanSide, bottom: string): readonly IMotionFeaturePromise[] {
  const leg = AutoMovieMotionHumanSide.other(arm);
  return [
    { type: "height", bones: [`${arm}Hand`], during: seen.at(bottom), minimum: 0, maximum: 0.25 },
    { type: "height", bones: [`${leg}Foot`], during: seen.at(bottom), minimum: 0, maximum: 0.25 },
    seen.bent(`${arm}LowerArm`, [bottom], -5, 10), seen.bent(`${leg}LowerLeg`, [bottom], -5, 10),
    raisedArm(leg, bottom), raisedThigh(arm, bottom), seen.bent(`${arm}LowerLeg`, [bottom], 80, 100),
  ];
}

/** The arm points straight up from its shoulder. */
function raisedArm(side: AutoMovieHumanSide, instant: string): IMotionFeaturePromise {
  return plumb(seen.joint(`${side}Hand`), seen.joint(`${side}UpperArm`), instant);
}

/** The knee is straight above its hip. */
function raisedThigh(side: AutoMovieHumanSide, instant: string): IMotionFeaturePromise {
  return plumb(seen.joint(`${side}LowerLeg`), seen.joint(`${side}UpperLeg`), instant);
}

/** One point stands over another within 20 degrees. */
function plumb(point: IMotionFeaturePoint, of: IMotionFeaturePoint, instant: string): IMotionFeaturePromise {
  return { type: "past", point, of, along: UP, as: "share", during: seen.at(instant), minimum: Math.cos(Math.PI / 9) };
}

/** Down onto the floor before the exercise. */
const LAID = {
  prone: AutoMovieMotionHumanFloor.lieDown({ from: "standing", kind: "prone", lead: "right", kneel: 1.2, stage: 1.2, hold: 0.5 }),
  supine: AutoMovieMotionHumanFloor.lieDown({ from: "standing", kind: "supine", side: "right", lead: "right", kneel: 1.2, stage: 1.2, hold: 0.5 }),
} as const satisfies Record<string, IAutoMovieMotionHumanPlay>;

/** The long front edge of the bench. */
const EDGE: IMotionFeaturePoint = { type: "site", prop: "bench", site: "edge" };

const SEATED: IAutoMovieMotionHumanPlay = AutoMovieMotionHumanEveryday.sit({
  descent: 0.6, forward: 0.4, settle: 0.4, hold: 0.3, seat: { carrier: "bench", point: "edge" },
});

function dip(props: Pick<TrunkHold.IBenchDip, "depth">): IAutoMovieMotionHumanPlay {
  return TrunkHold.benchDip({ ...SET, ...EASED, ...props, bench: socialActCase.siteOf("bench", "edge") });
}

/** A flat bench behind the performer with its long edge toward the back of the knees. */
function bench(): IAutoMovieMotionPerformance.IProp {
  return socialActCase.fixture("bench", AutoMovieArchetypeBench.create({
    location: here(), kind: "flat", length: 1.25, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3,
  }, 1), socialActCase.at(0, 0, -0.3, -90));
}
