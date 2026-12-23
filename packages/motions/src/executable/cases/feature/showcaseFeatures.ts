import { AutoMovieArchetypePhone, AutoMovieArchetypeSelfieStick, AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanWardrobe as Wardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanHandling as Handling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanShowcase as Showcase } from "../../../templates/performance/play/AutoMovieMotionHumanShowcase";
import { socialActCase } from "../internal/socialActCase";
import { actingApart, actingAt, actingCase, actingDuring, actingEvent, actingMoves, actingOrder, actingPast, actingShows, actingSpares } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { gripsOn, region, siteAt, workCase } from "./workCase";

const LOCATION = here();

/** A lens at eye height three metres ahead of the performer. */
const AT = { x: 0, y: 1.6, z: 3 } as const;
const LENS = { type: "world", transform: { position: AT, rotation: { x: 0, y: 0, z: 0, w: 1 } } } as const;

/** The head faces the lens. */
const facing = (during: IMotionFeatureCase.Span): IMotionFeaturePromise =>
  ({ type: "aim", bone: "head", at: { type: "world", point: AT }, during, maximum: 15 });

/** Poses for a camera. None has been played yet. */
export function showcaseFeatures(): readonly IMotionFeatureCase[] {
  const kept = actingDuring("stroke", "strokeLeave");
  const still = (["soleLeft", "soleRight"] as const).map((sole) => actingMoves(sole, "start", "end", { maximum: 0.01 }));
  return [
    actingCase("showcase-model-editorial", Showcase.modelShowcasePose({ ...Showcase.MODEL_SHOWCASE_POSE.editorial, lens: LENS }), [
      facing(kept),
      // Turned to the left, the right shoulder is the nearer one.
      actingPast("shoulderRight", "ahead", "shoulderLeft", kept, 0.1),
      { type: "meet", a: { type: "region", region: "palmLeft" }, b: { type: "region", region: "hipLeft" }, during: kept },
      // The left foot is a good half of a shoulder's width behind the right one and bears, and comes home again.
      actingPast("soleRight", "ahead", "soleLeft", kept, 0.12),
      { type: "apart", a: { type: "joint", bone: "hips" }, b: region("soleLeft"), on: "floor", during: kept, maximum: 0.1 },
      { type: "apart", a: { type: "joint", bone: "hips" }, b: region("soleRight"), on: "floor", during: kept, minimum: 0.15 },
      ...still,
    ]),
    actingCase("showcase-model-lapel", Showcase.modelShowcasePose({ ...Showcase.MODEL_SHOWCASE_POSE.lapel, lens: LENS }), [
      facing(kept),
      actingPast("shoulderLeft", "ahead", "shoulderRight", kept, 0.05),
      actingPast("palmLeft", "above", "abdomen", kept),
      ...still,
    ]),
    inJacket(kept),
    actingCase("showcase-turnaround", Showcase.turnaroundShowcase({ ...Showcase.TURNAROUND_SHOWCASE.allSides, lens: LENS }), [
      actingOrder("turn1", "pause1", "pause2", "pause3", "pause4"),
      // The chest is to the left, away and to the right of the lens in turn.
      actingPast("sternum", "left", "upperBack", actingAt("pause1"), 0.1),
      actingPast("sternum", "behind", "upperBack", actingAt("pause2"), 0.1),
      actingPast("sternum", "right", "upperBack", actingAt("pause3"), 0.1),
      facing(actingDuring("pause4", "close")),
      // The arms open before the turn, stay out to its end and hang again.
      ...(["left", "right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => {
        const arm = { type: "bend", bone: `${side}UpperArm`, axis: "abduction", since: actingEvent("start") } as const;
        return [{ ...arm, during: actingDuring("turn1", "close"), minimum: 12 }, { ...arm, during: actingAt("end"), maximum: 5 }];
      }),
      actingApart("palmLeft", "hipLeft", actingDuring("turn1", "close"), { minimum: 0.12 }),
      actingShows("mouthSmileLeft", "pause4", 0.4),
      ...still,
      { type: "end", base: "standing" },
    ]),
    actingCase("showcase-turn-away", Showcase.turnaroundShowcase({
      ...Showcase.TURNAROUND_SHOWCASE.allSides, lens: LENS, toward: "right",
      stops: [{ degrees: 70, step: 0.5 }, { degrees: 130, step: 0.5, pause: { seconds: 1 } }],
    }), [
      actingOrder("turn1", "turn2", "pause2", "close"),
      // It ends with the back half to the lens and the face at rest.
      actingPast("sternum", "right", "upperBack", actingAt("pause2", "end"), 0.08),
      actingPast("sternum", "behind", "upperBack", actingAt("pause2", "end"), 0.05),
      actingSpares("mouthSmileLeft", "pause2"),
      { type: "end", base: "standing" },
    ]),
    actingCase("showcase-selfie-stand", Showcase.portraitSelfiePose({
      ...Showcase.PORTRAIT_SELFIE_POSE.playful, camera: { type: "stand", lens: LENS }, hand: { side: "right", accent: "victory" },
    }), [
      facing(kept),
      actingPast("palmRight", "right", "cheekRight", kept, 0.04),
      actingShows("eyeBlinkRight", "stroke", 0.9),
      ...still,
    ]),
    workCase({
      name: "showcase-selfie-phone",
      props: [socialActCase.inHand(
        "phone", AutoMovieArchetypePhone.create({ location: LOCATION, id: "phone", model: "iphone16" }), "right", "selfiePinch",
      )],
      play: Showcase.portraitSelfiePose({
        ...Showcase.PORTRAIT_SELFIE_POSE.bright, camera: { type: "phone", phone: "phone", side: "right", place: Showcase.phoneAt("right", Showcase.ARM_LINE.high) },
        hand: { side: "left", accent: "wave" }, waves: { count: 3, degrees: 18 },
      }),
      promises: [
        gripsOn("right", "phone", "selfiePinch", "stroke", "strokeLeave"),
        { type: "aim", bone: "head", at: siteAt("phone", "screen"), during: kept, maximum: 15 },
        { type: "apart", a: siteAt("phone", "screen"), b: { type: "region", region: "nose" }, during: kept, minimum: 0.3 },
        // The front looks at the face, which is to the left of the raised hand: the back lies behind it by the thickness of the case.
        { type: "past", point: siteAt("phone", "earpiece"), of: siteAt("phone", "lens"), along: { x: 0.61, y: -0.17, z: -0.774 }, during: kept, minimum: 0.003 },
        ...waved(3),
      ],
    }),
    onStick(kept),
  ];
}

/** The open hand goes over and back at the wrist as often as it is told to. */
function waved(count: number): readonly IMotionFeaturePromise[] {
  const at = (share: number): IMotionFeatureCase.IShare => ({ type: "share", from: actingEvent("stroke"), to: actingEvent("strokeLeave"), share });
  return Array.from({ length: count }, (_, i): IMotionFeaturePromise => ({
    type: "travel", point: region("middleTipLeft"), from: at((i + 0.25) / count), to: at((i + 0.75) / count), minimum: 0.05,
  }));
}

/** A drawn stick in the left hand with a phone in its clamp, which is turned back to the performer. */
function onStick(kept: IMotionFeatureCase.Span): IMotionFeatureCase {
  const { create, REFERENCE } = AutoMovieArchetypeSelfieStick;
  const props: readonly IAutoMovieMotionPerformance.IProp[] = [
    {
      ...socialActCase.inHand("stick", create({ location: LOCATION, id: "stick", ...REFERENCE }), "left", "grip"),
      travels: { extension: 0.5, clampPitch: 90 },
    },
    {
      ...socialActCase.loose("phone", AutoMovieArchetypePhone.create({ location: LOCATION, id: "phone", model: "iphone16" }), socialActCase.at(0, 0, 0)),
      // Upright on the lower jaw, its screen on the side of the button.
      mounted: { prop: "stick", point: "phoneMount", offset: socialActCase.at(0, 0, 0, -90) },
    },
  ];
  return workCase({
    name: "showcase-selfie-stick", props,
    play: Showcase.portraitSelfiePose({
      ...Showcase.PORTRAIT_SELFIE_POSE.playful, hand: { side: "right", accent: "victory" },
      camera: { type: "stick", stick: "stick", phone: "phone", side: "left", place: Showcase.stickAt("left", Showcase.ARM_LINE.stick) },
    }),
    promises: [
      gripsOn("left", "stick", "grip", "stroke", "strokeLeave"),
      { type: "aim", bone: "head", at: siteAt("phone", "screen"), during: kept, maximum: 15 },
      // Farther off than an arm alone can hold it, ahead and above the hand.
      { type: "apart", a: siteAt("phone", "screen"), b: region("nose"), during: kept, minimum: 0.8 },
      { type: "past", point: siteAt("phone", "screen"), of: siteAt("stick", "grip"), along: { x: 0, y: 0, z: 1 }, during: kept, minimum: 0.4 },
      { type: "past", point: siteAt("phone", "screen"), of: siteAt("stick", "grip"), along: { x: 0, y: 1, z: 0 }, during: kept, minimum: 0.15 },
      // The front looks back along the stick.
      { type: "past", point: siteAt("phone", "lens"), of: siteAt("phone", "earpiece"), along: { x: 0.09, y: 0.41, z: 0.908 }, during: kept, minimum: 0.003 },
      actingPast("palmRight", "right", "cheekRight", kept, 0.04),
      actingShows("eyeBlinkRight", "stroke", 0.9),
    ],
  });
}

/** A jacket put on before the pose, one hand at its collar. */
function inJacket(kept: IMotionFeatureCase.Span): IMotionFeatureCase {
  const sleeve = { kind: "sleeveIn", prop: "jacket", approach: 0.4, passage: 0.6, recover: 0.4 } as const;
  return workCase({
    name: "showcase-model-jacket",
    props: [socialActCase.loose("jacket", AutoMovieArchetypeStageJacket.create({
      location: LOCATION, id: "jacket", mass: 0.46, width: 0.39, depth: 0.3, sleeveWidth: 0.19, sleeveLength: 0.04, length: 0.48, zipTravel: 0.15,
    }), socialActCase.at(0, 1.06, 0.24))],
    before: [
      Handling.pickUp({ prop: "jacket", handle: "hold", hand: "left", lift: 0.02, reach: 0.45, gripClosed: 0.12, liftOff: 0.15, lifted: 0.3 }),
      Wardrobe.jacketOn({
        prop: "jacket", hand: "left", setback: 0.04, retreat: 0.08, approach: 0.5, recover: 0.45,
        seat: { type: "offset", of: { type: "link", link: "chest" }, transform: socialActCase.at(0, 0.16, 0) },
      }),
      Wardrobe.thread({ ...sleeve, side: "right" }), Wardrobe.thread({ ...sleeve, side: "left" }),
    ],
    play: Showcase.modelShowcasePose({ ...Showcase.MODEL_SHOWCASE_POSE.lapel, lens: LENS }),
    promises: [
      facing(kept),
      actingPast("shoulderLeft", "ahead", "shoulderRight", kept, 0.05),
      // The jacket turns with the chest, and the hand is at its collar.
      { type: "past", point: siteAt("jacket", "shoulderSeamLeft"), of: siteAt("jacket", "shoulderSeamRight"), along: { x: 0, y: 0, z: 1 }, during: kept, minimum: 0.05 },
      { type: "apart", a: siteAt("jacket", "wear"), b: region("upperBack"), during: { type: "between", from: actingEvent("start"), to: actingEvent("end") }, maximum: 0.12 },
      { type: "apart", a: region("middleTipLeft"), b: siteAt("jacket", "lapelLeft"), during: kept, maximum: 0.2 },
    ],
  });
}
