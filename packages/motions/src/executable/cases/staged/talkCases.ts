import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { pair } from "../../../internal/expression/pair";
import { playRows } from "./playRows";
import { pulsed } from "./pulsed";
import { standingCase } from "./standingCase";
import { standsStill } from "./standsStill";
import { still } from "../../../internal/expression/still";
import { outOf } from "../../../internal/whole-body/outOf";
import { touchCase } from "./touchCase";
import { says } from "./says";
import { AXES } from "./AXES";

/**
 * Ways to talk and to listen: the chest leans, the head nods or lies over, the forearms beat, a hand comes to the
 * face, and the eyes stay on the partner. A thought looks up and aside and ends with raised brows.
 * People in a talk look at each other's faces, turn by turn.
 *
 * All degrees, weights and seconds are chosen, and the number of nods and beats is that of an
 * easy, a pressing or a slow talk of that length.
 *
 * Who talks says a line, and who answers begins at the second of the word.
 */
export function talkCases(): readonly IStagedCase[] {
  return [
    ...turns(),
    attitude("conversational", { speaks: true, ease: 0.5, lean: 2, nod: [4, 2], beat: [18, 2, ["right"]] }),
    // Three times as long, with three times as many nods.
    attitude("conversational-long", { speaks: true, ease: 0.5, lasts: 9, lean: 2, nod: [4, 6], beat: [18, 6, ["right"]] }),
    attitude("explain", { speaks: true, ease: 0.5, lean: 3, nod: [4, 2], beat: [25, 4, SIDES] }),
    attitude("emphatic", { speaks: true, ease: 0.4, lean: 8, nod: [7, 4], beat: [30, 4, ["right"]], face: pair({ browDown: 0.3, mouthStretch: 0.15 }) }),
    attitude("argue", { speaks: true, ease: 0.3, lean: 10, nod: [8, 5], beat: [32, 5, SIDES], face: ARGUING }),
    attitude("confidential", { ...ASIDE, hand: "right" }), attitude("confidential-left", { ...ASIDE, hand: "left" }),
    attitude("formal", { speaks: true, ease: 0.8, lean: -1, nod: [2, 2], beat: [15, 3, SIDES] }),
    attitude("own-parts", { speaks: true, ease: 0.3, lean: 4, nod: [5, 1], face: ARGUING }),
    attitude("listen-active", LISTENS.active), attitude("listen-skeptical", LISTENS.skeptical), attitude("listen-empathetic", LISTENS.empathetic), attitude("listen-bored", LISTENS.bored),
    propped("listen-bored-propped", "right"), propped("listen-bored-propped-left", "left"),
    ponder("ponder-chin", { looks: "left", on: "chin" }), ponder("ponder-temple", { looks: "right", on: "rightTemple" }),
    // The partner has said one word from 0.77 to 1.5 seconds, and the answer begins with it or after it.
    attitude("answer-active", LISTENS.active, WORD.begins), attitude("answer-skeptical", LISTENS.skeptical, WORD.ends),
    attitude("answer-empathetic", LISTENS.empathetic, WORD.begins), attitude("answer-bored", LISTENS.bored, WORD.begins),
    ponder("answer-ponder", { looks: "left", from: WORD.ends }),
  ];
}

/** How somebody talks or listens. */
interface IAttitude {
  /** Seconds in which it is taken on and let go. */
  readonly ease: number;

  /** Seconds between, 3 when absent. */
  readonly lasts?: number;

  /** Degrees of the chest ahead. */
  readonly lean: number;

  /** Degrees by which the head lies over to the right, negative to the left. */
  readonly tilt?: number;

  /** Degrees and number of nods. */
  readonly nod?: readonly [degrees: number, count: number];

  /** Degrees and number of beats of the forearms, and which ones. */
  readonly beat?: readonly [degrees: number, count: number, sides: readonly AutoMovieBodySide[]];
  readonly face?: playRows.IShown;

  /** Whether it says a line meanwhile. */
  readonly speaks?: boolean;

  /** The hand that shields the mouth. */
  readonly hand?: AutoMovieBodySide;
}

/** The face and the trunk take on the attitude, nods and beats come as long as it lasts, and the eyes stay on the partner. */
function attitude(name: string, how: IAttitude, from: number = 0.3): IStagedCase {
  const { ease, lasts = 3, hand } = how;
  const acts = (): readonly IAutoMovieStagingGroup[] => [
    ...moves(how, from), ...(how.speaks ? [says("says", "a", at(STAGE_START.id, from + ease), lasts)] : []), AutoMovieMotionAttention.eyes({ body: "a", id: "eyes", location: here(), from: at(STAGE_START.id, from), toward: worldAt(PARTNER), arrives: 0.3, lasts: ease + lasts }),
  ];
  return hand === undefined ? standingCase(`talk-${name}`, from + 2 * ease + lasts + 0.3, acts)
    : handCase(`talk-${name}`, { back: ease, strokes: [{ arrives: ease, lasts, hands: { [hand]: { fingers: FINGERS.flat, at: SHIELD } } }], also: acts() });
}

/** What the joints and the face do: the acts `bearing`, `nods` and `beats`. */
function moves({ ease, lasts = 3, lean, tilt, nod, beat, face = {} }: IAttitude, from: number): readonly IAutoMovieStagingGroup[] {
  const bearing: playRows.IShown = { "chest.flexion": lean, ...(tilt === undefined ? {} : { "head.abduction": tilt }), ...face };
  const nodded = (degrees: number): playRows.IShown => ({ "head.flexion": degrees });
  const beaten = (degrees: number, sides: readonly AutoMovieBodySide[]): playRows.IShown => Object.fromEntries(sides.map((side) => [`${side}LowerArm.flexion`, degrees]));
  return [
    playRows("bearing", from, [[0, still(bearing)], [ease, bearing], [lasts, bearing], [ease, still(bearing)]]),
    ...(nod === undefined ? [] : [playRows("nods", from + ease, pulsed(nodded(0), [nodded(nod[0])], { count: nod[1], seconds: lasts / nod[1] }))]),
    ...(beat === undefined ? [] : [playRows("beats", from + ease, pulsed(beaten(0, beat[2]), [beaten(beat[0], beat[2])], { count: beat[1], seconds: lasts / beat[1] }))]),
  ];
}

/** The chin lies on a hand, and the head goes over to it. */
function propped(name: string, side: AutoMovieBodySide): IStagedCase {
  return touchCase(`talk-${name}`, {
    touches: [{ arrives: 1, lasts: 3, ends: [[`${side}Palm`, "chin", 50]], fingers: { [side]: FINGERS.eased } }], back: 1,
    wears: { "chest.flexion": 14, "head.abduction": side === "right" ? 10 : -10, ...LISTLESS },
  });
}

/** The eyes drift up and aside while a fingertip lies on the face, and the answer lifts brows and chin. */
function ponder(name: string, { looks, on, from = 0.3 }: { readonly looks: AutoMovieBodySide; readonly on?: string; readonly from?: number }): IStagedCase {
  const [seeks, thinks, finds, rests] = [0.4, 2.5, 0.4, 0.4];
  const aside: number = 15 * outOf(looks);
  const thought: playRows.IShown = { ...pair({ browDown: 0.25 }), "leftEye.twist": aside, "rightEye.twist": aside, "leftEye.flexion": -12, "rightEye.flexion": -12 };
  const answer: playRows.IShown = { ...pair({ browOuterUp: 0.5 }), browInnerUp: 0.5, "head.flexion": -8 };
  const none: playRows.IShown = { ...still(thought), ...still(answer) };
  const face = (): IAutoMovieStagingGroup => playRows("face", from, [[0, none], [seeks, { ...none, ...thought }], [thinks, { ...none, ...thought }], [finds, { ...none, ...answer }], [rests, none]]);
  return on === undefined ? standingCase(`talk-${name}`, from + seeks + thinks + finds + rests + 0.3, () => [face()])
    : touchCase(`talk-${name}`, { touches: [{ arrives: seeks, lasts: thinks, ends: [["rightIndexTip", on, 60]], fingers: { right: FINGERS.one } }], back: finds + rests, also: [face()] });
}

/** Two and three people whose eyes go to who speaks, and those of the speaker to whom the words are for. */
function turns(): readonly IStagedCase[] {
  const talk = (name: string, people: readonly Person[], spoken: readonly ITurn[]): IStagedCase => ({
    name: `talk-gaze-${name}`,
    stage: (person) => {
      const placed: readonly IPlacedModel[] = people.map((id) => placePerson({ id, person, ...PLACES[id] }));
      return {
        seconds: 6, bodies: [GROUND, ...placed.map(({ body }) => body)], declarations: placed.map(({ declaration }) => declaration),
        statements: [
          ...people.map((id) => standsStill(id, here())),
          ...spoken.map(({ speaker, start, end }, turn) => says(`${speaker} turn${turn} says`, speaker, at(STAGE_START.id, start), end - start)),
          ...spoken.flatMap(({ speaker, addressee, start, end }, turn) => people.flatMap((person) =>
            watches(person, `turn${turn}`, onPart(person === speaker ? addressee : speaker, "face"), start, end - start - TURNS))),
        ],
      };
    },
  });
  return [
    talk("pair", ["a", "b"], [{ speaker: "a", addressee: "b", start: 0.5, end: 2.5 }, { speaker: "b", addressee: "a", start: 3, end: 5 }]),
    talk("group", ["a", "b", "c"], [
      { speaker: "a", addressee: "b", start: 0.5, end: 2 }, { speaker: "a", addressee: "c", start: 2.25, end: 3.5 }, { speaker: "b", addressee: "c", start: 4, end: 5.5 },
    ]),
  ];
}

/** The head turns until the eyes reach a place with ease, and both eyes are on it. */
function watches(person: string, id: string, toward: IAutoMovieFrameReference, second: number, lasts: number): readonly IAutoMovieStagingGroup[] {
  const look = { location: here(), from: at(STAGE_START.id, second), toward, arrives: TURNS, lasts };
  return [
    AutoMovieMotionReach.look({
      ...look, id: `${person} ${id} head`, frame: onPart(person, "head"), axis: AXES.ahead, within: 20,
      by: ["neck", "head"].flatMap((of) => ["twist", "flexion"].map((axis) => ({ body: person, of, axis }))),
    }),
    AutoMovieMotionAttention.eyes({ ...look, body: person, id: `${person} ${id} ` }),
  ];
}

type Person = keyof typeof PLACES;

/** One turn of a talk, seconds of the staging. */
interface ITurn {
  readonly speaker: Person;
  readonly addressee: Person;
  readonly start: number;
  readonly end: number;
}

const PLACES = {
  a: { at: { x: 0, y: 0, z: 0 } },
  b: { at: { x: 0.7, y: 0, z: 1.2 }, facing: 210 },
  c: { at: { x: -0.7, y: 0, z: 1.2 }, facing: 150 },
} as const;

/** The eyes of the partner, two steps ahead. */
const PARTNER = { x: 0, y: 1.6, z: 1.4 };

/** Seconds in which eyes and head go to another face. */
const TURNS: number = 0.25;

/** Seconds of the staging at which the word of the partner begins and ends. */
const WORD = { begins: 0.77, ends: 1.5 } as const;

/** A flat hand upright beside the mouth. */
const SHIELD: handAt.IPlace = { from: "head", out: limbs.arm(0.17), up: 0, ahead: limbs.arm(0.14), fingers: { x: 0, y: 1, z: 0.2 }, palm: { x: -1, y: 0, z: 0 } };
const ASIDE: IAttitude = { speaks: true, ease: 0.6, lean: 9, face: pair({ browDown: 0.25 }) };
const ARGUING: playRows.IShown = pair({ browDown: 0.6, noseSneer: 0.2, neckTension: 0.35 });

/** Somebody without interest. */
const LISTLESS: playRows.IShown = { ...pair({ eyeDroop: 0.45 }), mouthShrugLower: 0.2 };

const LISTENS = {
  active: { ease: 0.7, lean: 6, nod: [6, 3], face: { ...FACES.content, ...pair({ mouthSmile: 0.2, eyeWide: 0.1 }) } },
  skeptical: { ease: 0.8, lean: -4, tilt: 10, nod: [5, 1], face: { browOuterUpLeft: 0.7, browInnerUp: 0.15, browDownRight: 0.4, eyeSquintRight: 0.4, ...pair({ mouthPress: 0.3 }) } },
  empathetic: { ease: 0.8, lean: 4, tilt: -8, nod: [4, 3], face: { ...pair({ mouthSmile: 0.15 }), browInnerUp: 0.55 } },
  bored: { ease: 1, lean: 8, tilt: 8, face: LISTLESS },
} as const satisfies Record<string, IAttitude>;
