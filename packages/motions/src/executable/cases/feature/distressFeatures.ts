import { AutoMovieArchetypeTissue } from "@automovie/archetypes";
import type { AutoMovieHumanoidRegion, IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanExpression as Expression } from "../../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { socialActCase } from "../internal/socialActCase";
import {
  ACTING_LINE, actingAt, actingCase, actingDuring, actingEvent, actingMeets, actingPast, actingRests, actingRises, actingShows, actingSpares,
} from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, UP } from "./workCase";

/** The phrase without its face, so a line may take the mouth. */
function unfaced<T extends Expression.IVoiceFace>(phrase: T): Omit<T, "face"> {
  const { face, ...rest } = phrase;
  return rest;
}

/** A place on the body goes out and back this many times. */
function shaken(
  region: AutoMovieHumanoidRegion, along: IAutoMovieVector3, count: number, from: string, to: string,
): IMotionFeaturePromise {
  return { type: "swings", point: { type: "region", region }, along, count, least: 0.002, during: actingDuring(from, to) };
}

/** The hands of a distress state are on its place as long as it lasts, each on its own side of it. */
function clutching(state: keyof typeof Expression.DISTRESS): IMotionFeatureCase {
  const hold = actingDuring("grip", "release");
  const either = (joint: "rightLowerLeg" | "rightFoot"): readonly IMotionFeaturePromise[] => [
    ...(["Left", "Right"] as const).map((side): IMotionFeaturePromise => ({
      type: "apart", a: { type: "region", region: `palm${side}` }, b: { type: "joint", bone: joint }, during: hold, maximum: 0.13,
    })),
    actingPast("palmLeft", "left", "palmRight", hold, 0.05),
  ];
  const { DISTRESS } = Expression;
  const places: Readonly<Record<typeof state, readonly IMotionFeaturePromise[]>> = {
    stomachClutch: [actingMeets("palmLeft", "spleen", hold), actingMeets("palmRight", "liver", hold)],
    choking: [actingMeets("palmLeft", "neckLeft", hold), actingMeets("palmRight", "neckRight", hold)],
    kneeInjury: either("rightLowerLeg"),
    ankleInjury: either("rightFoot"),
    coughingFit: [
      actingMeets("palmRight", "mouth", hold),
      // The head jolts down and comes back up on every bout.
      { type: "swings", point: { type: "region", region: "crown" }, along: { x: 0, y: -1, z: 0 }, count: DISTRESS.coughingFit.bouts, during: hold },
    ],
    nauseaRetch: [
      actingMeets("palmLeft", "kneeLeft", hold), actingMeets("palmRight", "kneeRight", hold),
      { type: "swings", point: { type: "region", region: "crown" }, along: { x: 0, y: -1, z: 0 }, count: DISTRESS.nauseaRetch.bouts, during: hold },
    ],
  };
  return actingCase(
    `distress-${state.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
    Expression.painAndDistressStates(DISTRESS[state]),
    [actingShows(state === "choking" ? "eyeWideLeft" : "eyeSquintLeft", "grip", 0.5), ...places[state]],
  );
}

/** Any place can hurt: the hand goes where its author says, stays as long as it hurts, and the other one stays away. */
function hurting(): readonly IMotionFeatureCase[] {
  const { FACES } = Expression;
  const hold = actingDuring("grip", "release");
  const phrase = { approach: 0.6, recover: 0.8 } as const;
  const idle = { type: "travel", point: { type: "region", region: "palmLeft" }, from: actingEvent("start"), to: actingEvent("end"), maximum: 0.02 } as const;
  return [
    actingCase("distress-hurt-shoulder", Expression.painAndDistressStates({
      ...phrase, state: "hurt", hands: [{ side: "right", target: { type: "site", site: "shoulderLeft" } }], hold: 2, face: FACES.pain,
      guard: { chest: [10, 0, 0], neck: [0, 8, 0] },
    }), [actingShows("eyeSquintLeft", "grip", 0.5), actingMeets("palmRight", "shoulderLeft", hold)]),
    // The back of the hand on the forehead, and three throbs of the head under it.
    actingCase("distress-hurt-throbbing-head", Expression.painAndDistressStates({
      ...phrase, state: "hurt", hands: [{ side: "right", target: { type: "site", site: "forehead" }, surface: "handBack" }],
      bouts: 3, heaveSeconds: 0.4, easeSeconds: 0.5, face: FACES.pain, guard: { head: [8, 0, 0] }, heave: { head: [6, 0, 0] },
    }), [
      actingMeets("handBackRight", "forehead", hold), idle,
      { type: "swings", point: { type: "region", region: "crown" }, along: AHEAD, count: 3, least: 0.005, during: hold },
    ]),
    actingCase("distress-pain-clutch-jaw", Expression.painClutch({
      ...phrase, hand: "right", site: { target: { type: "site", site: "cheekRight" } }, hold: 1.5, guard: { neck: [6, -8, 0] },
    }), [actingMeets("palmRight", "cheekRight", hold), idle]),
  ];
}

/** The mouth opens on the line while the sound lasts. */
function voiced(from: string, to: string): IMotionFeaturePromise {
  return {
    type: "show",
    channel: "jawOpen",
    minimum: 0.05,
    during: { type: "between", from: actingEvent(from), to: actingEvent(to) },
  };
}

/**
 * Laughing, crying, voicing and the reflexes of breath each carry their face at
 * its top; a distress state holds its face while the hands guard the place.
 */
export function distressFeatures(): readonly IMotionFeatureCase[] {
  const { LAUGHS, CRIES, VOCALS, SIGHS, GASPS, COUGHS } = Expression;
  return [
    ...(["chuckle", "giggle", "warmLaugh", "bellyLaugh", "nervousLaugh", "scoff"] as const).map((style) =>
      actingCase(`distress-laugh-${style.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, Expression.laugh(LAUGHS[style]), [
        actingShows("mouthSmileLeft", "note1", 0.3),
        actingRests("mouthSmileLeft", "end"),
        // The shoulders jump once on each note.
        shaken("shoulderLeft", UP, LAUGHS[style].pulses.length, "voice", "recover"),
      ])),
    actingCase("distress-laugh-covered", Expression.laugh({
      ...LAUGHS.giggle, hand: { side: "right", region: "mouth" },
    }), [
      actingShows("mouthSmileLeft", "note1", 0.3),
      actingMeets("palmRight", "mouth", actingDuring("voice", "recover")),
    ]),
    actingCase("distress-cry-sniffle", Expression.cry(CRIES.sniffle), [actingShows("noseSneerLeft", "sob1", 0.2)]),
    actingCase("distress-cry-quiet", Expression.cry(CRIES.quietWeep), [actingShows("browInnerUp", "sob1", 0.7)]),
    actingCase("distress-cry-sob", Expression.cry(CRIES.sob), [actingShows("eyeSquintLeft", "sob1", 0.7)]),
    actingCase("distress-cry-breakdown", Expression.cry(CRIES.breakdown), [
      actingShows("mouthFrownLeft", "sob1", 0.6),
      actingMeets("palmLeft", "cheekLeft", actingDuring("cover", "release")),
      actingMeets("palmRight", "cheekRight", actingDuring("cover", "release")),
      shaken("shoulderLeft", UP, CRIES.breakdown.pulses.length, "cover", "release"),
    ]),
    actingCase("distress-cry-cheek", Expression.cry({ ...CRIES.quietWeep, hands: { action: "coverCheek", side: "left" } }), [
      actingMeets("palmLeft", "cheekLeft", actingDuring("cover", "release")),
    ]),
    ...(["shout", "scream", "callOut", "sing"] as const).map((kind) =>
      actingCase(`distress-vocalize-${kind.replace("O", "-o")}`, Expression.vocalize(VOCALS[kind]), [
        actingShows("jawOpen", "voice", 0.5),
        actingRests("jawOpen", "end"),
      ])),
    actingCase("distress-vocalize-cupped", Expression.vocalize({ ...VOCALS.callOut, cupped: "both" }), [
      actingMeets("palmLeft", "cheekLeft", actingDuring("voice", "recover")),
      actingMeets("palmRight", "cheekRight", actingDuring("voice", "recover")),
    ]),
    // Their mouth faces would need a mix policy no case states, so the voiced
    // line stands alone on the mouth.
    actingCase("distress-laugh-speaking", Expression.laugh({ ...unfaced(LAUGHS.chuckle), speech: ACTING_LINE }), [
      voiced("voice", "recover"),
    ]),
    actingCase("distress-cry-speaking", Expression.cry({ ...unfaced(CRIES.quietWeep), speech: ACTING_LINE }), [
      voiced("cover", "release"),
    ]),
    actingCase("distress-vocalize-speaking", Expression.vocalize({ ...unfaced(VOCALS.shout), speech: ACTING_LINE }), [
      voiced("voice", "recover"),
    ]),
    ...(["relieved", "exasperated", "weary", "wistful"] as const).map((mood) =>
      actingCase(`distress-sigh-${mood}`, Expression.sigh(SIGHS[mood]), [
        actingSpares("jawOpen", "inhale"),
        actingShows(
          mood === "relieved" ? "mouthFunnel" : mood === "exasperated" ? "eyeLookUpLeft" : mood === "weary" ? "eyeBlinkLeft" : "eyeLookDownLeft",
          "exhale", 0.1,
        ),
        // Up with the breath in, and below the first height with the breath out.
        actingRises("shoulderLeft", "start", "apex", { minimum: 0.002 }),
        actingRises("shoulderLeft", "start", "recover", { maximum: -0.002 }),
      ])),
    ...(["shock", "fear", "delight"] as const).map((variant) =>
      actingCase(`distress-gasp-${variant}`, Expression.gasp(GASPS[variant]), [
        actingShows("eyeWideLeft", "frozen", 0.6),
        actingShows("jawOpen", "frozen", 0.4),
        actingRises("shoulderLeft", "start", "frozen", { minimum: 0.003 }),
      ])),
    actingCase("distress-gasp-covered", Expression.gasp({
      ...GASPS.shock, hand: { side: "right", region: "mouth" },
    }), [actingShows("jawOpen", "frozen", 0.4), actingMeets("palmRight", "mouth", actingAt("frozen"))]),
    actingCase("distress-yawn", Expression.yawn({ ...Expression.YAWN, cover: "right" }), [
      actingShows("jawOpen", "wide", 0.8),
      actingRests("jawOpen", "end"),
      actingMeets("palmRight", "mouth", actingAt("wide")),
    ]),
    actingCase("distress-morning-stretch", Expression.morningStretchAndYawn(Expression.MORNING_STRETCH), [
      actingShows("jawOpen", "top", 0.8),
      actingPast("wristLeft", "above", "crown", actingAt("top")),
      actingPast("wristRight", "above", "crown", actingAt("top")),
    ]),
    ...(["mild", "dry", "fit"] as const).map((severity) =>
      actingCase(`distress-cough-${severity}`, Expression.cough({ ...COUGHS[severity], cover: "right" }), [
        actingShows("eyeSquintLeft", "jolt1", 0.6),
        shaken("crown", AHEAD, COUGHS[severity].count, "start", "recover"),
        actingMeets("palmRight", "mouth", actingAt("jolt1")),
      ])),
    actingCase("distress-clear-throat", Expression.clearThroat(COUGHS.throat), [
      actingShows("mouthPressLeft", "jolt2", 0.15),
      shaken("crown", AHEAD, COUGHS.throat.count, "start", "recover"),
    ]),
    actingCase("distress-sneeze", Expression.sneeze({ ...Expression.SNEEZE, cover: "right" }), [
      actingRests("eyeBlinkLeft", "build1"),
      actingShows("eyeBlinkLeft", "recover1", 0.9),
      // Back while it builds, then forward past where the head was.
      ...([["build1", "whip1", { maximum: -0.03 }], ["build1", "recover1", { minimum: 0.03 }]] as const).map(([from, to, range]): IMotionFeaturePromise => ({
        type: "travel", point: { type: "region", region: "crown" }, along: AHEAD, from: actingEvent(from), to: actingEvent(to), ...range,
      })),
      actingMeets("palmRight", "mouth", actingAt("recover1")),
    ]),
    actingCase("distress-sneeze-double", Expression.sneeze({ ...Expression.SNEEZE, count: 2 }), [
      actingShows("eyeBlinkLeft", "recover2", 0.9),
    ]),
    actingCase("distress-hiccup", Expression.hiccup(Expression.HICCUP), [
      actingShows("jawOpen", "snap", 0.15),
      actingShows("eyeBlinkLeft", "settle", 0.9),
      { type: "last", from: { type: "event", subject: "a", action: "act", event: "start" }, to: { type: "event", subject: "a", action: "act", event: "snap" }, maximum: 0.12 },
    ]),
    ...(["stomachClutch", "choking", "kneeInjury", "ankleInjury", "coughingFit", "nauseaRetch"] as const).map((state) => clutching(state)),
    ...hurting(),
    // The hands find the hurt ankle on a short and on a tall body.
    ...(["f-small", "m-tall"] as const).map((body) => ({
      ...clutching("ankleInjury"), name: `distress-ankle-injury-${body}`, performers: [{ subject: "a", body }],
    })),
    socialActCase({
      name: "distress-cry-wipe", performers: socialActCase.ONE, order: ["cover", "sob1", "release"],
      props: [socialActCase.inHand("tissue", AutoMovieArchetypeTissue.create({
        location: here(), id: "tissue", length: 0.2, width: 0.2, thickness: 0.0004, mass: 0.0016,
      }), "right", "grip")],
      tracks: [["a", "act", () => Expression.cry({
        ...CRIES.quietWeep, hands: { action: "wipeEyes", side: "right", tissue: { prop: "tissue", site: "face" } },
      })]],
      seen: [
        {
          type: "apart", a: { type: "site", prop: "tissue", site: "face" }, b: { type: "joint", bone: "rightEye" },
          during: actingDuring("cover", "release"), maximum: 0.025,
        },
        {
          type: "swings", point: { type: "site", prop: "tissue", site: "face" }, along: { x: -1, y: 0, z: 0 },
          count: CRIES.quietWeep.pulses.length, least: 0.015,
          during: actingDuring("cover", "release"),
        },
        { type: "custody", subject: "a", prop: "tissue", during: actingAt("release") },
      ],
    }),
  ];
}
