import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide, AutoMovieHumanoidBone } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanEveryday as Everyday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanRest as Rest } from "../../../templates/everyday/tasks/AutoMovieMotionHumanRest";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingApart, actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder,
  actingPast, actingRises, actingSeatedCase,
} from "./actingCase";
import { BENCH, facing, region, TOP, UP, workCase } from "./workCase";

const { BESIDE } = socialActCase;

/** The hands keep their place on the body, and the body stands the way the manner says. */
export function restFeatures(): readonly IMotionFeatureCase[] {
  return [...resting(), ...folding(), ...akimbo(), boasting(), ...behind(), ...clasping()];
}

/** Each hand comes to the place that is named and stays there to the end over planted soles. */
function resting(): readonly IMotionFeatureCase[] {
  const KEPT: IMotionFeatureCase.IBetween = actingDuring("placed", "end");
  const soles = (["soleLeft", "soleRight"] as const).map((sole) => actingMoves(sole, "start", "end", { maximum: SITE }));
  const kept = (name: string, props: Parameters<typeof Rest.rest>[0], promises: readonly IMotionFeaturePromise[]) =>
    actingCase(`rest-${name}`, Rest.rest(props), [actingOrder("placed"), ...soles, ...promises]);
  return [
    kept("pocket-and-side", { left: "pocket", hold: 1.5 }, [
      actingMeets("palmLeft", "pocketFrontLeft", KEPT), actingMoves("palmRight", "start", "end", { maximum: 0.02 }),
    ]),
    kept("hip-and-pocket", { left: "pocket", right: "hip", hold: 1.5 }, [
      actingMeets("palmLeft", "pocketFrontLeft", KEPT), actingMeets("palmRight", "hipRight", KEPT),
      actingPast("elbowRight", "right", "palmRight", KEPT, 0.05),
    ]),
    kept("crossed", { left: "crossed", right: "crossed", close: 0.4, hold: 1.5 }, [
      actingMeets("palmLeft", "upperArmRight", KEPT), actingMeets("palmRight", "upperArmLeft", KEPT),
      // The fingers close round the arms within the hold.
      { type: "bend", bone: "leftMiddleProximal", axis: "flexion", since: actingEvent("placed"), during: actingAt("wrapped"), minimum: 5 },
    ]),
    kept("clasped-front", { left: "claspedFront", right: "claspedFront", hold: 1.5 }, [
      actingApart("palmLeft", "palmRight", KEPT, { maximum: 0.04 }), actingPast("palmLeft", "ahead", "sternum", KEPT),
    ]),
    kept("clasped-behind", { left: "claspedBehind", right: "claspedBehind", hold: 1.5 }, [
      actingOrder("lowered", "placed"),
      actingMeets("handBackLeft", "lowerBack", KEPT), actingMeets("handBackRight", "palmLeft", KEPT),
    ]),
    kept("behind-head", { left: "behindHead", right: "behindHead", hold: 1.5 }, SIDES.flatMap((side) => [
      actingApart(sided("palm", side), "headBack", KEPT, { maximum: 0.12 }), actingPast(sided("elbow", side), side, sided("palm", side), KEPT, 0.1),
    ])),
    kept("chin-on-fist", { left: "elbowSupport", right: "chinRest", hold: 1.5 }, [
      actingMeets("palmLeft", "elbowRight", KEPT), actingApart("palmRight", "chin", KEPT, { maximum: 0.1 }),
      actingPast("elbowRight", "below", "palmRight", KEPT, 0.1),
    ]),
    ...placing(),
  ];
}

/** A hand rests on any place its author names: on a table, on a friend, or on one's own lap. */
function placing(): readonly IMotionFeatureCase[] {
  const kept: IMotionFeatureCase.IBetween = actingDuring("placed", "end");
  const table = facing(-0.2, TOP, 0.42, UP, AHEAD);
  const on = (side: AutoMovieHumanSide): Rest.IRestPlace => ({ target: { type: "site", site: sided("thighFront", side) } });
  const palm: IMotionFeaturePromise = { type: "faces", point: region("palmRight"), toward: { x: 0, y: -1, z: 0 }, during: kept, maximum: 10 };
  const seconds = 0.9;
  return [
    workCase({
      name: "rest-palm-on-table", props: [BENCH],
      play: Rest.rest({ right: { target: table }, hold: 1.5 }),
      promises: [
        actingOrder("placed"), palm,
        { type: "meet", a: region("palmRight"), b: { type: "world", point: { x: -0.2, y: TOP, z: 0.42 } }, during: kept },
        actingMoves("palmLeft", "start", "end", { maximum: 0.02 }),
      ],
    }),
    // A friend stands to the right, and the hand comes to their near shoulder.
    workCase({
      name: "rest-hand-on-friend", cast: [{ performer: BESIDE[1]!, play: Everyday.stand({ hold: 6 }) }],
      play: Rest.rest({ right: { target: { type: "site", entity: "b", site: "shoulderLeft" } }, hold: 1.5 }),
      promises: [
        actingOrder("placed"),
        { type: "meet", a: region("palmRight"), b: { type: "region", region: "shoulderLeft", subject: "b" }, during: kept },
        actingRises("palmRight", "start", "placed", { minimum: 0.3 }),
      ],
    }),
    // Seated, with the author's own seconds for the way there.
    actingSeatedCase("rest-seated-hands-on-lap", Rest.rest({ left: on("left"), right: on("right"), approach: seconds, hold: 1.5 }), [
      actingOrder("placed"), ...SIDES.map((side) => actingMeets(sided("palm", side), sided("thighFront", side), kept)),
      { type: "last", from: actingEvent("start"), to: actingEvent("placed"), minimum: seconds - CLOCK, maximum: seconds + CLOCK },
      { type: "end", base: "seated" },
    ]),
  ];
}

/** The under hand is in before the top arm closes over it, and goes last. */
function folding(): readonly IMotionFeatureCase[] {
  const cases = [
    ["defensive", "right", "ribs", "upperArm"],
    ["confident", "left", "elbow", "upperArm"],
    ["cold", "right", "ribs", "ribs"],
  ] as const;
  return cases.map(([manner, topArm, underOn, topOn]) => {
    const under: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(topArm);
    return actingCase(`rest-crossed-arms-${manner}`, Rest.crossedArms({ ...Rest.CROSSED_ARMS[manner], topArm }), [
      actingOrder("tucked", "stroke", "strokeLeave", "uncrossed"),
      actingMeets(sided("palm", under), sided(underOn, topArm), actingDuring("tucked", "uncrossed")),
      actingMeets(sided("palm", topArm), sided(topOn, under), STANDS),
      // One forearm lies on the other, on the side away from the body.
      actingPast(sided("forearm", topArm), "ahead", sided("forearm", under), STANDS),
      actingApart(sided("palm", topArm), sided(topOn, under), actingAt("tucked", "uncrossed"), { minimum: 0.05 }),
      ...(manner === "cold" ? [
        // The first shiver goes one way and then the other.
        swung("chest", "flexion", 1 / 72, 1.2), swung("chest", "flexion", 3 / 72, -1.2),
        actingBends("chest", "flexion", "stroke", 14),
      ] : []),
      ...(manner === "confident" ? [actingBends("chest", "flexion", "stroke", -6)] : []),
    ]);
  });
}

/** Both palms are on the hips with the elbows out, and the thumbs point the asked way. */
function akimbo(): readonly IMotionFeatureCase[] {
  const { assertive, exasperated, catchingBreath } = Rest.HANDS_ON_HIPS;
  const { retract: _, ...stays } = assertive;
  return [
    actingCase("rest-hands-on-hips-assertive", Rest.handsOnHips(assertive), [
      actingOrder("stroke", "strokeLeave"), ...onHips(STANDS, "back"), actingBends("chest", "flexion", "stroke", -6),
      ...SIDES.map((side) => actingApart(sided("palm", side), sided("hip", side), actingAt("end"), { minimum: 0.02 })),
    ]),
    // The hands stay to the end when no way back is given.
    actingCase("rest-hands-on-hips-kept", Rest.handsOnHips(stays), onHips(actingDuring("stroke", "end"), "back")),
    actingCase("rest-hands-on-hips-exasperated", Rest.handsOnHips({ ...exasperated, feet: { weight: { side: "left", share: 0.7 } } }), [
      actingOrder("stroke", "strokeLeave"), ...onHips(STANDS, "back"),
      // The hip juts to the performer's left, and one sigh lifts the shoulders and lets them go.
      { type: "travel", along: LEFT, point: { type: "joint", bone: "hips" }, from: actingEvent("start"), to: actingEvent("stroke"), minimum: 0.02 },
      ...SIDES.flatMap((side) => [swung(`${side}Shoulder`, "abduction", 1 / 2, 7), swung(`${side}Shoulder`, "abduction", 1, 0)]),
    ]),
    actingCase("rest-hands-on-hips-catching-breath", Rest.handsOnHips(catchingBreath), [
      actingOrder("stroke", "strokeLeave"), ...onHips(STANDS, "ahead"),
      // The trunk hangs ahead of the hips and heaves three times in four seconds, at 45 a minute.
      { type: "past", point: { type: "joint", bone: "neck" }, of: { type: "joint", bone: "hips" }, along: AHEAD, during: STANDS, minimum: 0.1 },
      ...Array.from({ length: 3 }, (_, i) => i).flatMap((i) => [
        swung("chest", "flexion", (2 * i + 1) / 6, -6), swung("chest", "flexion", (2 * i + 2) / 6, 0),
      ]),
    ]),
  ];
}

/** One foot goes out, the chest and the chin come up, and the foot comes back. */
function boasting(): IMotionFeatureCase {
  return actingCase("rest-boast-akimbo", Rest.boastAkimbo(Rest.BOAST_AKIMBO), [
    actingOrder("loaded", "stroke", "strokeLeave", "released"), ...onHips(STANDS, "back"), ...widened(),
    actingBends("chest", "flexion", "stroke", -12), actingBends("head", "flexion", "stroke", -10),
  ]);
}

/** The hands go round the hips, meet at the small of the back and part again. */
function behind(): readonly IMotionFeatureCase[] {
  const { promenade, paradeRest } = Rest.HANDS_BEHIND_BACK;
  const ROUND: IMotionFeatureCase.IAt = actingAt("passed", "parted");
  const round: readonly IMotionFeaturePromise[] = [
    actingPast("palmLeft", "left", "hipLeft", ROUND), actingPast("palmRight", "right", "hipRight", ROUND),
    actingPast("palmLeft", "behind", "hipLeft", ROUND), actingPast("palmRight", "behind", "hipRight", ROUND),
  ];
  return [
    actingCase("rest-hands-behind-back-promenade", Rest.handsBehindBack({ ...promenade, outer: "right" }), [
      actingOrder("passed", "stroke", "strokeLeave", "parted"), ...round,
      actingMeets("handBackLeft", "lowerBack", STANDS), actingMeets("palmRight", "wristLeft", STANDS),
      // The outer fingers hold the wrist.
      { type: "bend", bone: "rightMiddleProximal", axis: "flexion", since: actingEvent("passed"), during: STANDS, minimum: 10 },
      // The head turns to one side and then to the other.
      swung("head", "twist", 1 / 4, 14), swung("head", "twist", 3 / 4, -14),
    ]),
    actingCase("rest-hands-behind-back-parade", Rest.handsBehindBack({ ...paradeRest, outer: "left" }), [
      actingOrder("loaded", "passed", "stroke", "strokeLeave", "released", "parted"), ...round, ...widened(),
      actingMeets("handBackRight", "lowerBack", STANDS), actingMeets("handBackLeft", "palmRight", STANDS),
      actingMoves("palmRight", "stroke", "strokeLeave", { maximum: SITE }),
    ]),
  ];
}

/** The upper palm lies on the back of the lower hand at the asked height. */
function clasping(): readonly IMotionFeatureCase[] {
  const { formal, nervous } = Rest.CLASPED_HANDS_FRONT;
  const { degrees } = nervous.rub;
  // A hundred a minute over three seconds.
  const count = 5;
  return [
    actingCase("rest-clasped-hands-front-formal", Rest.claspedHandsFront({ ...formal, over: "right" }), [
      actingOrder("stroke", "strokeLeave"), actingMeets("palmRight", "handBackLeft", STANDS),
      actingPast("palmLeft", "below", "abdomen", STANDS, 0.05), actingPast("palmLeft", "ahead", "abdomen", STANDS),
      actingMoves("palmRight", "stroke", "strokeLeave", { maximum: SITE }),
    ]),
    actingCase("rest-clasped-hands-front-nervous", Rest.claspedHandsFront({ ...nervous, over: "left" }), [
      actingOrder("stroke", "strokeLeave"), actingMeets("palmLeft", "handBackRight", STANDS),
      actingPast("palmRight", "above", "abdomen", STANDS), actingPast("palmRight", "ahead", "abdomen", STANDS),
      // The upper thumb bends and stretches once for each rub.
      ...Array.from({ length: count }, (_, i) => i).flatMap((i) => [
        swung("leftThumbProximal", "flexion", (2 * i + 1) / (2 * count), degrees),
        swung("leftThumbProximal", "flexion", (2 * i + 2) / (2 * count), 0),
      ]),
    ]),
  ];
}

/** Both palms on the hips, each elbow farther out than its hand, the fingers opposite the thumbs. */
function onHips(during: IMotionFeatureCase.Span, thumbs: "back" | "ahead"): readonly IMotionFeaturePromise[] {
  return SIDES.flatMap((side) => [
    actingMeets(sided("palm", side), sided("hip", side), during),
    actingPast(sided("elbow", side), side, sided("palm", side), during, 0.05),
    actingPast(sided("middleTip", side), thumbs === "back" ? "ahead" : "behind", sided("thumbTip", side), during),
  ]);
}

/** The left foot stands farther out while the stance is kept, and is back where it was at the end. */
function widened(): readonly IMotionFeaturePromise[] {
  return [
    { type: "travel", along: LEFT, point: { type: "region", region: "soleLeft" }, from: actingEvent("start"), to: actingEvent("stroke"), minimum: 0.1 },
    actingMoves("soleRight", "start", "end", { maximum: SITE }),
    actingMoves("soleLeft", "stroke", "strokeLeave", { maximum: SITE }),
    actingMoves("soleLeft", "start", "end", { maximum: SITE }),
  ];
}

/** A joint has turned by these degrees since `stroke` at a share of the time the stance is kept. */
function swung(
  bone: AutoMovieHumanoidBone,
  axis: IMotionFeaturePromise.IBend["axis"],
  share: number,
  degrees: number,
): IMotionFeaturePromise {
  return {
    type: "bend", bone, axis, since: actingEvent("stroke"), minimum: degrees - ANGLE, maximum: degrees + ANGLE,
    during: { type: "at", instants: [{ type: "share", from: actingEvent("stroke"), to: actingEvent("strokeLeave"), share }] },
  };
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const STANDS: IMotionFeatureCase.IBetween = actingDuring("stroke", "strokeLeave");
const LEFT = { x: 1, y: 0, z: 0 } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;
/** The clock counts in floating point. */
const CLOCK: number = Math.sqrt(Number.EPSILON);
const { FILM_REFINEMENT_ANGLE: ANGLE, FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;
