import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { work } = MotionFixture;

/** One staging of each dance of one person, over two bars, and of a figure of ballet. */
export function danceFixtures(): readonly MotionFixture[] {
  const music = { bpm: 112, bars: 2 } as const;
  const passage = { opening: 0.8, release: 0.8 } as const;
  return [
    act("partyGroove", music),
    act("musicHeadBob", { ...music, foot: { side: "right", degrees: 15 } }),
    act("clubGroove", { ...music, variant: "stepTap" }),
    act("hipHopGroove", { ...music, bpm: 92, variant: "crossWave" }),
    act("popChoreo", { ...music, variant: "robot" }),
    act("celebratoryDance", { ...music, ...passage, bpm: 124, pivot: "left", hands: "fist" }),
    act("jazzCharleston", { ...music, ...passage, bpm: 200 }),
    act("balletFundamentals", { figure: "plie", depth: "demi", lift: 0.03, prepare: 1.5, duration: 3 }),
  ].map((play) => work({ play }));
}
