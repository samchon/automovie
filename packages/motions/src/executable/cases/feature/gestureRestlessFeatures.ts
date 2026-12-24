import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanGestureRestless as Restless } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureRestless";
import { actPromises as See } from "../internal/actPromises";
import { HAND_BREADTHS, HANDS } from "../internal/bodyLengths";
import { digitPromises } from "../internal/digitPromises";
import { facePromises } from "../internal/facePromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingApart, actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder,
  actingPast, actingSeatedCase,
} from "./actingCase";

/** The fingers snap and drum, the foot taps and the body stretches in the asked rhythm. */
export function gestureRestlessFeatures(): readonly IMotionFeatureCase[] {
  return [...snapping(), drumming(), ...tapping(), ...waiting(), ...stretching(), ...cracking()];
}

/** The middle finger is on the thumb before each snap and in the palm at it. The call for attention is snapped over the shoulder. */
function snapping(): readonly IMotionFeatureCase[] {
  return (["eureka", "attention", "rhythm"] as const).map((manner, i) => {
    const side: AutoMovieHumanSide = i % 2 === 0 ? "right" : "left";
    const { count, snap, flickDegrees } = Restless.SNAPS[manner];
    const each: readonly string[] = Array.from({ length: count }, (_, n) => String(n + 1));
    return actingCase(`gesture-snap-${manner}`, Restless.snapFingers({
      ...Restless.SNAPS[manner], side, approach: 0.35,
      ...(manner === "attention" ? { at: { from: { side: "shoulder" }, out: 0.4, up: 0.6, ahead: 0.6 } } : {}),
    }), [
      actingOrder(...each.flatMap((n) => [`press${n}`, `press${n}Leave`, `snap${n}`])),
      ...(manner === "attention"
        ? [actingPast(sided("palm", side), "above", sided("shoulder", side), actingAt("press1"), { minimum: 1.15, per: HAND_BREADTHS })]
        : []),
      ...each.flatMap((n): IMotionFeaturePromise[] => [
        actingMeets(sided("middlePad", side), sided("thumbPad", side), actingDuring(`press${n}`, `press${n}Leave`)),
        actingApart(sided("middleTip", side), sided("thumbTip", side), actingAt(`snap${n}`), { minimum: 0.35, per: HAND_BREADTHS }),
        ...digitPromises(side, Restless.STRUCK, actingAt(`snap${n}`)),
        { type: "last", from: actingEvent(`press${n}Leave`), to: actingEvent(`snap${n}`), minimum: snap - CLOCK, maximum: snap + CLOCK },
      ]),
      actingBends(`${side}Hand`, "flexion", "snap1", flickDegrees, "press1Leave"),
      still(side, "press1"),
    ]);
  });
}

/** The fingers lift one after the other from the little one, and lie on the thigh between. */
function drumming(): IMotionFeatureCase {
  const { repeat, stagger, liftDegrees } = Restless.DRUM_FINGERS;
  const lifted = (digit: "Little" | "Index", start: string, end: string): IMotionFeaturePromise => ({
    type: "bend", bone: `right${digit}Proximal`, axis: "flexion", since: actingEvent("stroke"),
    during: { type: "at", instants: [
      { type: "share", from: actingEvent(start), to: actingEvent(end), share: 1 / (2 * repeat.count) },
    ] },
    minimum: -liftDegrees - ANGLE, maximum: -liftDegrees + ANGLE,
  });
  return actingSeatedCase("gesture-drum-fingers", Restless.drumFingers({
    ...Restless.DRUM_FINGERS, side: "right", approach: 0.5, retract: 0.5,
    // The middle of the thigh, the fingers toward the knee and inward, with the forearm outside the thigh.
    surface: {
      type: "proportional", of: { type: "link", link: "chest" }, axes: "heading",
      x: { from: { type: "site", site: "thighFrontRight" } }, y: { from: { type: "site", site: "thighFrontRight" } },
      z: { from: { type: "site", site: "thighFrontRight" } }, facing: { y: { x: 0, y: 1, z: 0 }, z: { x: 0.7, y: 0, z: 0.7 } },
    },
  }), [
    actingOrder("stroke", "ring", "middle", "index", "littleEnd", "ringEnd", "middleEnd", "indexEnd"),
    { type: "last", from: actingEvent("stroke"), to: actingEvent("index"), minimum: 3 * stagger - CLOCK, maximum: 3 * stagger + CLOCK },
    lifted("Little", "stroke", "littleEnd"), lifted("Index", "index", "indexEnd"),
    actingApart("littleTipRight", "thighFrontRight", actingAt("stroke"), { maximum: 0.85, per: HAND_BREADTHS }),
    actingPast("indexPadRight", "left", "littlePadRight", actingAt("stroke"), { minimum: 0.35, per: HAND_BREADTHS }),
    { type: "end", base: "seated" },
  ]);
}

/** The toes tap over a planted heel, or the seated heel bounces over planted toes. */
function tapping(): readonly IMotionFeatureCase[] {
  const { forefootTap, seatedHeelBounce } = Restless.FOOT_TAPS;
  const taps: readonly string[] = Array.from({ length: forefootTap.repeat.count }, (_, i) => String(i + 1));
  return [
    actingCase("gesture-tap-foot-standing", Restless.tapFoot({ ...forefootTap, side: "right" }), [
      actingOrder("stroke", ...taps.flatMap((n) => [`up${n}`, `tap${n}`])),
      ...["up1", "up6"].map((up) => pitched("ballRight", forefootTap.liftDegrees, up)),
      { type: "height", bones: ["rightToes"], during: actingAt("tap1", "tap6"), minimum: -SITE, maximum: SITE },
      // The heel stays where it stood, and the weight goes to the other foot.
      actingMoves("heelRight", "stroke", "tap6", { maximum: 0.2, per: HAND_BREADTHS }),
      { type: "travel", along: { x: 1, y: 0, z: 0 }, point: { type: "joint", bone: "hips" }, from: actingEvent("start"), to: actingEvent("stroke"), minimum: 0.25, per: HAND_BREADTHS },
      { type: "end", base: "standing" },
    ]),
    actingSeatedCase("gesture-tap-foot-seated", Restless.tapFoot({ ...seatedHeelBounce, side: "left" }), [
      actingOrder("stroke", "strokeEnd"),
      pitched("heelLeft", seatedHeelBounce.liftDegrees, {
        type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: 1 / (2 * seatedHeelBounce.repeat.count),
      }),
      { type: "travel", measure: "height", point: { type: "region", region: "heelLeft" }, from: actingEvent("stroke"), to: actingEvent("strokeEnd"), minimum: -SITE, maximum: SITE },
      actingMoves("heelRight", "stroke", "strokeEnd", { maximum: 0.2, per: HAND_BREADTHS }),
      { type: "end", base: "seated" },
    ]),
  ];
}

/**
 * One end of a foot is up while the foot turns by these degrees about its other end. The
 * ball lies 0.67 of the foot's length ahead of the heel, and a site's tolerance is 0.019 of it.
 */
function pitched(end: "ballLeft" | "ballRight" | "heelLeft" | "heelRight", degrees: number, up: string | IMotionFeatureCase.IShare): IMotionFeaturePromise {
  return {
    type: "travel", measure: "height", point: { type: "socket", socket: end }, from: actingEvent("stroke"),
    to: typeof up === "string" ? actingEvent(up) : up,
    minimum: 0.67 * Math.sin((degrees * Math.PI) / 180) - 0.019, per: { measures: ["footLength"] },
  };
}

function waiting(): readonly IMotionFeatureCase[] {
  const { crossed, hips } = Restless.IMPATIENT_WAITS;
  return [
    actingCase("gesture-impatient-wait-crossed", Restless.impatientWait({ ...crossed, side: "right" }), [
      actingOrder("stroke", "up1", "tap1", "up4", "tap4", "glance", "glanceLeave", "resumed", "sighed"),
      actingMeets("palmLeft", "upperArmRight", actingAt("stroke", "resumed")),
      actingMeets("palmRight", "upperArmLeft", actingAt("stroke", "resumed")),
      pitched("ballRight", crossed.liftDegrees, "up1"),
      // The watch comes up with its face to the eyes, which are above it and behind, and the head turns to it.
      looksUp({ x: 0, y: 0.9, z: -0.436 }), ...reads(),
      ...facePromises(crossed.body.face, actingAt("stroke", "sighed")),
    ]),
    // Read low before the belly, where the eyes are straight above it.
    actingCase("gesture-impatient-wait-low", Restless.impatientWait({
      ...hips, side: "right", watch: { ...crossed.watch, at: { up: -0.5, ahead: 0.7 } },
    }), [
      actingOrder("stroke", "glance", "glanceLeave", "resumed", "sighed"),
      looksUp({ x: 0, y: 1, z: 0 }), ...reads(),
      actingMeets("palmRight", "hipRight", actingDuring("stroke", "sighed")),
      actingMeets("palmLeft", "hipLeft", actingAt("stroke", "resumed")),
    ]),
    actingCase("gesture-impatient-wait-hips", Restless.impatientWait({ ...hips, side: "left" }), [
      actingOrder("stroke", "up1", "tap1", "up6", "tap6", "sighed"),
      actingMeets("palmLeft", "hipLeft", actingDuring("stroke", "sighed")),
      actingMeets("palmRight", "hipRight", actingDuring("stroke", "sighed")),
      pitched("ballLeft", hips.liftDegrees, "up1"),
      {
        type: "bend", bone: "chest", axis: "flexion", since: actingEvent("tap6"), minimum: -hips.sigh.degrees - ANGLE, maximum: -hips.sigh.degrees + ANGLE,
        during: { type: "at", instants: [{ type: "share", from: actingEvent("tap6"), to: actingEvent("sighed"), share: 0.5 }] },
      },
    ]),
  ];
}

/**
 * Both eyes are on the watch and the head has turned to it. From the joint of the head,
 * under and behind the eyes, so near a thing lies about 20 degrees lower than the eyes
 * see it, and the eyes take as much of the look themselves.
 */
function reads(): readonly IMotionFeaturePromise[] {
  return [
    ...See.watches("a", ["a", "wristLeft"], actingAt("glance")),
    { type: "aim", bone: "head", at: { type: "region", region: "wristLeft" }, during: actingAt("glance"), maximum: 40 },
  ];
}

/**
 * The back of the left wrist is turned to the eyes, which lie this way from it on the
 * average body. A sixth of a right angle is left for a face that lies elsewhere.
 */
function looksUp(toward: IAutoMovieVector3): IMotionFeaturePromise {
  return { type: "faces", point: { type: "region", region: "handBackLeft" }, toward, during: actingAt("glance"), maximum: 15 };
}

function stretching(): readonly IMotionFeatureCase[] {
  const { overheadInterlaced, waking, backArch, shoulderRoll, neckRoll, neckLoosening } = Restless.STRETCHES;
  const STANDS: IMotionFeatureCase.Span = actingDuring("stroke", "strokeLeave");
  const rolled = (share: number, axis: "flexion" | "abduction", degrees: number): IMotionFeaturePromise => ({
    type: "bend", bone: "leftShoulder", axis, since: actingEvent("stroke"), minimum: degrees - ANGLE, maximum: degrees + ANGLE,
    during: { type: "at", instants: [{ type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share }] },
  });
  return [
    ...([["overheadInterlaced", overheadInterlaced], ["waking", waking]] as const).map(([name, stretch]) =>
      actingCase(`gesture-stretch-${name}`, Restless.casualStretch(stretch), [
        actingOrder("open", "stroke", "strokeLeave"),
        actingApart("palmLeft", "palmRight", actingAt("open"), { maximum: 1.3, per: HAND_BREADTHS }),
        actingPast("palmLeft", "above", "crown", STANDS, { minimum: 0.8, per: HANDS }), actingPast("palmRight", "above", "crown", STANDS, { minimum: 0.8, per: HANDS }),
        actingPast("palmLeft", "above", "handBackLeft", STANDS, { minimum: 0.06, per: HAND_BREADTHS }),
        actingBends("chest", "flexion", "stroke", -stretch.archDegrees.chest),
        {
          type: "bend", bone: "spine", axis: "abduction", since: actingEvent("stroke"),
          during: { type: "at", instants: [{ type: "share", from: actingEvent("stroke"), to: actingEvent("strokeLeave"), share: 1 / 4 }] },
          minimum: stretch.swayDegrees - ANGLE, maximum: stretch.swayDegrees + ANGLE,
        },
        ...(name === "waking" ? facePromises(waking.body.face, actingAt("stroke")) : []),
      ])),
    actingCase("gesture-stretch-backArch", Restless.casualStretch(backArch), [
      actingMeets("palmLeft", "kidneyLeft", STANDS), actingMeets("palmRight", "kidneyRight", STANDS),
      actingBends("chest", "flexion", "stroke", -backArch.archDegrees.chest),
      actingBends("spine", "flexion", "stroke", -backArch.archDegrees.spine),actingBends("chest", "flexion", "end", 0),
    ]),
    actingCase("gesture-stretch-shoulderRoll", Restless.casualStretch(shoulderRoll), [
      actingOrder("stroke", "strokeEnd"),
      // Two loops: forward at a quarter of the first, up at the half and back at three quarters.
      rolled(1 / 8, "flexion", shoulderRoll.rollDegrees), rolled(1 / 4, "abduction", shoulderRoll.liftDegrees),
      rolled(3 / 8, "flexion", -shoulderRoll.rollDegrees), rolled(1 / 2, "abduction", 0),
    ]),
    ...([["neckRoll", neckRoll, "left"], ["neckRoll-right", { ...neckRoll, way: "right" }, "right"], ["neckLoosening", neckLoosening, "left"]] as const)
      .map(([name, stretch, way]) => {
        const { count } = stretch.repeat;
        const turned = (share: number): IMotionFeatureCase.Span => ({
          type: "at", instants: [{ type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: share / count }],
        });
        // The neck and the head share each angle.
        const bowed = (during: IMotionFeatureCase.Span, degrees: number): readonly IMotionFeaturePromise[] =>
          (["neck", "head"] as const).map((bone) => ({
            type: "bend", bone, axis: "flexion", since: actingEvent("start"), during,
            minimum: degrees / 2 - ANGLE, maximum: degrees / 2 + ANGLE,
          }));
        return actingCase(`gesture-stretch-${name}`, Restless.casualStretch(stretch), [
          actingOrder("stroke", "strokeEnd"),
          // Seen from above, the crown goes round the breastbone once for each count.
          {
            type: "circles", point: { type: "region", region: "crown" }, about: { type: "region", region: "sternum" },
            along: { x: 0, y: way === "left" ? 1 : -1, z: 0 }, count, during: actingDuring("stroke", "strokeEnd"),
          },
          // Down at the start, over the first side at a quarter and back at the half.
          ...bowed(actingAt("stroke"), stretch.bowDegrees), ...bowed(turned(1 / 2), -stretch.backDegrees),
          actingPast("crown", way, "sternum", turned(1 / 4), { minimum: 0.25, per: HAND_BREADTHS }),
          actingPast("sternum", way, "crown", turned(3 / 4), { minimum: 0.25, per: HAND_BREADTHS }),
          actingBends("head", "flexion", "end", 0), actingBends("head", "abduction", "end", 0),
        ]);
      }),
  ];
}

function cracking(): readonly IMotionFeatureCase[] {
  const { interlacedPush, singleHandPress } = Restless.CRACKS;
  const STANDS: IMotionFeatureCase.Span = actingDuring("stroke", "strokeLeave");
  return [
    actingCase("gesture-crack-knuckles-push", Restless.crackKnuckles(interlacedPush), [
      actingOrder("open", "stroke", "strokeLeave"),
      actingApart("palmLeft", "palmRight", STANDS, { maximum: 1.3, per: HAND_BREADTHS }),
      actingPast("palmLeft", "ahead", "handBackLeft", STANDS, { minimum: 0.06, per: HAND_BREADTHS }),
      actingPast("palmLeft", "ahead", "shoulderLeft", STANDS, { minimum: 1.85, per: HANDS }),
    ]),
    actingCase("gesture-crack-knuckles-push-low", Restless.crackKnuckles({
      ...interlacedPush, to: { up: -0.6, ahead: 1.4, palm: { x: 0, y: -0.5, z: 1 } },
    }), [
      actingApart("palmLeft", "palmRight", STANDS, { maximum: 1.3, per: HAND_BREADTHS }),
      actingPast("palmLeft", "ahead", "handBackLeft", STANDS, { minimum: 0.06, per: HAND_BREADTHS }),
      // The author pushes them out below the chest.
      actingPast("chestLeft", "above", "palmLeft", STANDS, { minimum: 0.6, per: HAND_BREADTHS }),
    ]),
    actingCase("gesture-crack-knuckles-press", Restless.crackKnuckles({ ...singleHandPress, fist: "left" }), [
      actingOrder("stroke", "crack1", "crack2", "crack3", "strokeEnd", "strokeLeave"),
      actingMeets("palmRight", "handBackLeft", actingDuring("stroke", "strokeEnd")),
      ...digitPromises("left", "fist", actingAt("stroke")),
      ...["crack1", "crack2", "crack3"].map((crack): IMotionFeaturePromise => ({
        type: "travel", measure: "height", point: { type: "region", region: "handBackLeft" }, from: actingEvent("stroke"), to: actingEvent(crack),
        minimum: -singleHandPress.pressMetres - SITE, maximum: -singleHandPress.pressMetres + SITE,
      })),
    ]),
  ];
}

function still(side: AutoMovieHumanSide, event: string): IMotionFeaturePromise {
  return actingMoves(sided("palm", AutoMovieMotionHumanSide.other(side)), "start", event, { maximum: 0.65, per: HAND_BREADTHS });
}

/** Seconds a clock reading may differ by. */
const CLOCK: number = Math.sqrt(Number.EPSILON);
const { FILM_REFINEMENT_ANGLE: ANGLE, FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;
