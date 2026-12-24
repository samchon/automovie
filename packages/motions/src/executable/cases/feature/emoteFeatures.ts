import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanEmote as Emote } from "../../../templates/expression/expressive/AutoMovieMotionHumanEmote";
import { actPromises as See } from "../internal/actPromises";
import { HAND_BREADTHS, HANDS } from "../internal/bodyLengths";
import { digitPromises } from "../internal/digitPromises";
import { facePromises } from "../internal/facePromises";
import {
  actingApart, actingAt, actingBends, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder, actingPast,
  actingRises,
} from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { pairCase } from "./pairCase";
import { AHEAD, UP, X, workCase } from "./workCase";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Feelings of the whole body: triumph, joy, rage, welcome, shyness and shame. */
export function emoteFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...triumphs(), overhead(), ...joys(), ...rages(), ...welcomes(), childWelcome(), coy(), tongueTied(), blushing(), peeking(),
  ];
}

/** The fists stand in a V over the shoulders and shake as often as asked, and stay up through the leap. */
function triumphs(): readonly IMotionFeatureCase[] {
  const { standing, spinning } = Emote.VICTORIES;
  const raised = SIDES.flatMap((side): IMotionFeaturePromise[] => [
    actingPast(sided("palm", side), "above", "crown", actingAt("stroke", "strokeEnd", "celebrated")),
    actingPast(sided("wrist", side), side, sided("shoulder", side), actingAt("stroke", "celebrated"), { minimum: 0.8, per: HANDS }),
    ...digitPromises(side, "fist", actingDuring("stroke", "celebrated")),
  ]);
  return [
    workCase({ name: "emote-victory-standing", play: Emote.victoryCelebrate(standing), promises: [
      actingOrder("stroke", "strokeEnd", "celebrated"), ...raised, ...shaken(standing.shakes.count),
      { type: "last", from: actingEvent("strokeEnd"), to: actingEvent("celebrated"), minimum: standing.hold - 1e-6 },
      ...facePromises(standing.body.face, actingAt("stroke", "celebrated")),
      ...SIDES.map((side) => actingMoves(sided("sole", side), "start", "end", { maximum: SITE })),
    ] }),
    workCase({ name: "emote-victory-spinning", play: Emote.victoryCelebrate(spinning), promises: [
      actingOrder("stroke", "strokeEnd", "crouched", "airborne", "landed", "landedLeave", "celebrated"),
      ...raised, ...shaken(spinning.shakes.count), ...leapt(spinning.spin.apex),
      ...SIDES.map((side) => actingPast(sided("palm", side), "above", "crown", actingDuring("airborne", "landed"))),
      {
        type: "circles", point: See.joint("a", "leftUpperArm"), about: See.joint("a", "neck"), along: UP,
        count: spinning.spin.twists, during: actingDuring("airborne", "landed"),
      },
      // A turn to the left takes the left shoulder back first.
      See.past(See.joint("a", "rightUpperArm"), See.joint("a", "leftUpperArm"), AHEAD, {
        type: "at", instants: [flown(0.25)],
      }, { minimum: 1.15, per: HAND_BREADTHS }),
      { type: "end", base: "standing" },
    ] }),
  ];
}

/** A place of the author's own: both fists straight up, shaken less far. */
function overhead(): IMotionFeatureCase {
  return workCase({ name: "emote-victory-overhead", play: Emote.victoryCelebrate({
    ...Emote.VICTORIES.standing,
    at: { from: { reach: { out: 0, up: 88, stretch: 0.97 } } },
    to: { from: { reach: { out: 0, up: 80, stretch: 0.9 } } },
  }), promises: SIDES.flatMap((side): IMotionFeaturePromise[] => [
    actingPast(sided("palm", side), "above", "crown", actingDuring("stroke", "celebrated"), { minimum: 1.15, per: HAND_BREADTHS }),
    // The arm is upright: across the floor the wrist stays within a hand's breadth of the shoulder.
    {
      type: "apart", a: See.joint("a", `${side}Hand`), b: See.joint("a", `${side}UpperArm`), on: "floor",
      during: actingAt("stroke"), maximum: 1.1, per: HAND_BREADTHS,
    },
  ]) });
}

/** The hands swing from behind the hips to over the head, the body rises as high as asked and the knees take the landing. */
function joys(): readonly IMotionFeatureCase[] {
  return (["glad", "ecstatic"] as const).map((manner) => {
    const joy = Emote.JUMPS_FOR_JOY[manner];
    return workCase({ name: `emote-jump-for-joy-${manner}`, play: Emote.jumpForJoy(joy), promises: [
      actingOrder("crouched", "airborne", "landed"), ...leapt(joy.leap.apex),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        actingPast(sided("palm", side), "behind", sided("hip", side), actingAt("crouched")),
        actingPast(sided("palm", side), "above", "crown", actingAt("airborne")),
        actingPast(sided("wrist", side), side, sided("shoulder", side), actingAt("airborne"), { minimum: 1.15, per: HAND_BREADTHS }),
        // The hands are open.
        ...digitPromises(side, "count5", actingAt("airborne")),
        // The leap states its height and not how deep the knees go, so a bend that shows is asked of them.
        See.bends("a", `${side}LowerLeg`, 20, actingAt("crouched"), actingEvent("start")),
        // The knees give after the touch.
        See.bends("a", `${side}LowerLeg`, 10, {
          type: "at", instants: [{ type: "share", from: actingEvent("landed"), to: actingEvent("end"), share: 0.3 }],
        }, actingEvent("landed")),
      ]),
      ...facePromises(joy.body.face, actingDuring("airborne", "landed")),
      { type: "end", base: "standing" },
    ] });
  });
}

/** One foot comes down where it stood on each stamp, the head thrown ahead with it, over fists that stay shut. */
function rages(): readonly IMotionFeatureCase[] {
  return ([["stamping", "right"], ["seething", "left"]] as const).map(([manner, stompFoot]) => {
    const rage = Emote.ANGRY_TANTRUMS[manner];
    const { stomps, shakes, thrust } = rage;
    const other = AutoMovieMotionHumanSide.other(stompFoot);
    const stamps: readonly string[] = Array.from({ length: stomps.count }, (_, i) => `stomp${i + 1}`);
    const leaves: readonly string[] = ["loaded", ...stamps.map((name) => `${name}Leave`)];
    const brow = See.point(["a", "forehead"]);
    return workCase({ name: `emote-tantrum-${manner}`, play: Emote.angryTantrum({ ...rage, stompFoot }), promises: [
      actingOrder("stroke", "strokeEnd", "loaded", ...stamps, "vented"),
      ...SIDES.flatMap((side) => digitPromises(side, "fist", actingDuring("stroke", "vented"))), ...shaken(shakes.count),
      ...(manner === "stamping" ? SIDES.map((side) => actingPast(sided("palm", side), "above", "sternum", actingAt("stroke")))
        : SIDES.map((side) => actingPast(sided("hip", side), "above", sided("palm", side), actingAt("stroke")))),
      // The hips go over the foot that stays before the other leaves.
      {
        type: "travel", point: See.joint("a", "hips"), from: actingEvent("start"), to: actingEvent("loaded"),
        along: { x: other === "left" ? 1 : -1, y: 0, z: 0 }, minimum: 0.45, per: HAND_BREADTHS,
      },
      {
        type: "contact", part: `${other}Foot`, kind: "plant", open: true, during: actingDuring("start", "end"),
      },
      {
        type: "lands", points: [See.point(["a", sided("sole", stompFoot)])], instants: stamps.map((name) => actingEvent(name)),
        during: actingDuring("loaded", "vented"),
      },
      ...stamps.flatMap((name, i): IMotionFeaturePromise[] => [
        See.lifts(["a", sided("sole", stompFoot)], actingEvent(leaves[i]!), See.between(leaves[i]!, name, 0.5), 0.8 * stomps.lift),
        actingMoves(sided("sole", stompFoot), "start", name, { maximum: SITE }),
        // Farther ahead than before the stamp by the authored share, with the face level.
        {
          type: "travel", point: brow, along: AHEAD, from: actingEvent(leaves[i]!), to: actingEvent(name),
          minimum: thrust - 0.05, maximum: thrust + 0.05, per: { measures: ["headRadius"] },
        },
        { type: "aim", bone: "head", at: See.world(0, 1.6, 1000), during: actingAt(name), maximum: ATTITUDE },
      ]),
      { type: "extreme", point: brow, along: AHEAD, which: "highest", instants: stamps.map((name) => actingEvent(name)) },
      ...facePromises(rage.body.face, actingDuring("stroke", "vented")),
      { type: "end", base: "standing" },
    ] });
  });
}

/** The arms open as the foot lands, and the eyes stay on the guest. */
function welcomes(): readonly IMotionFeatureCase[] {
  return (["guest", "longLost"] as const).map((manner) => {
    const welcome = Emote.WELCOMES[manner];
    /** Without a way back the arms stay open to the end. */
    const until: string = manner === "guest" ? "strokeLeave" : "end";
    const kept = pairCase.during("stroke", until);
    return pairCase(`emote-welcome-${manner}`, { shares: { stature: 1.2 } }, Emote.welcomeOpenArms({
      ...welcome, body: { ...welcome.body, gaze: { target: { type: "site", entity: "b", site: "noseBridge" }, recruit: "head" } },
    }), [
      actingOrder("loaded", "stroke", ...(manner === "guest" ? [until] : [])),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        actingPast(sided("wrist", side), side, sided("shoulder", side), kept, {
          minimum: manner === "guest" ? 1.15 : 2.8, per: HAND_BREADTHS,
        }),
        actingPast(sided("palm", side), "ahead", "sternum", kept, { minimum: 0.6, per: HAND_BREADTHS }),
        // The palms are offered up, or face the guest.
        { type: "faces", point: See.point(["a", sided("palm", side)]), toward: manner === "guest" ? UP : AHEAD, during: kept, maximum: 45 },
      ]),
      {
        type: "travel", point: See.point(["a", "soleLeft"]), along: AHEAD, from: actingEvent("start"), to: actingEvent("stroke"),
        // The tolerance of a site, counted in half the breadth of the shoulders.
        minimum: welcome.feet.step.ahead - 0.025, maximum: welcome.feet.step.ahead + 0.025, per: { measures: ["shoulderHalfWidth"] },
      },
      actingMoves("soleRight", "start", "stroke", { maximum: SITE }),
      ...See.watches("a", ["b", "noseBridge"], kept),
      ...facePromises(welcome.body.face, kept),
      ...(manner === "guest" ? [actingMoves("soleLeft", "start", "end", { maximum: SITE })] : []),
    ]);
  });
}

/** A place of the author's own: hands low enough for a child to run into. */
function childWelcome(): IMotionFeatureCase {
  return workCase({ name: "emote-welcome-low", play: Emote.welcomeOpenArms({
    ...Emote.WELCOMES.guest, at: { up: -1.2, ahead: 1.2 },
    body: { ...Emote.WELCOMES.guest.body, gaze: {
      target: { type: "world", transform: { position: { x: 0, y: 0.9, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, recruit: "head",
    } },
  }), promises: [
    ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
      actingPast("abdomen", "above", sided("palm", side), actingDuring("stroke", "strokeLeave")),
      actingPast(sided("wrist", side), side, sided("shoulder", side), actingAt("stroke"), { minimum: 1.15, per: HAND_BREADTHS }),
    ]),
    ...See.watches("a", See.world(0, 0.9, 2), actingDuring("stroke", "strokeLeave")),
  ] });
}

/** Hands joined behind the back, one foot turned in on its ball, and eyes that look up from a ducked head. */
function coy(): IMotionFeatureCase {
  const { toe, body, swings } = Emote.BASHFULS.coy;
  const swayed = (share: number, degrees: number): IMotionFeaturePromise => ({
    type: "bend", bone: "spine", axis: "twist", since: actingEvent("stroke"),
    during: { type: "at", instants: [See.between("stroke", "strokeLeave", share)] },
    minimum: degrees - ANGLE, maximum: degrees + ANGLE,
  });
  const [{ angles: { spine: [, , sway] }, repeat: { count } }] = swings;
  const face = { x: 0, y: 1.6, z: 2 } as const;
  return workCase({ name: "emote-bashful-coy", play: Emote.bashfulShy({
    ...Emote.BASHFULS.coy, toe: { ...toe, side: "left" },
    body: { ...body, gaze: {
      target: { type: "world", transform: { position: face, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, recruit: "eyes",
    } },
  }), promises: [
    actingOrder("passed", "stroke", "strokeLeave", "parted"),
    actingMeets("handBackLeft", "lowerBack", STANDS), actingMeets("handBackRight", "palmLeft", STANDS),
    ...turnedIn("left", "ball", toe.inwardDegrees),
    // The heel is off the floor and the ball stays on it.
    actingRises("heelLeft", "start", "stroke", { minimum: 0.25, per: HAND_BREADTHS }),
    ...hunched(body.angles.head[0]),
    ...See.watches("a", See.world(face.x, face.y, face.z), STANDS),
    swayed(1 / (4 * count), sway), swayed(3 / (4 * count), -sway),
    actingMoves("soleRight", "start", "end", { maximum: SITE }),
  ] });
}

/** The fingertips pluck at the hem before the hips, over a foot turned in on its heel. */
function tongueTied(): IMotionFeatureCase {
  const { toe, body, swings } = Emote.BASHFULS.tongueTied;
  const [{ angles: { leftHand: [pluck] }, repeat: { count } }] = swings;
  const plucked = (side: AutoMovieHumanSide, share: number, degrees: number): IMotionFeaturePromise => ({
    type: "bend", bone: `${side}Hand`, axis: "flexion", since: actingEvent("stroke"),
    during: { type: "at", instants: [See.between("stroke", "strokeLeave", share)] },
    ...(degrees > 0 ? { minimum: degrees - ANGLE } : { maximum: degrees + ANGLE }),
  });
  return workCase({ name: "emote-bashful-tongue-tied", play: Emote.bashfulShy({
    ...Emote.BASHFULS.tongueTied, toe: { ...toe, side: "right" },
  }), promises: [
    actingOrder("stroke", "strokeLeave"),
    ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
      actingPast(sided("indexPad", side), "ahead", "abdomen", STANDS),
      actingPast("abdomen", "above", sided("indexPad", side), STANDS, { minimum: 0.6, per: HAND_BREADTHS }),
      actingPast(sided("indexPad", side), "above", "groin", STANDS, { minimum: -1.1, per: HAND_BREADTHS }),
      // Two fingertips hold the cloth.
      actingApart(sided("indexPad", side), sided("thumbPad", side), actingAt("stroke"), { maximum: 0.2, per: HAND_BREADTHS }),
      // One hand turns up as the other turns down.
      plucked(side, 1 / (4 * count), side === "left" ? pluck : -pluck),
      plucked(side, 3 / (4 * count), side === "left" ? -pluck : pluck),
    ]),
    ...turnedIn("right", "heel", toe.inwardDegrees), ...hunched(body.angles.head[0]),
    ...facePromises(body.face, STANDS),
  ] });
}

/** The palms hold the cheeks beside free eyes while the trunk sways to and fro. */
function blushing(): IMotionFeatureCase {
  const cover = Emote.EMBARRASSED_COVERS.blushing;
  return workCase({ name: "emote-embarrassed-blushing", play: Emote.embarrassedCover(cover), promises: [
    actingOrder("stroke", "strokeLeave"), ...covered("stroke", "strokeLeave"), ...swayedBy(cover.sway),
    // No finger is before an eye.
    ...SIDES.map((side) => See.past(["a", sided("indexPad", side)], See.joint("a", `${side}Eye`), sideways(side), STANDS, { minimum: 0.06, per: HAND_BREADTHS })),
    ...hunched(cover.body.angles.head[0]),
  ] });
}

/** The fingers lie before both eyes and then part, each eye between the middle and the ring finger. */
function peeking(): IMotionFeatureCase {
  const cover = Emote.EMBARRASSED_COVERS.peeking;
  const peeps: IMotionFeatureCase.Span = actingDuring("peeked", "peekedLeave");
  return workCase({ name: "emote-embarrassed-peeking", play: Emote.embarrassedCover(cover), promises: [
    actingOrder("stroke", "strokeLeave", "peeked", "peekedLeave"), ...covered("stroke", "peekedLeave"), ...swayedBy(cover.sway),
    ...SIDES.flatMap((side): IMotionFeaturePromise[] => {
      const eye = See.joint("a", `${side}Eye`);
      const finger = (name: "indexPad" | "middlePad" | "ringPad") => ["a", sided(name, side)] as const;
      return [
        // The hand is before the eye, from the index finger to the ring finger.
        See.past(finger("middlePad"), eye, AHEAD, STANDS), See.past(finger("indexPad"), eye, sideways(side), STANDS),
        See.past(eye, finger("ringPad"), sideways(side), STANDS),
        // The gap opens at the eye.
        {
          type: "apart", a: See.point(finger("middlePad")), b: See.point(finger("ringPad")), during: peeps, minimum: 0.35, per: HAND_BREADTHS,
        },
        See.past(finger("middlePad"), eye, sideways(side), peeps, { minimum: 0.06, per: HAND_BREADTHS }),
        See.past(eye, finger("ringPad"), sideways(side), peeps, { minimum: 0.06, per: HAND_BREADTHS }),
      ];
    }),
    ...hunched(cover.body.angles.head[0]),
  ] });
}

/** Both palms lie on their cheeks with the fingers up. */
function covered(from: string, to: string): readonly IMotionFeaturePromise[] {
  return SIDES.flatMap((side) => [
    actingMeets(sided("palm", side), sided("cheek", side), actingDuring(from, to)),
    actingPast(sided("middleTip", side), "above", sided("palm", side), actingDuring(from, to), { minimum: 0.6, per: HAND_BREADTHS }),
  ]);
}

/** The trunk leans to one side and to the other in every count. */
function swayedBy({ degrees, count }: { readonly degrees: number; readonly count: number }): readonly IMotionFeaturePromise[] {
  return ([[1, degrees], [3, -degrees]] as const).map(([quarter, lean]): IMotionFeaturePromise => ({
    type: "bend", bone: "spine", axis: "abduction", since: actingEvent("stroke"),
    during: { type: "at", instants: [See.between("stroke", "strokeLeave", quarter / (4 * count))] },
    minimum: lean - ANGLE, maximum: lean + ANGLE,
  }));
}

/** One foot turns toward the other about the part that stays, and back at the end. */
function turnedIn(side: AutoMovieHumanSide, about: "ball" | "heel", degrees: number): readonly IMotionFeaturePromise[] {
  const ball = See.joint("a", `${side}Toes`);
  const heel = See.point(["a", sided("heel", side)]);
  const [axis, point] = about === "ball" ? [ball, heel] : [heel, ball];
  return [
    {
      type: "turned", point, to: actingEvent("stroke"), of: point, from: actingEvent("start"),
      about: { point: axis, at: actingEvent("start") }, degrees: side === "left" ? -degrees : degrees,
    },
    { type: "travel", point: axis, from: actingEvent("start"), to: actingEvent("stroke"), maximum: SITE },
    actingMoves(sided("heel", side), "start", "end", { maximum: SITE }),
  ];
}

/** The shoulders are up and the head is down. */
function hunched(headDegrees: number): readonly IMotionFeaturePromise[] {
  return [
    ...SIDES.map((side) => actingRises(sided("shoulder", side), "start", "stroke", { minimum: 0.12, per: HAND_BREADTHS })),
    actingBends("head", "flexion", "stroke", headDegrees),
  ];
}

/** Both fists go down and up again as often as asked between their first place and their last. */
function shaken(count: number): readonly IMotionFeaturePromise[] {
  return SIDES.map((side): IMotionFeaturePromise => ({
    type: "swings", point: See.point(["a", sided("palm", side)]), along: { x: 0, y: -1, z: 0 }, count,
    during: actingDuring("stroke", "strokeEnd"),
  }));
}

/** The body crouches, leaves the floor and rises as high as asked. */
function leapt(apex: number): readonly IMotionFeaturePromise[] {
  return [
    {
      type: "travel", measure: "height", point: See.joint("a", "hips"), from: actingEvent("start"), to: actingEvent("crouched"),
      maximum: -0.3, per: HAND_BREADTHS,
    },
    See.flies("a", { type: "between", from: flown(0.1), to: flown(0.9) }),
    See.lands("a", actingAt("landed")),
    {
      type: "travel", measure: "height", point: { type: "mass" }, from: actingEvent("airborne"), to: flown(0.5),
      minimum: apex - SITE, maximum: apex + SITE,
    },
  ];
}

/** A second of the flight, 0 as the feet leave. */
function flown(share: number): IMotionFeatureCase.IShare {
  return See.between("airborne", "landed", share);
}

/** Outward on the side of the hand. */
function sideways(side: AutoMovieHumanSide): typeof X | { x: -1; y: 0; z: 0 } {
  return side === "left" ? X : { x: -1, y: 0, z: 0 };
}

/** While the attitude stands. */
const STANDS: IMotionFeatureCase.Span = actingDuring("stroke", "strokeLeave");
const { FILM_REFINEMENT_ANGLE: ANGLE, FILM_SITE: SITE, FILM_SITE_ATTITUDE: ATTITUDE } = AutoMovieGeometryFilmToleranceOperations;
