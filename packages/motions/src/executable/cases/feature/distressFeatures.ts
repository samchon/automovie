import { AutoMovieMotionHumanExpression as Expression } from "../../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { ACTING_LINE, actingCase, actingEvent, actingRests, actingShows, actingSpares } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/** The phrase without its face, so a line may take the mouth. */
function unfaced<T extends Expression.IVoiceFace>(phrase: T): Omit<T, "face"> {
  const { face, ...rest } = phrase;
  return rest;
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
  const { LAUGHS, CRIES, VOCALS, SIGHS, GASPS, COUGHS, DISTRESS } = Expression;
  return [
    ...(["chuckle", "giggle", "warmLaugh", "bellyLaugh", "nervousLaugh", "scoff"] as const).map((style) =>
      actingCase(`distress-laugh-${style.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, Expression.laugh(LAUGHS[style]), [
        actingShows("mouthSmileLeft", "note1", 0.3),
        actingRests("mouthSmileLeft", "end"),
      ])),
    actingCase("distress-laugh-covered", Expression.laugh({
      ...LAUGHS.giggle, hand: { side: "right", region: "mouth" },
    }), [actingShows("mouthSmileLeft", "note1", 0.3)]),
    actingCase("distress-cry-sniffle", Expression.cry(CRIES.sniffle), [actingShows("noseSneerLeft", "sob1", 0.2)]),
    actingCase("distress-cry-quiet", Expression.cry(CRIES.quietWeep), [actingShows("browInnerUp", "sob1", 0.7)]),
    actingCase("distress-cry-sob", Expression.cry(CRIES.sob), [actingShows("eyeSquintLeft", "sob1", 0.7)]),
    actingCase("distress-cry-breakdown", Expression.cry(CRIES.breakdown), [actingShows("mouthFrownLeft", "sob1", 0.6)]),
    ...(["shout", "scream", "callOut", "sing"] as const).map((kind) =>
      actingCase(`distress-vocalize-${kind.replace("O", "-o")}`, Expression.vocalize(VOCALS[kind]), [
        actingShows("jawOpen", "voice", 0.5),
        actingRests("jawOpen", "end"),
      ])),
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
      ])),
    ...(["shock", "fear", "delight"] as const).map((variant) =>
      actingCase(`distress-gasp-${variant}`, Expression.gasp(GASPS[variant]), [
        actingShows("eyeWideLeft", "frozen", 0.6),
        actingShows("jawOpen", "frozen", 0.4),
      ])),
    actingCase("distress-gasp-covered", Expression.gasp({
      ...GASPS.shock, hand: { side: "right", region: "mouth" },
    }), [actingShows("jawOpen", "frozen", 0.4)]),
    actingCase("distress-yawn", Expression.yawn({ ...Expression.YAWN, cover: "right" }), [
      actingShows("jawOpen", "wide", 0.8),
      actingRests("jawOpen", "end"),
    ]),
    actingCase("distress-morning-stretch", Expression.morningStretchAndYawn(Expression.MORNING_STRETCH), [
      actingShows("jawOpen", "top", 0.8),
    ]),
    ...(["mild", "dry", "fit"] as const).map((severity) =>
      actingCase(`distress-cough-${severity}`, Expression.cough({ ...COUGHS[severity], cover: "right" }), [
        actingShows("eyeSquintLeft", "jolt1", 0.6),
      ])),
    actingCase("distress-clear-throat", Expression.clearThroat(COUGHS.throat), [
      actingShows("mouthPressLeft", "jolt2", 0.15),
    ]),
    actingCase("distress-sneeze", Expression.sneeze({ ...Expression.SNEEZE, cover: "right" }), [
      actingRests("eyeBlinkLeft", "build1"),
      actingShows("eyeBlinkLeft", "recover1", 0.9),
    ]),
    actingCase("distress-sneeze-double", Expression.sneeze({ ...Expression.SNEEZE, count: 2 }), [
      actingShows("eyeBlinkLeft", "recover2", 0.9),
    ]),
    actingCase("distress-hiccup", Expression.hiccup(Expression.HICCUP), [
      actingShows("jawOpen", "snap", 0.15),
      actingShows("eyeBlinkLeft", "settle", 0.9),
      { type: "last", from: { type: "event", subject: "a", action: "act", event: "start" }, to: { type: "event", subject: "a", action: "act", event: "snap" }, maximum: 0.12 },
    ]),
    ...(["stomachClutch", "choking", "kneeInjury", "ankleInjury", "coughingFit", "nauseaRetch"] as const).map((state) =>
      actingCase(
        `distress-${state.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
        Expression.painAndDistressStates(DISTRESS[state]),
        [
          actingShows(state === "choking" ? "eyeWideLeft" : "eyeSquintLeft", "grip", 0.5),
          { type: "contact", part: "rightHand", open: true, during: { type: "at", instants: [{ type: "event", subject: "a", action: "act", event: "grip" }] } },
        ],
      )),
  ];
}
