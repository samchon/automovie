import type { AutoMovieHumanSide } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanBarbell as Barbell } from "../../../templates/activity/exercise/AutoMovieMotionHumanBarbell";
import { exerciseSeen as seen } from "../internal/exerciseSeen";
import { exerciseWeight as weight } from "../internal/exerciseWeight";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { AHEAD, HIPS, SIDES, UP } = seen;

/** Each case judges where the barbell is, what lifts it and what the feet do meanwhile. */
export function barbellFeatures(): readonly IMotionFeatureCase[] {
  return [
    lifted("barbell-push-press", Barbell.pushPress({ ...SET, load: weight.BAR }), [
      ...PRESSED, ...planted("concentricStart1", "release"),
      // The hips dip straight down before the bar leaves the shoulders.
      seen.rises(HIPS, "concentricStart1", "rising1Passed1", -0.3, -0.08),
      ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, ["rising2Passed1", "top1"], -5, 15)),
      seen.upright(["concentricStart1", "rising1Passed1", "top1"], 12),
      ...onShoulders(["concentricStart1", "rising1Passed1", "rising2Passed1", "bottom1"]), ...overhead(["top1", "top2"]),
    ]),
    lifted("barbell-push-press-shallow", Barbell.pushPress({ ...SET, dip: 40, load: weight.BAR }), [
      seen.rises(HIPS, "concentricStart1", "rising1Passed1", -0.12, -0.02),
    ]),
    lifted("barbell-thruster", Barbell.thruster({ ...SET, load: weight.BAR }), [
      ...LOWERED, ...planted("eccentricStart1", "release"),
      // The crease of the hips goes under the knees.
      ...SIDES.map((side) => seen.past(seen.joint(`${side}UpperLeg`), seen.joint(`${side}LowerLeg`), UP, ["bottom1", "bottom2"], -0.3, 0.03)),
      // The legs are straight before the bar leaves the shoulders.
      ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, ["driven1", "top1", "driven2"], -5, 15)),
      ...onShoulders(["eccentricStart1", "bottom1", "driven1", "lowered2", "bottom2"]), ...overhead(["top1", "eccentricStart2", "top2"]),
    ]),
    seen.play("barbell-thruster-dumbbells", Barbell.thruster({ ...SET, load: weight.PAIR }), [
      ...weight.carried(seen.through("eccentricStart1", "release")), ...LOWERED,
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        seen.past(seen.spot(sided("palm", side)), seen.spot("crown"), UP, ["top1", "top2"], 0.1),
        seen.past(seen.spot(sided("palm", side)), seen.spot("chin"), UP, ["bottom1", "bottom2"], -0.3, 0.1),
      ]),
      { type: "end", base: "standing" },
    ], { props: SIDES.map((side) => weight.dumbbell(side)) }),
    ...([["chest", -0.15, 0.08], ["chin", 0, 0.25]] as const).map(([to, least, most]) =>
      lifted(`barbell-upright-row-${to}`, Barbell.uprightRow({ ...SET, to, load: weight.BAR }), [
        ...LIFTED, ...planted("concentricStart1", "release"), seen.upright(["bottom1", "top1", "top2"], 12),
        ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
          // The elbows lead: they are over the hands, level with the shoulders or above them.
          seen.past(seen.joint(`${side}LowerArm`), seen.joint(`${side}UpperArm`), UP, ["top1", "top2"], least, most),
          seen.past(seen.joint(`${side}LowerArm`), seen.joint(`${side}Hand`), UP, ["top1", "top2"], 0.02),
          seen.rises(weight.grip(side), "concentricStart1", "top1", 0.35), seen.rises(weight.grip(side), "eccentricStart1", "bottom1", -1, -0.35),
          // The bar keeps close to the body all the way.
          seen.past(weight.grip(side), seen.spot("sternum"), AHEAD, ["concentricStart1", seen.between("concentricStart1", "top1"), "top1"], -0.1, 0.18),
        ]),
      ])),
    lifted("barbell-sumo-deadlift", Barbell.sumoDeadlift({ ...SET, load: weight.BAR }), [
      ...LOWERED, ...planted("eccentricStart1", "release"), ...weight.onFloor(["bottom1", "concentricStart1", "bottom2"]),
      { type: "apart", a: seen.sole("left"), b: seen.sole("right"), on: "floor", during: seen.at("eccentricStart1", "bottom1", "top2"), minimum: 0.5, maximum: 0.9 },
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        // The hands hold the bar between the knees.
        seen.past(seen.joint(`${side}LowerLeg`), seen.joint(`${side}Hand`), seen.outward(side), ["bottom1", "bottom2"], 0.02),
        seen.bent(`${side}LowerArm`, ["eccentricStart1", "bottom1", "top1"], -5, 15), seen.bent(`${side}LowerLeg`, ["top1", "top2"], -5, 15),
        // The feet turn out and come back beside each other at the end.
        seen.past(seen.joint(`${side}Toes`), seen.spot(sided("heel", side)), seen.outward(side), ["eccentricStart1", "bottom1"], 0.05),
      ]),
      seen.upright(["top1", "top2"], 12), seen.rises(HIPS, "bottom1", "top1", 0.2),
      { type: "apart", a: seen.sole("left"), b: seen.sole("right"), on: "floor", during: seen.at({ type: "film", bound: "end" }), maximum: 0.45 },
    ]),
    ...SIDES.map((side) => lifted(`barbell-jerk-${side}`, Barbell.jerk({ ...JERKED, side, load: weight.BAR }), [
      ...PRESSED, ...split(side, 1), ...split(side, 2),
      ...onShoulders(["concentricStart1", "dipped1", "driven1", "bottom1"]), ...overhead(["landed1", "stepsBack1", "top1", "top2"]),
      seen.rises(HIPS, "concentricStart1", "dipped1", -0.3, -0.08),
    ])),
    lifted("barbell-clean-and-jerk", Barbell.cleanAndJerk({ ...JERKED, side: "right", rack: 1, jerk: JERK, load: weight.BAR }), [
      seen.order(
        "concentricStart1", "pulled1", "power1", "extended1", "received1", "caught1", "racked1", "jerked1", "dipped1", "driven1",
        "landed1", "stepsBack1", "stepsIn1", "top1", "eccentricStart1", "returned1", "lowered1", "bottom1", "concentricStart2", "release",
      ),
      seen.lasts("concentricStart1", "racked1", JERKED.tempo.concentricDuration), seen.lasts("racked1", "jerked1", 1),
      seen.lasts("jerked1", "top1", JERK), seen.lasts("eccentricStart1", "bottom1", JERKED.tempo.eccentricDuration),
      ...weight.onFloor(["concentricStart1", "bottom1", "bottom2"]),
      ...onShoulders(["caught1", "racked1", "jerked1", "dipped1", "driven1", "returned1"]), ...overhead(["landed1", "top1", "top2"]),
      seen.clear(["leftFoot", "rightFoot"], [seen.between("extended1", "received1")]),
      ...split("right", 1), ...split("right", 2),
      ...SIDES.map((side) => seen.foot(side, true, seen.at("concentricStart1", "pulled1", "caught1", "racked1", "top1", "bottom1"))),
    ]),
  ];
}

const TEMPO = { eccentricDuration: 1.4, bottomPauseDuration: 0.3, concentricDuration: 1.2 } as const;
const SET = { count: 2, pause: 0.5, enter: 1.2, release: 1.2, tempo: TEMPO } as const;

/** Seconds of one jerk with its two steps. */
const JERK = 2.2;
const JERKED = { ...SET, tempo: { ...TEMPO, concentricDuration: JERK } } as const;

/** A set that lowers first keeps the order and the seconds of its parts. */
const LOWERED: readonly IMotionFeaturePromise[] = [
  seen.order("eccentricStart1", "bottom1", "concentricStart1", "top1", "eccentricStart2", "bottom2", "concentricStart2", "top2", "release"),
  seen.lasts("eccentricStart1", "bottom1", TEMPO.eccentricDuration), seen.lasts("bottom1", "concentricStart1", TEMPO.bottomPauseDuration),
  seen.lasts("concentricStart1", "top1", TEMPO.concentricDuration), seen.lasts("top1", "eccentricStart2", SET.pause),
];

/** A set that lifts first, whatever its lift takes. */
const PRESSED: readonly IMotionFeaturePromise[] = [
  seen.order("concentricStart1", "top1", "eccentricStart1", "bottom1", "concentricStart2", "top2", "eccentricStart2", "bottom2", "release"),
  seen.lasts("top1", "eccentricStart1", SET.pause), seen.lasts("eccentricStart1", "bottom1", TEMPO.eccentricDuration),
  seen.lasts("bottom1", "concentricStart2", TEMPO.bottomPauseDuration),
];
const LIFTED: readonly IMotionFeaturePromise[] = [...PRESSED, seen.lasts("concentricStart1", "top1", TEMPO.concentricDuration)];

/** One lift of a barbell that the performer takes into both hands first. */
function lifted(
  name: string, action: Parameters<typeof seen.play>[1], promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return seen.play(name, action, [
    ...weight.kept(seen.through("enter", "release")), ...promises, { type: "end", base: "standing" },
  ], { props: [weight.barbell()], before: weight.TAKEN });
}

/** Neither foot moves. */
function planted(from: string, to: string): readonly IMotionFeaturePromise[] {
  return SIDES.flatMap((side) => [seen.foot(side, true, seen.through(from, to)), seen.still(seen.sole(side), from, to)]);
}

/** The bar lies across the front of the shoulders with the elbows ahead of it. */
function onShoulders(instants: readonly string[]): readonly IMotionFeaturePromise[] {
  return SIDES.flatMap((side) => [
    seen.past(weight.grip(side), seen.spot(sided("shoulder", side)), UP, instants, -0.15, 0.15),
    seen.past(seen.joint(`${side}LowerArm`), seen.joint(`${side}UpperArm`), AHEAD, instants, 0.08),
  ]);
}

/** The bar stands over the head on straight arms. */
function overhead(instants: readonly string[]): readonly IMotionFeaturePromise[] {
  return SIDES.flatMap((side) => [
    seen.past(weight.grip(side), seen.spot("crown"), UP, instants, 0.1), seen.bent(`${side}LowerArm`, instants, -5, 15),
  ]);
}

/** Both feet fly, land apart fore and aft, and come together with the front one first. */
function split(lead: AutoMovieHumanSide, n: number): readonly IMotionFeaturePromise[] {
  const rear = AutoMovieMotionHumanSide.other(lead);
  return [
    seen.clear(["leftFoot", "rightFoot"], [seen.between(`driven${n}`, `landed${n}`)]),
    seen.past(seen.sole(lead), seen.sole(rear), AHEAD, [`landed${n}`, `stepsBack${n}`], 0.4),
    seen.bent(`${lead}LowerLeg`, [`stepsBack${n}`], 55, 100), seen.bent(`${rear}LowerLeg`, [`stepsBack${n}`], 10, 60),
    seen.upright([`landed${n}`, `stepsBack${n}`, `top${n}`], 15),
    seen.foot(lead, false, seen.at(seen.between(`stepsBack${n}`, `stepsIn${n}`))), seen.foot(rear, true, seen.at(seen.between(`stepsBack${n}`, `stepsIn${n}`))),
    seen.foot(rear, false, seen.at(seen.between(`stepsIn${n}`, `top${n}`))), seen.foot(lead, true, seen.at(seen.between(`stepsIn${n}`, `top${n}`))),
    seen.past(seen.sole(lead), seen.sole(rear), AHEAD, [`top${n}`], -0.06, 0.06),
  ];
}
