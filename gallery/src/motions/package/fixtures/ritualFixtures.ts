import {
  AutoMovieArchetypeCandle, AutoMovieArchetypeLighter, AutoMovieArchetypeRitualProps, AutoMovieArchetypeTabletopSocialProps,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import { AutoMovieMotionHumanRitual as Ritual, AutoMovieMotionHumanStretching } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act, person }: typeof SceneBuild = SceneBuild;
const { AHEAD, TOP, at, bench, facing, fixture, inHand, seated, work } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/ritualFixtures.ts", line: 1, column: 1,
};

/** Held poses on a seat, on the feet and on the knees, bows and prayers, and a flame and incense on a bench. */
export function ritualFixtures(): readonly MotionFixture[] {
  return [
    ...meditations(), ...poses(), ...folds(), ...bows(), kneelingPrayer("sternum"), kneelingPrayer("claspedChin"), match(), lighter(), incense(),
  ];
}

/** Down onto the floor with crossed legs. */
const CROSSED = act("sitCrossLegged", { kneel: 1, stage: 1, hold: 0.3, side: "left" });
/** Down onto both knees with the hands off the thighs. */
const KNEELING = act("kneel", {
  kind: "both", knee: "right", step: 0.5, lower: 0.7, settle: 0.4, hold: 0.3, rise: false, posture: "entered", hands: "free",
});

function meditations(): readonly MotionFixture[] {
  const sitting = (hands: Ritual.IMeditate["hands"]) => act("meditateAndYogaPoses", {
    kind: "meditate", hands, holdSeconds: 4, body: Ritual.STILLNESS, pace: { settle: 1.2, release: 1 },
  });
  return [
    work({ before: [CROSSED], play: sitting("jnana") }), seated(sitting("openKnees")), work({ before: [CROSSED], play: sitting("lap") }),
  ];
}

const { STANDING } = AutoMovieMotionHumanStretching;
const LUNGE = { holdSeconds: 2, pace: { step: 0.9, sink: 1.2, rise: 1.2 } } as const;

function poses(): readonly MotionFixture[] {
  return [
    work({ play: act("warriorOne", { ...LUNGE, side: "left" }) }),
    work({ play: act("warriorTwo", { ...LUNGE, side: "right" }) }),
    work({ play: act("tree", { side: "left", hands: "overhead", holdSeconds: 3, pace: { shift: 0.7, raise: 1.2, lower: 1, settle: 0.5 } }) }),
    work({ play: act("trianglePose", { ...STANDING.triangle, ...LUNGE, side: "right" }) }),
    work({ play: act("calfStretch", { ...STANDING.calf, ...LUNGE, side: "right" }) }),
    work({ play: act("quadricepsStretch", {
      ...STANDING.quadriceps, side: "right", holdSeconds: 2, pace: { shift: 0.6, raise: 1.1, lower: 1, settle: 0.5 },
    }) }),
    work({ play: act("crossBodyStretch", { ...STANDING.crossBody, side: "right", enter: 0.9, holdSeconds: 2, release: 0.8 }) }),
    work({ before: [CROSSED], play: act("seatedTwist", { side: "left", holdSeconds: 2, pace: { turn: 1.2, release: 1 } }) }),
  ];
}

/** A child's pose on the floor, and a prostration on a mat it is laid out for. */
function folds(): readonly MotionFixture[] {
  const times = { holdSeconds: 1.5, pace: { palms: 0.9, fold: 0.9, unfold: 0.9, rise: 0.9 } } as const;
  const { prayerMat } = AutoMovieArchetypeRitualProps.REFERENCE;
  return [
    work({ before: [KNEELING], play: act("childsPose", times) }),
    {
      name: "prostration",
      // The knees come down about a thigh behind where the feet stood.
      props: [fixture("mat", AutoMovieArchetypeRitualProps.create({ location: LOCATION, id: "mat", kind: "prayerMat", ...prayerMat }), at(0, 0, -0.26))],
      performers: [{ ...person("a", "m1", 0, 0, 0, [KNEELING, act("prostration", { ...times, mat: "mat" })]), y: prayerMat.thickness }],
    },
  ];
}

function bows(): readonly MotionFixture[] {
  return [
    work({ play: act("casualBow", { hands: "sides" }) }),
    work({ play: act("respectfulBow", { hands: "claspedFront" }) }),
    work({ play: act("deepBow", { hands: "palmsTogether" }) }),
  ];
}

function kneelingPrayer(hands: Ritual.IKneelingPrayer["hands"]): MotionFixture {
  return work({
      before: [KNEELING],
      play: act("formalBowAndPrayer", { kind: "kneelingPrayer", hands, nodDegrees: 20, holdSeconds: 2, pace: { join: 1, part: 0.9 } }),
  });
}

/** A candle 15 cm high on the bench, and its wick. */
const candle = () => fixture("candle", AutoMovieArchetypeCandle.create({
  location: LOCATION, id: "candle", length: 0.15, diameter: 0.022, mass: 0.05,
}), at(-0.1, TOP, 0.5));

function match(): MotionFixture {
  const { matchStick } = AutoMovieArchetypeTabletopSocialProps.REFERENCE;
  return work({
      props: [bench(), candle(), inHand(
      "match", AutoMovieArchetypeTabletopSocialProps.create({ location: LOCATION, id: "match", kind: "matchStick", ...matchStick }), "right", "grip",
    )],
      play: act("formalBowAndPrayer", {
      kind: "light", hand: "right", igniter: { prop: "match", site: "head" },
      // One centimetre above the wick, the stick ahead and down.
      wick: facing(-0.1, TOP + 0.16, 0.5, { x: 0, y: -0.6, z: 0.8 }, { x: 0, y: 0.8, z: 0.6 }),
      shake: {
        at: { out: 0.7, up: 0, ahead: 0.9, fingers: { x: -0.3, y: 0.5, z: 0.8 }, palm: { x: -1, y: 0, z: 0 } },
        to: { out: 0.9, up: -0.1, ahead: 0.9, fingers: { x: -0.1, y: 0.1, z: 1 }, palm: { x: -1, y: 0, z: 0 } },
        count: 2, pace: { clear: 0.4, shake: 0.5 },
      },
      pace: { reach: 0.8, catch: 0.8, withdraw: 0.6 },
    }),
  });
}

function lighter(): MotionFixture {
  return work({
      props: [bench(), candle(), inHand(
      "lighter", AutoMovieArchetypeLighter.create({ location: LOCATION, id: "lighter", model: "J26" }), "right", "grip", { wheel: 0, valve: 0 },
    )],
      play: act("formalBowAndPrayer", {
      kind: "light", hand: "right", igniter: { prop: "lighter", site: "flame" },
      wick: facing(-0.1, TOP + 0.16, 0.5, { x: 0.8, y: -0.6, z: 0 }, AHEAD), pace: { reach: 0.8, catch: 0.8, withdraw: 0.6 },
    }),
  });
}

function incense(): MotionFixture {
  const { create, REFERENCE } = AutoMovieArchetypeRitualProps;
  return work({
      props: [
      bench(), fixture("burner", create({ location: LOCATION, id: "burner", kind: "incenseBurner", ...REFERENCE.incenseBurner }), at(-0.1, TOP, 0.5)),
      inHand("incense", create({ location: LOCATION, id: "incense", kind: "incenseStick", ...REFERENCE.incenseStick }), "right", "grip"),
    ],
      play: act("formalBowAndPrayer", {
      kind: "plantIncense", hand: "right", stick: "incense", burner: "burner", depth: 0.02, above: 0.08,
      pace: { place: 1.4, withdraw: 0.7 },
    }),
  });
}
