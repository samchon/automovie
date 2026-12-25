import { AutoMovieArchetypeCello, AutoMovieArchetypeInstrument, AutoMovieArchetypeViolin } from "@automovie/archetypes";
import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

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
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { bounded } from "../../../internal/statement/bounded";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { handShown } from "./handShown";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { seated } from "./seated";
import { voiceOf } from "./voiceOf";

/**
 * A bow is drawn over the strings of a violin and of a cello. The hair stays on the string, square
 * to it, from the first sound to the lift.
 *
 * All places and seconds are chosen.
 *
 * The strings stay still under the hair.
 */
export function bowCases(): readonly IStagedCase[] {
  return [
    violin("violin-bow-down", "down", [0.1, 0.55], 0.1), violin("violin-bow-up", "up", [0.1, 0.55], 0.1), violin("violin-bow-frog-down", "down", [0, 0.58], 0), violin("violin-bow-frog-up", "up", [0, 0.58], 0),
    cello("ensemble-cello", 0.09, 0.12), cello("ensemble-cello-frog", 0, 0),
  ];
}

interface IStroke {
  readonly id: string;
  readonly from: IAutoMovieInstantReference;
  readonly string: string;

  /** Metres along the string from its middle to the bow, negative toward the bridge. */
  readonly along: number;

  /** Degrees about the outward normal of the string from its length to the hair. */
  readonly across: number;

  /** Metres of the hair from the frog that lie on the string at the begin and at the end. */
  readonly hair: readonly [number, number];

  /** Seconds until the hair is there, and of the stroke. */
  readonly arrives: number;
  readonly lasts: number;
}

/** The hair of the bow is the surface, and the string goes along it. */
function drawn({ id, from, string, along, across, hair: [first, last], arrives, lasts }: IStroke): IAutoMovieStagingGroup {
  return propAct.slides({
    id, from, on: onPart("bow", "hairFrog"), end: shifted(onPart("instrument", string), { x: along }, turnedBy("y", across)), arrives, tilt: 15, points: [[first, 0], [last, 0, lasts]],
    attitude: { type: "keyed", keys: [{ at: at("contact"), rotation: turnedBy("y", 0) }] },
  });
}

/** The violin rests on the left shoulder with its neck out to the left and ahead. */
function violin(name: string, direction: "down" | "up", hair: readonly [number, number], below: number): IStagedCase {
  const frog = onPart("bow", "hairFrog");
  return companyCase(name, {
    seconds: 0.2 + 0.65 + 0.8 + 0.6,
    things: () => [
      placeModel({ declaration: AutoMovieArchetypeViolin.create({ location: here(), id: "instrument", scroll: 0.09, mass: 0.45 }, 1), at: { x: 0.15, y: 1.42, z: 0.15 }, facing: -45, fixed: true }),
      bow(() => AutoMovieArchetypeInstrument.createViolinBow({ location: here(), id: "bow", radius: 0.004, grip: 0.042, frogWidth: 0.038, frogDepth: 0.013, tipWidth: 0.01, ribbonThickness: 0.001, ribbonWidth: 0.008 })),
    ],
    does: () => [
      inHand.round("right", "bow", "grip", 0.004), handShown({ shape: "pinched", from: STAGE_START, lasts: null }),
      drawn({ id: "bows", from: at(STAGE_START.id, 0.2), string: "string1", along: -below, across: -90, hair: direction === "down" ? hair : [hair[1], hair[0]], arrives: 0.65, lasts: 0.8 }),
      AutoMovieMotionHandling.bring({ id: "lifts", location: here(), from: at("bows/end"), stays: 0.1, brings: [propAct.comes(frog, shifted({ type: "held", frame: frog, at: at("bows/end") }, { y: -0.03 }), 0.35)] }),
      promised("most of the hair goes by", here(), at("bows/end"), { type: "distance", from: { type: "held", frame: frog, at: at("bows/contact") }, to: frog }, { least: limbs.metre(0.35) }),
    ],
  });
}

/** Three strokes on three strings, whose stopping finger trembles, on a cello between the knees that leans back to the player. */
function cello(name: string, below: number, first: number): IStagedCase {
  const last: number = first + 0.42;
  const second = 60 / 60;
  const strokes = [
    { string: "string4", hair: [first, last] }, { string: "string2", hair: [last, first] }, { string: "string1", hair: [first, last] },
  ] as const;
  const stops = [["Ring", "string2", 0.21, 1], ["Index", "string1", 0.02, 2]] as const;
  const [voice, ...voices] = stops.map(([digit, string, x, stroke]) =>
    voiceOf(digit, onPart("a", `left${digit}Pad`), [[shifted(onPart("instrument", string), { x }), LEAD + stroke * 2 * second - 0.15, 1.8 * second]], { hold: { ...voiceOf.TIP, x: bounded(0.004) } }));
  return seated(companyCase(name, {
    seconds: LEAD + 6 * second + 0.8,
    things: () => [
      inHand.placed(placeModel({ declaration: AutoMovieArchetypeCello.create({ location: here(), id: "instrument", kind: "cello", ...AutoMovieArchetypeCello.REFERENCE.cello }), at: { x: 0, y: 0, z: 0 } })),
      bow(() => AutoMovieArchetypeCello.create({ location: here(), id: "bow", kind: "bow", ...AutoMovieArchetypeCello.REFERENCE.bow })),
    ],
    does: () => [
      inHand.holds("instrument", { a: onPart("instrument"), b: shifted(worldAt({ x: 0.02, y: 0.05, z: 0.5 }), undefined, turnedBy("x", -20)) }),
      inHand.round("right", "bow", "grip", 0.005), handShown({ shape: "pinched", from: STAGE_START, lasts: null }), handShown({ side: "left", shape: "rounded", from: STAGE_START, arrives: 0.5, lasts: null }),
      ...strokes.map(({ string, hair }, index) => drawn({
        id: `stroke${index}`, from: index === 0 ? at(STAGE_START.id, 0.3) : at(`stroke${index - 1}/end`), string, along: -0.24 - below, across: 90, hair, arrives: index === 0 ? LEAD - 0.3 : 0.2, lasts: index === 0 ? 2 * second : 2 * second - 0.2,
      })),
      AutoMovieMotionHandling.play({ id: "stops", location: here(), from: STAGE_START, supports: [], voices: [voice!, ...voices], stance: UNSTATED }),
      // The trunk rocks with the strokes, and the finger on the string does with it.
      playRows("rocks", LEAD, [[0, { "chest.twist": 0 }], [second, { "chest.twist": 4 }], [2 * second, { "chest.twist": -4 }], [2 * second, { "chest.twist": 4 }], [second, { "chest.twist": 0 }]]),
      ...[0, 2].map((index) => promised(`stroke ${index} goes down`, here(), at(`stroke${index}/end`), { type: "distance", from: { type: "held", frame: onPart("bow", "grip"), at: at(`stroke${index}/contact`) }, to: onPart("bow", "grip") }, { least: limbs.metre(0.3) })),
    ],
  }));
}

function bow(declared: () => Parameters<typeof placeModel>[0]["declaration"]): IPlacedModel {
  return inHand.placed(placeModel({ declaration: declared(), at: { x: 0, y: 0, z: 0 } }));
}

/** Seconds before the first stroke of the cello. */
const LEAD: number = 1.2;
