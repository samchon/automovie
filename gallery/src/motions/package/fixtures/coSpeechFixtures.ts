import { AutoMovieMotionHumanCoSpeech as CoSpeech, AutoMovieMotionHumanCoSpeechTemplates as Templates } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { acting, world } = MotionFixture;

/** The times of a gesture whose table states none. */
const TIMES = { approach: 0.5, hold: 0.5, retract: 0.5 } as const;

/** One staging of each gesture that goes with speech. */
export function coSpeechFixtures(): readonly MotionFixture[] {
  const run = { count: 2, strike: 0.15, rise: 0.3, approach: 0.4, hold: 0.2, retract: 0.5 } as const;
  return [
    acting(act("beatTime", { ...run, sides: ["right"], style: CoSpeech.BEATS.tap })),
    acting(act("emphasizingChop", { ...run, side: "right", form: "knife", nodDegrees: 5 })),
    acting(act("deictic", { ...TIMES, form: "index", side: "right", stretch: 0.9, target: world(-2, 1.4, 2) })),
    acting(act("iconic", { ...TIMES, shape: "span", metres: 0.4 })),
    acting(act("metaphoric", { ...TIMES, image: "present", sides: ["right"] })),
    acting(act("openPalmAppeal", { ...Templates.OPEN_PALM_APPEAL, approach: 0.5 })),
    acting(act("dismissiveWave", { ...Templates.DISMISSALS.once, side: "right", approach: 0.35 })),
    acting(act("enumerate", { ...TIMES, count: 3, move: 0.2, rest: 0.3, form: "extend", order: "indexFirst", side: "right" })),
    acting(act("gestureAirQuotes", { ...Templates.AIR_QUOTES, approach: 0.4 })),
    acting(act("framing", { ...Templates.FRAMES.bracket, approach: 0.4 })),
    acting(act("pausingHand", { ...TIMES, side: "right", form: "palm" })),
    acting(act("signPhrase", {
      dominantHand: "right",
      beats: [{
        duration: 0.6, approach: 0.6, repeat: { count: 2, cycle: 0.35 }, nonDominant: "baseHand", headCue: "nod",
        dominant: { handshape: "count1", location: { touch: "otherPalm" }, surface: "indexTip", movement: { type: "tap" } },
      }],
    })),
  ];
}
