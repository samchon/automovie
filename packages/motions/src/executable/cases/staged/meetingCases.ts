import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionTouch } from "../../../templates/interaction/touch/AutoMovieMotionTouch";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { companyCase } from "./companyCase";
import { goesHome } from "./goesHome";
import { gripOf } from "./gripOf";
import { handShown } from "./handShown";
import { inHand } from "./inHand";
import { knucklesOf } from "./knucklesOf";
import { promised } from "./promised";
import { tilted } from "../../../internal/whole-body/tilted";
import { upright } from "./upright";

/**
 * Hands, fists and glasses of two, four or six persons that meet at one moment and part again.
 *
 * All places, degrees and seconds are chosen.
 */
export function meetingCases(): readonly IStagedCase[] {
  return [
    met("touch-high-five-high", "high"), met("touch-high-five-low", "low"), met("touch-high-five-fist", "fist"), met("social-act-high-five", "high", { arrives: 0.7, back: 0.6 }),
    // The hand of `a` waits for the partner who comes after two seconds.
    met("touch-high-five-later-arrival", "fist", { arrives: 0.4, begin: 2 }),
    met("social-lowFive", "low", { back: 0.3 }), met("social-fistBump", "fist", { back: 0.3 }), met("social-toast-mimed", "fist", { back: 0.3 }), met("social-bump-window", "fist", { arrives: 1.4, dwell: 0.3 }),
    met("social-toast-of-four-at", "fist", { rows: [0, -0.6], back: 0.3 }), met("social-toast-of-six", "fist", { rows: [0, -0.7, 0.7], back: 0.3 }),
    toast("touch-toast-glasses", "right"), toast("social-toast-glasses", "left"),
  ];
}

/** Palms with the fingers up, palms with the fingers across each other, or the fronts of two fists. */
type IKind = keyof typeof HEIGHTS;

/** Metres above the ground at which each kind meets. */
const HEIGHTS = { high: 1.55, low: 0.95, fist: 1.2 } as const;

interface IMeeting {
  /** Seconds of standing before it, of the way to it, together, and of the way back. */
  readonly begin?: number;
  readonly arrives?: number;
  readonly dwell?: number;
  readonly back?: number;

  /** Where along `X` each pair stands. */
  readonly rows?: readonly number[];
}

/** Two rows of persons who face each other bring their right hands together, pair by pair, all at one moment. */
function met(name: string, kind: IKind, { begin = 0.3, arrives = 0.4, dwell = 0.2, back = 0.4, rows = [0] }: IMeeting = {}): IStagedCase {
  const pairs = rows.map((x, index) => ({ x, one: IDS[2 * index]!, other: IDS[2 * index + 1]! }));
  const everybody: readonly string[] = pairs.flatMap(({ one, other }) => [one, other]);
  return companyCase(name, {
    seconds: begin + arrives + dwell + back + 0.3,
    persons: pairs.flatMap(({ x, one, other }) => [{ id: one, at: { x, y: 0, z: 0 } }, { id: other, at: { x, y: 0, z: APART }, facing: 180 }]),
    does: () => {
      const [first, ...others] = pairs.map(({ one, other }) => meetOf(kind, one, other));
      return [
        AutoMovieMotionTouch.highFive({
          id: "meets", location: here(), from: at(STAGE_START.id, begin), meets: [first!, ...others], offers: pairs.map(({ x, one }) => offerOf(kind, one, { x, y: HEIGHTS[kind], z: APART / 2 })),
          arrives, dwell, returns: everybody.map((person) => goesHome({ person, arrives: back })), stance: UNSTATED,
        }),
        ...everybody.map((person) => handShown({ person, shape: kind === "fist" ? "fist" : "flat", from: at("meets/begin"), arrives, lasts: dwell })),
        ...(kind === "high" ? [promised("the palms meet over the chin", here(), at("meets/contact"), { type: "distance", from: onPart("a", "chin"), to: onPart("a", "rightPalm"), along: AXES.up }, { least: 0 })] : []),
      ];
    },
  });
}

function meetOf(kind: IKind, one: string, other: string): IAutoMovieMotionJoin {
  const [a, b] = [onPart(one, "rightPalm"), onPart(other, "rightPalm")];
  switch (kind) {
    case "high": return { a, b, hold: tilted(20) };
    case "low": return { a, b: shifted(b, undefined, turnedBy("y", 180)), hold: tilted(20) };
    case "fist": return { a: knucklesOf(one), b: knucklesOf(other), hold: tilted(20) };
  }
}

/** The palm of the person who faces ahead: ahead with the fingers up, up, or down in a fist. */
function offerOf(kind: IKind, person: string, { x, y, z }: IAutoMovieVector3): Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives"> {
  const lies = { high: { out: AXES.back, fingers: AXES.up }, low: { out: AXES.down, fingers: AXES.ahead }, fist: { out: AXES.up, fingers: AXES.ahead } }[kind];
  return { end: onPart(person, "rightPalm"), target: gripOf({ on: shifted(worldAt({ x, y, z }), kind === "fist" ? { z: knucklesOf.ahead(person, "right", -1) } : undefined), ...lies }).b, hold: tilted(20), stance: UNSTATED };
}

/** Each holds a wine glass round its body from the begin, and the two rims touch between the hips and the shoulders. */
function toast(name: string, other: AutoMovieHumanSide): IStagedCase {
  const glasses = [["a", "right"], ["b", other]] as const;
  const rim = (person: string): IAutoMovieFrameReference => onPart(`glass ${person}`, "lip");
  const holds = ([person, side]: (typeof glasses)[number]): IAutoMovieStagingStatement =>
    inHand.holds(`glass ${person}`, barGrip.join(side, { person, on: upright(shifted(onPart(`glass ${person}`), { y: GRIPPED }), side), radius: 0.03, hold: "firm" }));
  return companyCase(name, {
    seconds: 0.3 + 0.4 + 0.2 + 0.4 + 0.3, persons: [{ id: "a" }, { id: "b", at: { x: 0, y: 0, z: APART }, facing: 180 }], things: () => glasses.map(([person]) => glassOf(person)),
    does: () => [
      ...glasses.map(holds),
      AutoMovieMotionTouch.highFive({
        id: "meets", location: here(), from: at(STAGE_START.id, 0.3), meets: [{ a: rim("a"), b: rim("b"), hold: TOUCHING }], arrives: 0.4, dwell: 0.2, stance: UNSTATED,
        offers: glasses.map(([person]) => ({ end: onPart(`glass ${person}`), target: worldAt({ x: 0, y: 1, z: APART / 2 }), hold: UPRIGHT, stance: UNSTATED })),
        returns: glasses.map(([person, side]) => goesHome({ person, side, arrives: 0.4 })),
      }),
      ...glasses.map(([person, side]) => handShown({ person, side, shape: "rounded", from: STAGE_START, arrives: 0, lasts: null })),
      promised("the rims meet over the hips", here(), at("meets/contact"), { type: "distance", from: onPart("a"), to: rim("a"), along: AXES.up }, { least: 0 }),
    ],
  });
}

function glassOf(person: string): IPlacedModel {
  return inHand.placed(placeModel({ declaration: AutoMovieArchetypeDrinkware.create({ location: here(), id: `glass ${person}`, kind: "wineGlass", mass: 0.18, wall: 0.002 }, 1), at: { x: 0, y: 1, z: 0 } }));
}

const IDS = ["a", "b", "c", "d", "e", "f"] as const;

/** Metres between two who face each other, an arm's length for a bump. */
const APART: number = 0.6;

/** Metres up a wine glass to the middle of its bowl. */
const GRIPPED: number = 0.13;

/** One place, however both are turned. */
const TOUCHING: IAutoMovieDirections = { turnX: OPEN, turnY: OPEN, turnZ: OPEN };

/** The glass stands at a height. The other glass says where. */
const UPRIGHT: IAutoMovieDirections = { ...tilted(15), x: OPEN, z: OPEN };
