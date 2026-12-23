import { AutoMovieArchetypeBench, AutoMovieArchetypeDumbbell, AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieMotionPerformance } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanOneLeg as OneLeg } from "../../../templates/activity/exercise/AutoMovieMotionHumanOneLeg";
import { exerciseSeen as seen } from "../internal/exerciseSeen";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { AHEAD, BEHIND, HIPS, SIDES, UP } = seen;

/**
 * Each case judges what makes its exercise the one its name says: which foot leaves the
 * floor, where it goes, which knee bends and how far the hips go down on it.
 */
export function oneLegFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...SIDES.flatMap((side) => {
      const other = AutoMovieMotionHumanSide.other(side);
      return [
        seen.play(`one-leg-reverse-lunge-${side}`, OneLeg.reverseLunge({ ...STEPPED, side }), [
          ...STEPS, ...LUNGE_PACE, ...reversed(side, "1"), ...reversed(side, "2"),
          // The front foot keeps its place through the whole set.
          seen.still(seen.sole(side), "stepOut1", "bottom2"),
          seen.foot(other, false, seen.at(seen.between("stepOut1", "eccentricStart1"), seen.between("stepIn1", "top1"))),
          ENDS_STANDING,
        ]),
        seen.play(`one-leg-lateral-lunge-${side}`, OneLeg.lateralLunge({ ...STEPPED, side }), [
          ...STEPS, ...LUNGE_PACE,
          seen.past(seen.sole(side), seen.sole(other), seen.outward(side), ["bottom1", "bottom2"], 0.5),
          seen.bent(`${side}LowerLeg`, ["bottom1", "bottom2"], 75, 105),
          seen.bent(`${other}LowerLeg`, ["bottom1", "bottom2"], -5, 12),
          // The hips go out over the bent leg and down.
          seen.past(HIPS, seen.sole(other), seen.outward(side), ["bottom1"], 0.3),
          seen.rises(HIPS, "top1", "bottom2", -0.7, -0.2),
          seen.still(seen.sole(other), "stepOut1", "bottom2"),
          ENDS_STANDING,
        ]),
        seen.play(`one-leg-walking-lunge-${side}`, OneLeg.walkingLunge({ ...STEPPED, side }), [
          ...STEPS, ...LUNGE_PACE, ...lunged(side, "bottom1"), ...lunged(other, "bottom2"),
          // Every step carries the body on: the front foot stays, and the rear one comes to it.
          seen.still(seen.sole(side), "bottom1", "top1"), seen.still(seen.sole(other), "bottom2", "top2"),
          { type: "travel", point: HIPS, from: "stepOut1", to: "top1", along: AHEAD, minimum: 0.5 },
          { type: "travel", point: HIPS, from: "top1", to: "top2", along: AHEAD, minimum: 0.5 },
          seen.past(seen.sole(side), seen.sole(other), AHEAD, ["top1", "top2"], -0.05, 0.05),
          ENDS_STANDING,
        ]),
        seen.play(`one-leg-bulgarian-split-squat-${side}`, OneLeg.bulgarianSplitSquat({
          ...SET, side, enter: 1.2, release: 1.2, lift: 0.08, bench: socialActCase.siteOf("bench", "surface"),
        }), [
          DOWN_AND_UP, ...SQUAT_PACE,
          seen.bent(`${side}LowerLeg`, ["bottom1", "bottom2"], 75, 105), seen.levelThigh(side, ["bottom1", "bottom2"]),
          seen.rises(HIPS, "bottom1", "top1", 0.2),
          // The rear foot is on the bench behind through every repetition.
          {
            type: "contact", part: other === "left" ? "leftFoot" : "rightFoot", with: "bench", open: true,
            during: seen.through("eccentricStart1", "release"),
          },
          seen.past(seen.sole(side), seen.joint(`${other}Foot`), AHEAD, ["bottom1"], 0.4),
          seen.still(seen.sole(side), "eccentricStart1", "release"),
          seen.upright(["bottom1", "bottom2"], 30),
          ENDS_STANDING,
        ], { props: [bench()] }),
        seen.play(`one-leg-step-up-${side}`, OneLeg.stepUp({ ...STEPPED, side, box: socialActCase.siteOf("box", "surface") }), [
          seen.order("stepOut1", "concentricStart1", "top1", "eccentricStart1", "stepIn1", "bottom1", "stepOut2", "top2", "bottom2"),
          seen.lasts("concentricStart1", "top1", TEMPO.concentricDuration), seen.lasts("eccentricStart1", "stepIn1", TEMPO.eccentricDuration),
          ...climbed(side, "1"), ...climbed(side, "2"),
          seen.still(seen.sole(side), "stepOut1", "bottom1"), seen.still(seen.sole(other), "stepOut1", "bottom1"),
          ENDS_STANDING,
        ], { props: [box()] }),
        seen.play(`one-leg-pistol-squat-${side}`, OneLeg.pistolSquat({ ...SET, ...EASED, side }), [
          DOWN_AND_UP, ...SQUAT_PACE,
          seen.bent(`${side}LowerLeg`, ["bottom1", "bottom2"], 110, 140),
          // At least as low as a level thigh.
          {
            type: "past", point: seen.joint(`${side}LowerLeg`), of: seen.joint(`${side}UpperLeg`), along: UP, as: "share",
            during: seen.at("bottom1", "bottom2"), minimum: -0.26,
          },
          seen.bent(`${other}LowerLeg`, ["bottom1", "bottom2"], -5, 12),
          seen.past(seen.sole(other), HIPS, AHEAD, ["bottom1", "bottom2"], 0.5),
          seen.clear([`${other}Foot`], [seen.between("eccentricStart1", "bottom1"), "bottom1", "bottom2"], 0.03),
          seen.foot(other, false, seen.through("eccentricStart1", "release")),
          seen.still(seen.sole(side), "eccentricStart1", "release"),
          ENDS_STANDING,
        ]),
        seen.play(`one-leg-single-leg-deadlift-${side}`, OneLeg.singleLegDeadlift({
          ...SET, ...EASED, side, load: { props: { left: "left", right: "right" } },
        }), [
          DOWN_AND_UP, ...SQUAT_PACE,
          // The trunk and the free leg make one line, nearly level, over a nearly straight leg.
          seen.level(HIPS, seen.joint("head"), ["bottom1", "bottom2"]),
          seen.level(seen.joint(`${other}UpperLeg`), seen.joint(`${other}Foot`), ["bottom1", "bottom2"]),
          seen.past(seen.joint(`${other}Foot`), HIPS, BEHIND, ["bottom1", "bottom2"], 0.5),
          seen.bent(`${side}LowerLeg`, ["bottom1", "bottom2"], 0, 25),
          seen.foot(other, false, seen.through("eccentricStart1", "release")),
          seen.still(seen.sole(side), "eccentricStart1", "release"),
          // Each weight hangs plumb under its shoulder and goes down with it.
          ...SIDES.flatMap((hand): IMotionFeaturePromise[] => [
            { type: "custody", subject: "a", prop: hand, during: seen.through("eccentricStart1", "release") },
            seen.past(seen.spot(sided("shoulder", hand)), { type: "site", prop: hand, site: "grip" }, UP, ["top1", "bottom1"], 0.45),
            seen.rises({ type: "site", prop: hand, site: "grip" }, "top1", "bottom2", -1, -0.25),
          ]),
          ENDS_STANDING,
        ], { props: SIDES.map(dumbbell) }),
      ];
    }),
    // The author's depth and not the exercise decides how far the knees bend.
    seen.play("one-leg-reverse-lunge-shallow", OneLeg.reverseLunge({ ...STEPPED, side: "right", depth: 55 }), [
      seen.bent("rightLowerLeg", ["bottom1", "bottom2"], 40, 70), seen.rises(HIPS, "bottom1", "top1", 0.03, 0.25),
    ]),
    seen.play("one-leg-reverse-lunge-alternate", OneLeg.reverseLunge({ ...STEPPED, side: "right", alternate: true }), [
      ...STEPS, ...reversed("right", "1"), ...reversed("left", "2"), ENDS_STANDING,
    ]),
    seen.play("one-leg-step-up-alternate", OneLeg.stepUp({
      ...STEPPED, side: "right", alternate: true, box: socialActCase.siteOf("box", "surface"),
    }), [
      ...climbed("right", "1"), ...climbed("left", "2"), ENDS_STANDING,
    ], { props: [box()] }),
    // Nothing holds the body at the bottom or at the top of this set.
    seen.play("one-leg-walking-lunge-unbroken", OneLeg.walkingLunge({
      ...STEPPED, side: "left", pause: 0, tempo: { ...TEMPO, bottomPauseDuration: 0 },
    }), [
      seen.order("stepOut1", "bottom1", "stepIn1", "stepOut2", "bottom2", "stepIn2"),
      ...lunged("left", "bottom1"), ...lunged("right", "bottom2"), ENDS_STANDING,
    ]),
  ];
}

const TEMPO = { eccentricDuration: 1.4, bottomPauseDuration: 0.3, concentricDuration: 1 } as const;
const SET = { count: 2, pause: 0.4, tempo: TEMPO } as const;
const STEPPED = { ...SET, step: 0.6, lift: 0.06 } as const;
const EASED = { enter: 0.9, release: 0.9 } as const;

const ENDS_STANDING: IMotionFeaturePromise = { type: "end", base: "standing" };

const STEPS: readonly IMotionFeaturePromise[] = [
  seen.order("stepOut1", "eccentricStart1", "bottom1", "concentricStart1", "stepIn1", "top1", "stepOut2", "bottom2", "stepIn2", "top2"),
];
const DOWN_AND_UP: IMotionFeaturePromise =
  seen.order("eccentricStart1", "bottom1", "concentricStart1", "top1", "eccentricStart2", "bottom2", "top2", "release");

/** The lowering and the lifting take their own seconds, and the steps beside them do not count. */
const LUNGE_PACE: readonly IMotionFeaturePromise[] = [
  seen.lasts("stepOut1", "eccentricStart1", STEPPED.step),
  seen.lasts("eccentricStart1", "bottom1", TEMPO.eccentricDuration),
  seen.lasts("bottom1", "concentricStart1", TEMPO.bottomPauseDuration),
  seen.lasts("concentricStart1", "stepIn1", TEMPO.concentricDuration),
  seen.lasts("top1", "stepOut2", SET.pause),
];
const SQUAT_PACE: readonly IMotionFeaturePromise[] = [
  seen.lasts("eccentricStart1", "bottom1", TEMPO.eccentricDuration),
  seen.lasts("bottom1", "concentricStart1", TEMPO.bottomPauseDuration),
  seen.lasts("concentricStart1", "top1", TEMPO.concentricDuration),
  seen.lasts("top1", "eccentricStart2", SET.pause),
];

/** Both knees are square, the front thigh is level and the rear knee is just off the floor. */
function lunged(front: AutoMovieHumanSide, bottom: string): readonly IMotionFeaturePromise[] {
  const rear = AutoMovieMotionHumanSide.other(front);
  return [
    seen.past(seen.sole(front), seen.sole(rear), AHEAD, [bottom], 0.5),
    seen.levelThigh(front, [bottom]),
    seen.bent(`${front}LowerLeg`, [bottom], 75, 105), seen.bent(`${rear}LowerLeg`, [bottom], 75, 110),
    seen.past(seen.joint(`${rear}LowerLeg`), seen.sole(front), UP, [bottom], 0.02, 0.25),
    seen.upright([bottom], 25),
  ];
}

/** A lunge that comes back to the stand, both feet side by side. */
function reversed(front: AutoMovieHumanSide, n: "1" | "2"): readonly IMotionFeaturePromise[] {
  return [
    ...lunged(front, `bottom${n}`),
    seen.rises(HIPS, `bottom${n}`, `top${n}`, 0.2),
    seen.past(seen.sole(front), seen.sole(AutoMovieMotionHumanSide.other(front)), AHEAD, [`top${n}`], -0.05, 0.05),
  ];
}

/** The lead foot goes up alone and lifts the body to stand on the box with both feet. */
function climbed(lead: AutoMovieHumanSide, n: "1" | "2"): readonly IMotionFeaturePromise[] {
  const follows = AutoMovieMotionHumanSide.other(lead);
  const on = (side: AutoMovieHumanSide, during: IMotionFeatureCase.Span): IMotionFeaturePromise => ({
    type: "contact", part: side === "left" ? "leftFoot" : "rightFoot", with: "box", open: true, during,
  });
  const rising = seen.between(`concentricStart${n}`, `top${n}`);
  const sinking = seen.between(`eccentricStart${n}`, `stepIn${n}`);
  return [
    on(lead, seen.at(rising, `top${n}`, sinking)), on(follows, seen.at(`top${n}`)),
    // The other foot neither pushes on the way up nor lands before the lead leg has lowered it.
    seen.foot(follows, false, seen.at(rising, sinking)),
    seen.rises(HIPS, `stepOut${n}`, `top${n}`, BOX - 0.05, BOX + 0.05),
    seen.rises(HIPS, `top${n}`, `bottom${n}`, -BOX - 0.05, -BOX + 0.05),
    seen.bent(`${lead}LowerLeg`, [`top${n}`], 0, 15),
  ];
}

/** Metres from the floor to the top of the box. */
const BOX: number = 0.35;

function box(): IAutoMovieMotionPerformance.IProp {
  return socialActCase.fixture("box", AutoMovieArchetypePlyoBox.create({
    location: here(), kind: "wood", height: BOX, width: 0.7, depth: 0.5, mass: 19,
  }), socialActCase.at(0, 0, 0.5));
}

/** A flat bench across the way of a performer who stands with the back to it. */
function bench(): IAutoMovieMotionPerformance.IProp {
  return socialActCase.fixture("bench", AutoMovieArchetypeBench.create({
    location: here(), kind: "flat", length: 1.25, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3,
  }, 1), socialActCase.at(0, 0, -0.85, 90));
}

function dumbbell(hand: AutoMovieHumanSide): IAutoMovieMotionPerformance.IProp {
  return socialActCase.inHand(hand, AutoMovieArchetypeDumbbell.create({
    location: here(), id: hand, kind: "fixed", handle: 0.13, diameter: 0.034, squat: 0.9, mass: 8,
  }, 1), hand, "grip");
}
