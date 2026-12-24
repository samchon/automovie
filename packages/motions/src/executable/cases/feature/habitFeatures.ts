import {
  AutoMovieArchetypeFingerRing, AutoMovieArchetypeHairTie, AutoMovieArchetypeHandkerchief, AutoMovieArchetypeHat,
  AutoMovieArchetypeNecktie, AutoMovieArchetypeSpectacles, AutoMovieArchetypeWatch,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { faceFrame } from "../../../internal/gesture/faceFrame";
import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanHabit as Habit } from "../../../templates/everyday/tasks/AutoMovieMotionHumanHabit";
import { donned } from "../internal/donned";
import { socialActCase } from "../internal/socialActCase";
import { softHeld } from "../internal/softHeld";
import { softStrand } from "../internal/softStrand";
import {
  actingApart, actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder, actingPast,
  actingRises, actingShows,
} from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, facing, goesTo, gripsOn, region, siteAt, TOP, touches, UP, workCase, X } from "./workCase";

const { at, inHand, loose } = socialActCase;
const { other } = AutoMovieMotionHumanSide;

/** Hair, glasses, clothes and skin are touched where and in the order that each habit names. */
export function habitFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...tucking(), ...flipping(), ...brushing(), ...tying(), ...leading(), ...glasses(), ...hats(), ...ties(), ...collars(), ...scarves(), ...fiddling(),
    ...sleeves(), ...coats(), ...dusting(), ...pockets(), ...wiping(), ...shading(), ...covering(), ...nails(),
  ];
}

const DOWN = { x: 0, y: -1, z: 0 } as const;

function tucking(): readonly IMotionFeatureCase[] {
  return ([["practical", "right"], ["shy", "left"], ["flirtatious", "both"]] as const).map(([mood, hand]) => {
    const tuck = Habit.TUCKS[mood];
    const sides: readonly AutoMovieHumanSide[] = hand === "both" ? ["left", "right"] : [hand];
    return actingCase(`habit-tuck-hair-${mood}`, Habit.tuckHair({ ...tuck, hand, approach: 0.4 }), [
      actingOrder("gathered", "stroke", "tucked"),
      ...sides.flatMap((side): readonly IMotionFeaturePromise[] => [
        actingMeets(sided("indexPad", side), sided("temple", side), actingAt("gathered")),
        actingApart(sided("indexPad", side), sided("ear", side), actingAt("stroke"), { maximum: 0.08 }),
        actingPast(sided("indexPad", side), "above", sided("ear", side), actingAt("stroke")),
        actingMeets(sided("indexPad", side), sided("neck", side), actingAt("tucked")),
      ]),
      actingBends("head", "abduction", "stroke", hand === "both" ? 0 : hand === "right" ? tuck.tiltDegrees : -tuck.tiltDegrees),
      ...(hand === "both" ? [] : [actingMoves(sided("palm", other(hand)), "start", "stroke", { maximum: 0.06 })]),
      ...(mood === "practical" ? [] : [actingShows(mood === "shy" ? "mouthPressLeft" : "mouthSmileRight", "stroke", 0.2)]),
    ]);
  });
}

function flipping(): readonly IMotionFeatureCase[] {
  return ([["confident", "left"], ["impatient", "right"]] as const).map(([mood, side]) => {
    const flip = Habit.FLIPS[mood];
    const sign: number = side === "left" ? 1 : -1;
    return actingCase(`habit-hair-flip-${mood}`, Habit.hairFlip({ ...flip, toward: side }), [
      actingOrder("dipped", "stroke", "strokeLeave"),
      actingBends("head", "flexion", "dipped", flip.dipDegrees), actingBends("head", "flexion", "stroke", -flip.liftDegrees),
      actingBends("head", "twist", "stroke", sign * flip.turnDegrees), actingBends("head", "abduction", "stroke", -sign * flip.tiltDegrees),
      { type: "last", from: actingEvent("dipped"), to: actingEvent("stroke"), minimum: flip.whip - CLOCK, maximum: flip.whip + CLOCK },
      actingBends("head", "twist", "end", 0),
    ]);
  });
}

function brushing(): readonly IMotionFeatureCase[] {
  return ([["casual", ["right"]], ["stressed", ["left", "right"]], ["grooming", ["left"]]] as const).map(([mood, sides]) => {
    const brush = Habit.BRUSHES[mood];
    return actingCase(`habit-brush-hair-${mood}`, Habit.brushHairBack({ ...brush, sides, approach: 0.45 }), [
      actingOrder("open", "stroke", "swept"),
      ...sides.flatMap((side: AutoMovieHumanSide): readonly IMotionFeaturePromise[] => sides.length === 1
        ? [
            actingMeets(sided("middlePad", side), "forehead", actingAt("open")), actingMeets(sided("middlePad", side), "crown", actingAt("stroke")),
            actingMeets(sided("middlePad", side), "nape", actingAt("swept")),
          ]
        : [
            actingMeets(sided("middlePad", side), sided("temple", side), actingAt("open")),
            actingApart(sided("middlePad", side), "crown", actingAt("stroke"), { maximum: 0.1 }),
            actingMeets(sided("middlePad", side), sided("neck", side), actingAt("swept")),
          ]),
      actingBends("head", "flexion", "stroke", brush.body.angles.head[0]),
      ...("rest" in brush ? [{
        type: "last" as const, from: actingEvent("stroke"), to: actingEvent("strokeLeave"), minimum: brush.rest - CLOCK, maximum: brush.rest + CLOCK,
      }] : []),
    ]);
  });
}

function tying(): readonly IMotionFeatureCase[] {
  const seat = { low: "nape", mid: "headBack", high: "crown" } as const;
  const gathered = (height: keyof typeof seat): readonly IMotionFeaturePromise[] => [
    actingMeets("palmLeft", "templeLeft", actingAt("gathered")), actingMeets("palmRight", "templeRight", actingAt("gathered")),
    actingApart("palmLeft", seat[height], actingAt("held"), { maximum: 0.16 }),
    // The tail is drawn apart.
    { type: "travel", point: region("palmLeft"), from: actingEvent("tied"), to: actingEvent("tugged"), along: X, minimum: 0.03 },
  ];
  return [
    ...(["low", "high"] as const).map((height) => actingCase(
      `habit-tie-hair-mimed-${height}`, Habit.tieHairUp({ hand: "right", tail: Habit.TAILS[height], wraps: 2, pace: Habit.TIE_PACE }), [
        actingOrder("gathered", "held", "wrapping", "wrapped", "tied", "tugged"), ...gathered(height),
        // Half a turn leads to the other side of the tail.
        {
          type: "travel", point: { type: "socket", socket: "gripRight" }, from: actingEvent("wrapping"), minimum: 0.045,
          to: { type: "share", from: actingEvent("wrapping"), to: actingEvent("wrapped"), share: 1 / 4 },
        },
      ],
    )),
    workCase({
      name: "habit-tie-hair",
      props: [BENCH, loose("tie", AutoMovieArchetypeHairTie.create({
        location: LOCATION, id: "tie", kind: "scrunchie", ...AutoMovieArchetypeHairTie.REFERENCE.scrunchie,
      }), at(-0.2, TOP, 0.45))],
      play: Habit.tieHairUp({ hand: "right", tie: "tie", tail: Habit.TAILS.mid, wraps: 3, pace: Habit.TIE_PACE }),
      promises: [
        actingOrder("gathered", "held", "tieTaken", "wrapping", "wrapped", "tied", "tugged"), ...gathered("mid"),
        gripsOn("right", "tie", "stretchGripRight", "tieTaken", "tied"), touches("right", "tie", false, actingAt("tugged")),
        { type: "apart", a: siteAt("tie", "hairWear"), b: region("headBack"), during: actingAt("tied", "end"), maximum: 0.02 },
      ],
    }),
  ];
}

/** A lock of hair that hangs at a temple, a tail at the back of the head, and an end of a scarf before the chest. */
const lock = (side: AutoMovieHumanSide) => {
  const out: number = side === "left" ? 0.08 : -0.08;
  return softStrand({
    id: `lock-${side}`, bone: "head", offset: { x: out, y: 0.12, z: 0.05 }, root: { x: out, y: 1.65, z: 0.06 },
    length: 0.25, diameter: 0.006, linearMass: 0.01, particles: 11,
  });
};
const tail = () => softStrand({
  id: "tail", bone: "head", offset: { x: 0, y: 0.1, z: -0.1 }, root: { x: 0, y: 1.63, z: -0.09 }, length: 0.3, diameter: 0.02, linearMass: 0.08, particles: 13,
});
const scarf = () => softStrand({
  id: "scarf", bone: "chest", offset: { x: -0.08, y: 0.2, z: 0.12 }, root: { x: -0.08, y: 1.42, z: 0.12 }, length: 0.5, diameter: 0.02, linearMass: 0.12, particles: 21,
});

/** The hand holds what it leads, and opens on it at the end. */
function leading(): readonly IMotionFeatureCase[] {
  const { shy } = Habit.TUCKS;
  const { casual } = Habit.BRUSHES;
  return [
    workCase({
      name: "habit-tuck-lock", props: [lock("right")],
      play: Habit.tuckHair({ ...shy, hand: "right", approach: 0.4, locks: { right: { prop: "lock-right", particle: 2 } } }),
      promises: [
        actingOrder("gathered", "stroke", "tucked"), ...softHeld("right", "lock-right", "gathered", "tucked"),
        actingPast("palmRight", "behind", "templeRight", actingAt("tucked")),
      ],
    }),
    workCase({
      name: "habit-brush-lock", props: [lock("right")],
      play: Habit.brushHairBack({ ...casual, sides: ["right"], approach: 0.45, locks: { right: { prop: "lock-right", particle: 2 } } }),
      promises: [
        actingOrder("open", "stroke", "swept"), ...softHeld("right", "lock-right", "open", "swept"),
        actingPast("palmRight", "behind", "templeRight", actingAt("swept")),
      ],
    }),
    workCase({
      name: "habit-tie-tail", props: [tail()],
      play: Habit.tieHairUp({ hand: "right", tail: Habit.TAILS.mid, wraps: 2, pace: Habit.TIE_PACE, lock: { prop: "tail", particle: 3 } }),
      promises: [
        actingOrder("gathered", "held", "wrapping", "wrapped", "tied", "tugged"), ...softHeld("left", "tail", "held", "tuggedLeave"),
        { type: "travel", point: region("palmLeft"), from: actingEvent("tied"), to: actingEvent("tugged"), along: X, minimum: 0.03 },
      ],
    }),
    workCase({
      name: "habit-wrap-soft-scarf", props: [scarf()],
      play: Habit.adjustScarf({
        ...Habit.SCARVES.wrapTighter, side: "right", approach: 0.4, leads: [{ side: "right", prop: "scarf", particle: 8 }],
      }),
      promises: [
        actingOrder("open", "stroke"), ...softHeld("right", "scarf", "open", "stroke"),
        actingPast("palmRight", "left", "sternum", actingAt("stroke"), 0.08),
      ],
    }),
  ];
}

/** The nose socket of glasses at the bridge, and some metres off it: down the nose is negative. */
const NOSE: IAutoMovieMotionFrameTarget = faceFrame("noseBridge", { x: 0, y: 0, z: -1 }, UP);
const onNose = (up: number, ahead: number): IAutoMovieMotionFrameTarget => ({ type: "offset", of: NOSE, transform: at(0, -ahead, up) });

function glasses(): readonly IMotionFeatureCase[] {
  const pair = () => inHand("glasses", AutoMovieArchetypeSpectacles.create({
    location: LOCATION, id: "glasses", ...AutoMovieArchetypeSpectacles.REFERENCE,
  }, 1), "right", "hold");
  const worn = (up: number, ahead: number) => [donned("glasses", "right", { type: "site", site: "noseBridge" }, onNose(up, ahead))];
  const pace = { reach: 0.5, withdraw: 0.45 };
  return [
    workCase({
      name: "habit-push-glasses", props: [pair()], before: worn(-0.015, 0.008),
      play: Habit.adjustGlasses({ type: "pushBridge", glasses: "glasses", hand: "right", seat: NOSE, move: 0.3, ...pace }),
      promises: [
        actingOrder("glassesTaken", "glassesPlaced"), gripsOn("right", "glasses", "hold", "glassesTaken", "glassesPlaced"),
        { type: "travel", measure: "height", point: siteAt("glasses", "wear"), from: actingEvent("glassesTaken"), to: actingEvent("glassesPlaced"), minimum: 0.01, maximum: 0.02 },
        touches("right", "glasses", false, actingAt("end")),
      ],
    }),
    workCase({
      name: "habit-peer-over-glasses", props: [pair()], before: worn(0, 0),
      play: Habit.adjustGlasses({
        type: "peerOver", glasses: "glasses", hand: "right", seat: onNose(-0.018, 0.01), move: 0.35, ...pace, body: Habit.OVER_GLASSES.peer,
        after: { hold: 0.8, ease: 0.4 },
      }),
      promises: [
        actingOrder("glassesTaken", "glassesPlaced", "handBack", "eased"),
        { type: "apart", a: siteAt("glasses", "wear"), b: region("noseBridge"), during: actingAt("glassesPlaced", "eased"), minimum: 0.015, maximum: 0.026 },
        actingBends("head", "flexion", "eased", Habit.OVER_GLASSES.peer.angles.head[0]), actingShows("eyeLookUpLeft", "eased", 0.5),
      ],
    }),
    workCase({
      name: "habit-straighten-glasses", props: [pair()], before: worn(0, 0),
      play: Habit.adjustGlasses({ type: "straightenTemples", glasses: "glasses", hand: "right", seat: onNose(0.004, 0), move: 0.3, ...pace }),
      promises: [
        gripsOn("right", "glasses", "templeRight", "glassesTaken", "glassesPlaced"), gripsOn("left", "glasses", "templeLeft", "glassesTaken", "glassesPlaced"),
        touches("left", "glasses", false, actingAt("end")),
      ],
    }),
    workCase({
      name: "habit-fold-glasses", props: [pair()], before: worn(0, 0),
      play: Habit.adjustGlasses({
        type: "removeAndFold", glasses: "glasses", hand: "right", foldDegrees: 90,
        cleared: facing(0, 1.58, 0.32, AHEAD, DOWN), lowered: facing(0, 1.25, 0.34, AHEAD, DOWN),
        pace: { reach: 0.5, clear: 0.4, lower: 0.6, grasp: 0.35, fold: 0.35, withdraw: 0.5 },
      }),
      promises: [
        actingOrder("glassesTaken", "cleared", "lowered", "temple1", "folded1", "temple2", "folded2"),
        gripsOn("right", "glasses", "rimRight", "glassesTaken", "folded2"), goesTo("glasses", "hold", "cleared", "lowered", DOWN, 0.25),
        gripsOn("left", "glasses", "templeLeft", "temple1", "folded1"), gripsOn("left", "glasses", "templeRight", "temple2", "folded2"),
        // Each end swings in to the front.
        { type: "apart", a: siteAt("glasses", "templeTipLeft"), b: siteAt("glasses", "hold"), during: actingAt("folded1"), maximum: 0.1 },
        { type: "apart", a: siteAt("glasses", "templeTipRight"), b: siteAt("glasses", "hold"), during: actingAt("lowered", "folded1"), minimum: 0.11 },
        { type: "apart", a: siteAt("glasses", "templeTipRight"), b: siteAt("glasses", "hold"), during: actingAt("folded2"), maximum: 0.1 },
      ],
    }),
    workCase({
      name: "habit-chew-glasses", props: [pair()],
      play: Habit.adjustGlasses({
        type: "chewTempleTip", glasses: "glasses", tip: "templeTipRight", hand: "right", move: 0.8, hold: 1.2, withdraw: 0.6, body: Habit.OVER_GLASSES.ponder,
      }),
      promises: [
        { type: "meet", a: siteAt("glasses", "templeTipRight"), b: region("mouth"), during: actingDuring("chewed", "chewedLeft") },
        actingBends("head", "abduction", "chewed", Habit.OVER_GLASSES.ponder.angles.head[1]), touches("right", "glasses", true, actingAt("start", "end")),
      ],
    }),
    actingCase("habit-mime-glasses", Habit.adjustGlasses({ type: "mimed", hand: "left", approach: 0.4, hold: 0.3 }), [
      actingMeets("indexPadLeft", "noseBridge", actingDuring("stroke", "strokeLeave")),
    ]),
  ];
}

/** The inside top of a hat on the crown, tilted by degrees, forward when positive. */
const onCrown = (degrees: number): IAutoMovieMotionFrameTarget =>
  ({ type: "offset", of: faceFrame("crown", UP, AHEAD), transform: at(0, 0, 0, degrees, X) });

function hats(): readonly IMotionFeatureCase[] {
  const hat = () => inHand("hat", AutoMovieArchetypeHat.create({
    location: LOCATION, id: "hat", style: "brimHat", width: 0.32, height: 0.11, depth: 0.176, thickness: 0.003, mass: 0.14,
  }, 1), "right", "hold");
  const times = { hat: "hat", hand: "right", reach: 0.6, move: 0.35, withdraw: 0.6 } as const;
  const before = [donned("hat", "right", { type: "site", site: "crown" }, onCrown(0))];
  return [
    workCase({
      name: "habit-pull-brim", props: [hat()], before,
      play: Habit.adjustHat({ type: "pullBrimDown", ...times, seat: onCrown(12) }),
      promises: [
        gripsOn("right", "hat", "frontBrim", "hatTaken", "hatPlaced"), goesTo("hat", "frontBrim", "hatTaken", "hatPlaced", DOWN, 0.02),
        touches("right", "hat", false, actingAt("end")),
      ],
    }),
    // The author names another place of the brim, and the hand takes that one.
    workCase({
      name: "habit-pull-brim-at-side", props: [hat()], before,
      play: Habit.adjustHat({ type: "pullBrimDown", ...times, brim: { ...Habit.HAT_BRIM, front: Habit.HAT_BRIM.right }, seat: onCrown(12) }),
      promises: [
        gripsOn("right", "hat", "hold", "hatTaken", "hatPlaced"), goesTo("hat", "frontBrim", "hatTaken", "hatPlaced", DOWN, 0.02),
      ],
    }),
    workCase({
      name: "habit-tilt-hat-back", props: [hat()], before,
      play: Habit.adjustHat({ type: "tiltBack", ...times, seat: onCrown(-15) }),
      promises: [
        gripsOn("right", "hat", "frontBrim", "hatTaken", "hatPlaced"), goesTo("hat", "frontBrim", "hatTaken", "hatPlaced", UP, 0.025),
      ],
    }),
    workCase({
      name: "habit-seat-hat", props: [hat()], before: [donned("hat", "right", { type: "site", site: "crown" }, onCrown(-15))],
      play: Habit.adjustHat({ type: "seatSnug", ...times, seat: onCrown(0) }),
      promises: [
        gripsOn("right", "hat", "hold", "hatTaken", "hatPlaced"), gripsOn("left", "hat", "leftBrim", "hatTaken", "hatPlaced"),
        goesTo("hat", "frontBrim", "hatTaken", "hatPlaced", DOWN, 0.025),
      ],
    }),
  ];
}

function ties(): readonly IMotionFeatureCase[] {
  return ([["tighten", 0.04, UP, 0.035], ["loosen", 0, DOWN, 0.04], ["straighten", 0, DOWN, 0.004]] as const).map(([way, from, along, least]) => {
    const knot = Habit.KNOTS[way];
    return workCase({
      name: `habit-tie-${way}`,
      props: [{
        ...inHand("tie", AutoMovieArchetypeNecktie.create({
          location: LOCATION, id: "tie", kind: "necktie", ...AutoMovieArchetypeNecktie.REFERENCE.necktie,
        }, 1), "right", "wideBlade"), travels: { knotDrop: from },
      }],
      before: [donned("tie", "right", { type: "site", site: "nape" }, faceFrame("nape", UP, AHEAD))],
      play: Habit.adjustTie({ ...knot, tie: "tie", hand: "right", reach: 0.6, withdraw: 0.6 }),
      promises: [
        gripsOn("right", "tie", "knot", "knotHeld", "knotLeft"), goesTo("tie", "knot", "knotHeld", way === "loosen" ? "slid3" : "slid1", along, least),
        actingBends("head", "flexion", "knotHeld", knot.body.angles.head[0]),
        "steady" in knot ? gripsOn("left", "tie", "narrowBlade", "knotHeld", "knotLeft") : touches("left", "tie", false, actingDuring("start", "end")),
      ],
    });
  });
}

function collars(): readonly IMotionFeatureCase[] {
  const { pullMetres, tiltDegrees } = Habit.COLLAR_TUG;
  const { downMetres } = Habit.LAPEL_TUG;
  return [
    actingCase("habit-tug-collar", Habit.tugCollar({ ...Habit.COLLAR_TUG, side: "right", approach: 0.4 }), [
      actingOrder("stroke", "tug1", "tug2", "strokeEnd"), actingMeets("indexPadRight", "throat", actingAt("stroke", "strokeEnd")),
      actingApart("indexPadRight", "throat", actingAt("tug1", "tug2"), { minimum: pullMetres - 0.003, maximum: pullMetres + 0.003 }),
      // The head bends away from the hand.
      actingBends("head", "abduction", "stroke", -tiltDegrees),
    ]),
    actingCase("habit-adjust-lapels", Habit.adjustLapels({ ...Habit.LAPEL_TUG, approach: 0.45 }), [
      actingOrder("open", "stroke", "strokeLeave"),
      ...(["left", "right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => [
        actingApart(sided("palm", side), sided("chest", side), actingAt("open"), { maximum: 0.14 }),
        actingRises(sided("palm", side), "openLeave", "stroke", { minimum: -downMetres - 0.01, maximum: -downMetres + 0.01 }),
      ]),
      actingShows("mouthPressLeft", "stroke", 0.3),
    ]),
  ];
}

function scarves(): readonly IMotionFeatureCase[] {
  const { wrapTighter, loosen } = Habit.SCARVES;
  return [
    actingCase("habit-wrap-scarf", Habit.adjustScarf({ ...wrapTighter, side: "right", approach: 0.4 }), [
      actingOrder("open", "stroke"), actingPast("palmRight", "right", "sternum", actingAt("open")),
      actingPast("palmRight", "left", "sternum", actingAt("stroke"), 0.08), actingPast("palmRight", "above", "shoulderLeft", actingAt("stroke")),
      actingMoves("palmLeft", "start", "stroke", { maximum: 0.06 }),
    ]),
    actingCase("habit-loosen-scarf", Habit.adjustScarf({ ...loosen, approach: 0.45 }), [
      ...(["palmLeft", "palmRight"] as const).flatMap((palm): readonly IMotionFeaturePromise[] => [
        actingApart(palm, "throat", actingAt("open"), { maximum: 0.18 }),
        actingRises(palm, "openLeave", "stroke", { minimum: -loosen.dropMetres - 0.015, maximum: -loosen.dropMetres + 0.015 }),
      ]),
    ]),
  ];
}

function fiddling(): readonly IMotionFeatureCase[] {
  const watch = () => inHand("watch", AutoMovieArchetypeWatch.create({
    location: LOCATION, id: "watch", wristDiameter: 0.062, thickness: 0.002, strapWidth: 0.018, crownDiameter: 0.007, crownSide: "right",
  }, 1), "right", "hold");
  /** The underside of the case on the left wrist, moved along the arm and turned about its normal. */
  const seat = (along: number): IAutoMovieMotionFrameTarget => ({
    type: "offset", of: { type: "site", site: "wristLeft" }, transform: at(0, 0, along, 180, X),
  });
  const { slideMetres, repeat } = Habit.NECKLACE_FIDGET;
  const pace = { reach: 0.6, turn: 0.35, settle: 0.2, withdraw: 0.5 };
  const shown: IMotionFeaturePromise = actingApart("palmLeft", "abdomen", actingAt("start"), { minimum: 0.25 });
  return [
    workCase({
      name: "habit-twist-ring",
      props: [{
        ...inHand("ring", AutoMovieArchetypeFingerRing.create({ location: LOCATION, id: "ring", circumference: 0.058, wire: 0.002, mass: 0.004 }), "right", "hold"),
        travels: { spin: 0 },
      }],
      before: [donned("ring", "right", { type: "segment", link: "leftRingProximal", share: 0.4 })],
      play: Habit.twistRing({ ring: "ring", wears: "left", turns: 3, degrees: 60, shown: Habit.AT_WAIST, pace }),
      promises: [
        actingOrder("ringHeld", "turned1", "turned2", "turned3", "ringLeft"), gripsOn("right", "ring", "bandRight", "ringHeld", "ringLeft"), shown,
        { type: "apart", a: region("ringPadLeft"), b: siteAt("ring", "wear"), during: actingDuring("start", "end"), maximum: 0.08 },
      ],
    }),
    workCase({
      name: "habit-nudge-watch", props: [watch()], before: [donned("watch", "right", { type: "site", site: "wristLeft" }, seat(0))],
      play: Habit.adjustWatch({
        type: "nudgeCase", watch: "watch", wears: "left", seat: seat(0.012), shown: Habit.AT_WAIST, pace: { reach: 0.6, move: 0.3, withdraw: 0.5 },
      }),
      promises: [
        gripsOn("right", "watch", "hold", "watchTaken", "watchPlaced"), touches("right", "watch", false, actingAt("end")),
        { type: "apart", a: siteAt("watch", "wear"), b: region("wristLeft"), during: actingAt("watchPlaced", "end"), minimum: 0.009, maximum: 0.015 },
      ],
    }),
    workCase({
      name: "habit-wind-watch", props: [{ ...watch(), travels: { crown: 0 } }], before: [donned("watch", "right", { type: "site", site: "wristLeft" }, seat(0))],
      play: Habit.adjustWatch({ type: "windCrown", watch: "watch", wears: "left", turns: 4, degrees: 40, shown: Habit.AT_WAIST, pace }),
      promises: [
        actingOrder("crownHeld", "wound1", "wound2", "wound3", "wound4", "crownLeft"), gripsOn("right", "watch", "crownPinch", "crownHeld", "crownLeft"),
      ],
    }),
    actingCase("habit-fidget-necklace", Habit.fidgetNecklace({ ...Habit.NECKLACE_FIDGET, side: "right", approach: 0.4 }), [
      actingOrder("stroke", ...Array.from({ length: repeat.count }, (_, i) => `slid${i + 1}`), "strokeEnd"),
      actingMeets("indexPadRight", "sternum", actingAt("stroke", "strokeEnd")),
      { type: "travel", point: region("indexPadRight"), from: actingEvent("stroke"), to: actingEvent("slid1"), along: { x: -1, y: 0, z: 0 }, minimum: slideMetres * 0.8 },
    ]),
  ];
}

function sleeves(): readonly IMotionFeatureCase[] {
  return [workCase({ name: "habit-roll-sleeves", play: Habit.rollUpSleeves({ ...Habit.SLEEVES, sides: ["left", "right"], approach: 0.5 }), promises: [
    actingOrder("leftHeld", "leftFold1", "leftAgain2", "leftFold2", "rightHeld", "rightFold1", "rightAgain2", "rightFold2"),
    ...(["left", "right"] as const).flatMap((arm): readonly IMotionFeaturePromise[] => [
      actingApart(sided("indexPad", other(arm)), sided("wrist", arm), actingAt(`${arm}Held`), { maximum: 0.07 }),
      actingApart(sided("indexPad", other(arm)), sided("elbow", arm), actingAt(`${arm}Fold2`), { maximum: 0.17 }),
      actingApart(sided("indexPad", other(arm)), sided("wrist", arm), actingAt(`${arm}Fold2`), { minimum: 0.12 }),
    ]),
    actingShows("browDownLeft", "end", 0.3),
  ] })];
}

function coats(): readonly IMotionFeatureCase[] {
  const { huddle, popCollar } = Habit.COATS;
  const shut: readonly IMotionFeaturePromise[] = [
    // The hands pass each other, the right one over the left.
    actingPast("palmLeft", "right", "sternum", actingAt("stroke")), actingPast("palmRight", "left", "sternum", actingAt("stroke")),
    actingPast("palmRight", "ahead", "palmLeft", actingAt("stroke")), actingBends("leftShoulder", "abduction", "stroke", 10),
    actingBends("rightShoulder", "abduction", "stroke", 10),
  ];
  return [
    workCase({ name: "habit-pull-coat-closed", play: Habit.pullCoatClosed({ ...huddle, approach: 0.45, stays: true }), promises: [
      actingOrder("open", "stroke"), ...shut, actingBends("head", "flexion", "stroke", huddle.body.angles.head[0]),
      actingMoves("palmLeft", "stroke", "end", { maximum: 0.01 }), actingMoves("palmRight", "stroke", "end", { maximum: 0.01 }),
    ] }),
    actingCase("habit-pop-collar", Habit.pullCoatClosed({ ...popCollar, approach: 0.45 }), [
      actingOrder("collarHeld", "popped", "open", "stroke", "strokeLeave"),
      actingRises("palmLeft", "collarHeld", "popped", { minimum: 0.04 }), actingRises("palmRight", "collarHeld", "popped", { minimum: 0.04 }), ...shut,
      actingPast("palmLeft", "left", "sternum", actingAt("end")),
    ]),
  ];
}

function dusting(): readonly IMotionFeatureCase[] {
  const { smugShoulder, shoulder, seat, frontAndThighs, full } = Habit.DUSTING;
  return [
    ...([["smugShoulder", smugShoulder], ["shoulder", shoulder]] as const).map(([name, dust]) =>
      actingCase(`habit-dust-${name}`, Habit.dustOffClothes({ ...dust, side: "right", approach: 0.45 }), [
        actingOrder("shoulder", "shoulderEnd"), actingMeets("middlePadRight", "shoulderLeft", actingAt("shoulder", "shoulderEnd")),
        { ...stroke("shoulder", 2, "middlePadRight"), minimum: 0.04 },
        ...(name === "shoulder" ? [] : [actingShows("mouthSmileRight", "shoulder", 0.5)]),
      ])),
    ...([["frontAndThighs", frontAndThighs], ["full", full]] as const).map(([name, dust]) =>
      actingCase(`habit-dust-${name}`, Habit.dustOffClothes({ ...dust, side: "right", approach: 0.45 }), [
        actingOrder(...dust.places.flatMap((place) => [place, `${place}End`])),
        actingMeets("palmLeft", "chestLeft", actingAt("front", "frontEnd")), actingMeets("palmRight", "hipRight", actingAt("thighs", "thighsEnd")),
        { ...stroke("front", 2, "palmLeft"), along: DOWN, minimum: 0.04 }, { ...stroke("thighs", 2, "palmRight"), along: DOWN, minimum: 0.08 },
        ...(name === "full" ? [actingPast("palmLeft", "behind", "hipLeft", actingAt("seat"))] : []),
      ])),
    actingCase("habit-dust-seat", Habit.dustOffClothes({ ...seat, side: "right", approach: 0.45 }), [
      ...(["palmLeft", "palmRight"] as const).flatMap((palm): readonly IMotionFeaturePromise[] => [
        actingApart(palm, "seat", actingAt("seat"), { maximum: 0.18 }), { ...stroke("seat", 3, palm), along: DOWN, minimum: 0.06 },
      ]),
      actingPast("palmLeft", "left", "seat", actingAt("seat")), actingPast("palmRight", "right", "seat", actingAt("seat")),
    ]),
  ];
}

/** The way of the first stroke at a place, from its near end to the far one. */
function stroke(
  place: string, count: number, name: Parameters<typeof actingMeets>[0],
): Extract<IMotionFeaturePromise, { type: "travel" }> {
  return {
    type: "travel", point: region(name), from: actingEvent(place),
    to: { type: "share", from: actingEvent(place), to: actingEvent(`${place}End`), share: 1 / (2 * count) },
  };
}

function pockets(): readonly IMotionFeatureCase[] {
  const { POCKETS, POCKETED } = Habit;
  const times = { approach: 0.4, move: 0.3, hold: 0.8, retract: 0.4 };
  const inside = {
    trouserFront: "pocketFront", trouserBack: "hip", coat: "hip", hoodieKangaroo: "hip",
  } as const;
  return [
    ...(["trouserFront", "trouserBack", "coat", "hoodieKangaroo"] as const).map((kind) =>
      actingCase(`habit-pockets-${kind}`, Habit.handsInPockets({
        ...times, sides: ["left", "right"], pocket: POCKETS[kind], fingers: kind === "coat" ? POCKETED.thumbsOut : POCKETED.deep,
      }), [
        actingOrder("open", "stroke", "strokeLeave", "drawn"),
        ...(["left", "right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => [
          kind === "hoodieKangaroo"
            // From the sides to before the belly.
            ? { type: "travel", point: region(sided("palm", side)), from: actingEvent("open"), to: actingEvent("stroke"), along: { x: side === "left" ? -1 : 1, y: 0, z: 0 }, minimum: 0.05 }
            : actingRises(sided("palm", side), "open", "stroke", { maximum: -0.06 }),
          actingApart(sided("palm", side), sided(inside[kind], side), actingAt("stroke"), { maximum: 0.22 }),
          actingMoves(sided("palm", side), "stroke", "strokeLeave", { maximum: 0.01 }),
        ]),
      ])),
    workCase({
      name: "habit-hands-out-of-pockets",
      before: [Habit.handsInPockets({ ...times, sides: ["right"], pocket: POCKETS.trouserFront, fingers: POCKETED.deep, stays: true })],
      play: Habit.handsOutOfPockets({ sides: ["right"], pocket: POCKETS.trouserFront, move: 0.3, retract: 0.4 }),
      promises: [
        // The act before it leaves the hand in the pocket.
        actingApart("palmRight", "pocketFrontRight", actingAt("start"), { maximum: 0.12 }), actingRises("palmRight", "start", "stroke", { minimum: 0.06 }),
      ],
    }),
    actingCase("habit-rummage-pocket", Habit.handsInPockets({
      ...times, sides: ["left"], pocket: POCKETS.trouserFront, fingers: POCKETED.deep, rummage: { repeat: { count: 3, cycle: 0.4 }, metres: 0.03 },
    }), [
      actingOrder("open", "stroke", "strokeEnd", "strokeLeave", "drawn"), { ...stroke("stroke", 3, "palmLeft"), along: UP, minimum: 0.01 },
      actingMoves("palmRight", "start", "stroke", { maximum: 0.06 }),
    ]),
  ];
}

function wiping(): readonly IMotionFeatureCase[] {
  const cloth = () => inHand("cloth", AutoMovieArchetypeHandkerchief.create({
    location: LOCATION, id: "cloth", ...AutoMovieArchetypeHandkerchief.REFERENCE,
  }, 1), "right", "grip");
  const { flick, ...sweat } = Habit.SWEAT;
  const { rough, polite } = Habit.MOUTHS;
  return [
    actingCase("habit-wipe-sweat", Habit.wipeSweat({ ...sweat, flick, hand: "right", approach: 0.4 }), [
      actingOrder("open", "across", "stroke", "flicked"), actingMeets("handBackRight", "templeLeft", actingAt("open")),
      actingMeets("handBackRight", "forehead", actingAt("across")), actingMeets("handBackRight", "templeRight", actingAt("stroke")),
      actingPast("palmRight", "right", "shoulderRight", actingAt("flicked")),
    ]),
    workCase({
      name: "habit-wipe-sweat-cloth", props: [cloth()],
      play: Habit.wipeSweat({ ...sweat, hand: "right", approach: 0.5, cloth: { prop: "cloth", site: "centerDab" } }),
      promises: [
        actingOrder("open", "across", "stroke"),
        ...([["open", "templeLeft"], ["across", "forehead"], ["stroke", "templeRight"]] as const).map(([event, place]): IMotionFeaturePromise => ({
          type: "meet", a: siteAt("cloth", "centerDab"), b: region(place), during: actingAt(event),
        })),
        touches("right", "cloth", true, actingAt("start", "end")),
      ],
    }),
    actingCase("habit-wipe-tears", Habit.wipeTears({ ...Habit.TEARS, hand: "left", eyes: ["left", "right"], approach: 0.45 }), [
      actingOrder("leftTear", "leftWiped", "rightTear", "rightWiped"), actingMeets("indexPadLeft", "cheekLeft", actingAt("leftWiped")),
      actingMeets("indexPadLeft", "cheekRight", actingAt("rightWiped")),
      actingApart("indexPadLeft", "noseBridge", actingAt("leftTear", "rightTear"), { maximum: 0.025 }), actingShows("browInnerUpLeft", "leftTear", 0.5),
    ]),
    actingCase("habit-wipe-mouth-rough", Habit.wipeMouth({ ...rough, hand: "right", approach: 0.35 }), [
      actingOrder("open", "stroke"), actingApart("handBackRight", "mouth", actingAt("open", "stroke"), { maximum: 0.035 }),
      { type: "travel", point: region("handBackRight"), from: actingEvent("open"), to: actingEvent("stroke"), along: { x: -1, y: 0, z: 0 }, minimum: 0.055 },
    ]),
    workCase({
      name: "habit-dab-mouth", props: [cloth()],
      play: Habit.wipeMouth({ ...polite, hand: "right", approach: 0.5, cloth: { prop: "cloth", site: "centerDab" } }),
      promises: [
        actingOrder("dab1", "lifted1", "dab2"), { type: "meet", a: siteAt("cloth", "centerDab"), b: region("mouth"), during: actingAt("dab1", "dab2") },
        { type: "apart", a: siteAt("cloth", "centerDab"), b: region("mouth"), during: actingAt("lifted1"), minimum: polite.liftMetres - 0.002 },
      ],
    }),
  ];
}

function shading(): readonly IMotionFeatureCase[] {
  const { horizonVisor, brightBlinded } = Habit.SHADES;
  const scanned = (share: number, degrees: number): IMotionFeaturePromise => ({
    type: "bend", bone: "neck", axis: "twist", since: actingEvent("stroke"), minimum: degrees - ANGLE, maximum: degrees + ANGLE,
    during: { type: "at", instants: [{ type: "share", from: actingEvent("stroke"), to: actingEvent("strokeLeave"), share }] },
  });
  return [
    actingCase("habit-horizon-visor", Habit.shieldEyes({ ...horizonVisor, side: "right", approach: 0.45 }), [
      actingApart("palmRight", "forehead", actingAt("stroke", "strokeLeave"), { maximum: 0.14 }),
      actingPast("palmRight", "ahead", "forehead", actingAt("stroke")), actingPast("handBackRight", "above", "palmRight", actingAt("stroke"), 0.005),
      // To the left and then to the right.
      scanned(1 / 4, horizonVisor.scanDegrees), scanned(3 / 4, -horizonVisor.scanDegrees), actingShows("eyeSquintLeft", "stroke", 0.5),
    ]),
    actingCase("habit-blinded", Habit.shieldEyes({ ...brightBlinded, side: "right", approach: 0.3 }), [
      actingPast("palmRight", "ahead", "forehead", actingAt("stroke"), 0.2), actingPast("palmRight", "ahead", "handBackRight", actingAt("stroke"), 0.005),
      actingBends("neck", "twist", "stroke", brightBlinded.turnDegrees), actingShows("eyeBlinkLeft", "stroke", 0.8),
    ]),
    actingCase("habit-cover-ears", Habit.coverEars(Habit.LOUD_NOISE), [
      actingMeets("palmLeft", "earLeft", actingDuring("stroke", "strokeLeave")), actingMeets("palmRight", "earRight", actingDuring("stroke", "strokeLeave")),
      actingBends("leftShoulder", "abduction", "stroke", 12), actingBends("head", "flexion", "stroke", 12), actingShows("eyeBlinkRight", "stroke", 0.8),
    ]),
  ];
}

function covering(): readonly IMotionFeatureCase[] {
  const { shock, horror, giggle, disgust } = Habit.GASPS;
  const covers = actingMeets("middlePadRight", "mouth", actingDuring("stroke", "strokeLeave"));
  return [
    actingCase("habit-pinch-nose", Habit.pinchNose({ ...Habit.STENCH, side: "right", approach: 0.4 }), [
      actingOrder("stroke", "waft1", "waft2", "waft3", "strokeEnd", "strokeLeave"),
      actingApart("indexPadRight", "nose", actingDuring("stroke", "strokeLeave"), { maximum: 0.02 }),
      actingApart("thumbPadRight", "nose", actingDuring("stroke", "strokeLeave"), { maximum: 0.02 }),
      actingPast("indexPadRight", "left", "thumbPadRight", actingAt("stroke"), 0.015),
      { type: "travel", point: region("palmLeft"), from: actingEvent("stroke"), to: actingEvent("waft1"), along: X, minimum: 0.12 },
      actingShows("noseSneerLeft", "stroke", 0.6),
    ]),
    actingCase("habit-cover-mouth-shock", Habit.coverMouth({ ...shock, side: "right" }), [
      covers, actingMeets("palmLeft", "handBackRight", actingDuring("stroke", "strokeLeave")), actingShows("eyeWideLeft", "stroke", 0.6),
    ]),
    actingCase("habit-cover-mouth-horror", Habit.coverMouth({ ...horror, side: "right" }), [
      covers, actingShows("eyeWideLeft", "stroke", 0.6), actingMoves("palmLeft", "start", "stroke", { maximum: 0.12 }),
    ]),
    actingCase("habit-cover-mouth-giggle", Habit.coverMouth({ ...giggle, side: "right" }), [
      covers, actingShows("mouthSmileLeft", "stroke", 0.7),
      {
        type: "bend", bone: "chest", axis: "flexion", since: actingEvent("stroke"), minimum: giggle.shake.degrees - ANGLE, maximum: giggle.shake.degrees + ANGLE,
        during: { type: "at", instants: [{ type: "share", from: actingEvent("stroke"), to: actingEvent("strokeLeave"), share: 1 / (2 * giggle.shake.count) }] },
      },
    ]),
    actingCase("habit-cover-mouth-disgust", Habit.coverMouth({ ...disgust, side: "right" }), [
      covers, actingShows("noseSneerLeft", "stroke", 0.6), actingBends("head", "twist", "stroke", disgust.body.angles.head[2]),
    ]),
  ];
}

function nails(): readonly IMotionFeatureCase[] {
  const { bored, blowAndBuff } = Habit.NAILS;
  const seen: readonly IMotionFeaturePromise[] = [
    actingPast("palmRight", "ahead", "sternum", actingAt("stroke"), 0.15), actingPast("handBackRight", "ahead", "palmRight", actingAt("stroke")),
    { type: "bend", bone: "rightMiddleIntermediate", axis: "flexion", during: actingAt("stroke"), minimum: 70 },
    { type: "aim", bone: "head", at: region("middleTipRight"), during: actingAt("stroke"), maximum: 25 },
  ];
  return [
    actingCase("habit-inspect-nails", Habit.inspectNails({ ...bored, side: "right", approach: 0.5 }), [
      actingOrder("stroke", "strokeLeave"), ...seen, actingShows("eyeDroopLeft", "stroke", 0.3),
    ]),
    actingCase("habit-buff-nails", Habit.inspectNails({ ...blowAndBuff, side: "right", approach: 0.5 }), [
      actingOrder("stroke", "strokeLeave", "buffed", "buffedEnd", "admired", "admiredLeave"), ...seen, actingShows("mouthPucker", "stroke", 0.4),
      actingMeets("indexTipRight", "chestLeft", actingAt("buffed", "buffedEnd")), { ...stroke("buffed", 3, "indexTipRight"), minimum: 0.03 },
    ]),
  ];
}

/** Seconds a clock reading may differ by. */
const CLOCK: number = Math.sqrt(Number.EPSILON);
const { FILM_REFINEMENT_ANGLE: ANGLE } = AutoMovieGeometryFilmToleranceOperations;

const LOCATION = here();
