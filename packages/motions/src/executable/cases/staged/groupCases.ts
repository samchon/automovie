import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import type { AutoMovieBodySide, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { outOf } from "../../../internal/whole-body/outOf";
import { valuesOf } from "../../../internal/expression/valuesOf";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { FACES } from "../../../internal/expression/FACES";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { still } from "../../../internal/expression/still";

/**
 * Four persons watch one place, and each answers the same moment in an own way and after an own
 * time: one cheers, one loses heart, one starts and one covers up.
 *
 * All places, degrees and seconds are chosen.
 */
export function groupCases(): readonly IStagedCase[] {
  return [companyCase("group-react-to-cue", {
    seconds: 2.6, persons: PEOPLE.map((id, index) => ({ id, at: { x: (index - 1.5) * 0.9, y: 0, z: 0 } })),
    does: () => [{ ...after("cue", STAGE_START, 0.25), location: here() }, ...PEOPLE.flatMap((person) => answers(person, REACTIONS[person]))],
  })];
}

const PEOPLE = ["cheer", "deject", "startle", "brace"] as const;
type IPerson = (typeof PEOPLE)[number];

/** How somebody answers. */
interface IReaction {
  /** Seconds from the cue to the first movement, from there to its fullest, and how long that stays. */
  readonly waits: number;
  readonly arrives: number;
  readonly lasts: number;

  /** Joints and channels at the fullest. */
  readonly shows: playRows.IShown;

  /** Where the left palm goes, mirrored for the right one, one place after another. `null`, the arms hang. */
  readonly palms: readonly [IAutoMovieVector3, ...IAutoMovieVector3[]] | null;

  /** Whether the eyes leave the place that everybody watched. */
  readonly turnsAway?: boolean;

  /** What is seen of it at its fullest. */
  readonly seen: (person: string, moment: string) => IAutoMovieStagingStatement;
}

const REACTIONS: Readonly<Record<IPerson, IReaction>> = {
  // Both fists go up and shake.
  cheer: {
    waits: 0.18, arrives: 0.4, lasts: 0.9, shows: FACES.grin, palms: [{ x: 0.27, y: 1.88, z: 0.14 }, { x: 0.27, y: 1.8, z: 0.18 }, { x: 0.27, y: 1.88, z: 0.14 }],
    seen: (person, moment) => bodySeen.past(onPart(person, "leftPalm"), onPart(person, "head"), AXES.up, moment, { least: limbs.metre(0.1, person) }),
  },
  deject: {
    waits: 0.22, arrives: 0.75, lasts: 0.8, shows: { "chest.flexion": 14, "neck.flexion": 10, "head.flexion": 16, ...FACES.defeated }, palms: null, turnsAway: true,
    seen: (person, moment) => bodySeen.moved(onPart(person, "head"), STAGE_START.id, moment, { most: limbs.metre(-0.005, person) }, AXES.up),
  },
  startle: {
    waits: 0.15, arrives: 0.18, lasts: 0.7, shows: { "chest.flexion": -5, "head.flexion": -5, ...FACES.alert }, palms: [{ x: 0.2, y: 1.36, z: 0.28 }],
    seen: (person, moment) => bodySeen.moved(onPart(person, "head"), STAGE_START.id, moment, { most: limbs.metre(-0.01, person) }, AXES.ahead),
  },
  // The hands are before the face and the trunk is rounded behind them.
  brace: {
    waits: 0.2, arrives: 0.3, lasts: 0.9, shows: { "chest.flexion": 10, "head.flexion": 6, ...FACES.exasperated }, palms: [{ x: 0.11, y: 1.52, z: 0.32 }], turnsAway: true,
    seen: (person, moment) => bodySeen.apart(onPart(person, "leftPalm"), onPart(person, "noseBridge"), moment, { most: limbs.metre(0.35, person) }),
  },
};

/** The acts of one person: `<person> shows` and one for each hand. */
function answers(person: IPerson, { waits, arrives, lasts, shows, palms, turnsAway = false, seen: shown }: IReaction): readonly IAutoMovieStagingStatement[] {
  const from: IAutoMovieInstantReference = at("cue", waits);
  const moved = `${person} shows`;
  const hand = (side: AutoMovieBodySide, [first, ...others]: NonNullable<IReaction["palms"]>): readonly IAutoMovieStagingStatement[] => {
    const goes = ({ x, y, z }: IAutoMovieVector3, seconds: number) => propAct.comes(onPart(person, `${side}Palm`), bodyWish.spot(person, { x: x * outOf(side), y, z }), seconds);
    return [
      propAct.passes(`${person} ${side} hand`, from, [goes(first, arrives), ...others.map((place) => goes(place, 0.2))]),
      ...(person === "cheer" ? [AutoMovieMotionPosture.show({ id: `${person} ${side} fist`, location: here(), from, bends: digitBends(person, side, "fist"), arrives, lasts: null })] : []),
    ];
  };
  return [
    AutoMovieMotionAttention.eyes({ body: person, id: `${person} sees`, location: here(), from: STAGE_START, toward: worldAt(WATCHED), arrives: 0.2, lasts: turnsAway ? from : null }),
    AutoMovieMotionPosture.play({
      id: moved, location: here(), from, body: person, pace: { type: "keyed" },
      keys: [{ when: 0, values: valuesOf("a", still(shows)) }, { when: arrives, values: valuesOf("a", shows) }, { when: lasts, values: valuesOf("a", shows) }],
    }),
    ...(palms === null ? [] : [...hand("left", palms), ...hand("right", palms)]),
    // Nobody moves before the own time has come.
    bodySeen.moved(onPart(person, "head"), STAGE_START.id, [STAGE_START.id, `${moved}/begin`], { most: 0.001 }), shown(person, `${moved}/key1`),
  ];
}

/** The place that everybody watches, ahead of the row. */
const WATCHED: IAutoMovieVector3 = { x: 0, y: 1.4, z: 3.75 };
