import type { AutoMovieBodySide, IAutoMovieStagingStatement } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { sum } from "../../../internal/statement/sum";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionGrappling";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { danceWay } from "./danceWay";
import { handAt } from "./handAt";
import { handCase } from "./handCase";
import { laidOn } from "./laidOn";
import { limbs } from "./limbs";
import { palmsMeet } from "./palmsMeet";
import { propAct } from "./propAct";

/**
 * Dances of two who face each other, `a` who leads and `b` who goes backward where `a` goes ahead:
 * a waltz, a salsa and slow dances, and the turning waltz of `a` alone.
 *
 * All sizes and degrees are chosen.
 */
export function coupleDanceCases(): readonly IStagedCase[] {
  return [waltz(), smallFollower(), alone(), salsa(), ...stopped(), swaying(), cheeks("right"), cheeks("left")];
}

/** Where the couple is, from where a figure begins: metres to the left and ahead of `a`, and degrees to the left. */
interface ICouple {
  readonly aside?: number;
  readonly ahead?: number;
  readonly turn?: number;

  /** Degrees by which `aside` and `ahead` are turned beside the begin of the figure. */
  readonly way?: number;

  /** Shares of their distance by which `a` and `b` are away from the middle, and degrees by which `b` has spun. */
  readonly leads?: number;
  readonly follows?: number;
  readonly spin?: number;
}

/** A figure: its beats, the steps with their beats, and where it ends. */
interface IFigure {
  readonly beats: number;
  readonly steps: readonly (readonly [beat: number, couple: ICouple])[];
  readonly ends: ICouple;
}

const [STEP, ASIDE] = [0.36, 0.3] as const;

/** A box: ahead, aside and closed, and back again. */
const BOX: IFigure = {
  beats: 6, ends: {}, steps: [[0, { ahead: STEP }], [1, { aside: -ASIDE, ahead: STEP }], [2, { aside: -ASIDE, ahead: STEP }], [3, { aside: -ASIDE }], [4, {}], [5, {}]],
};

/** The box with a quarter to the left in each bar. */
const LEFT_BOX: IFigure = {
  beats: 6, ends: { aside: -STEP - ASIDE, ahead: STEP + ASIDE, turn: 180 },
  steps: [
    [0, { ahead: STEP, turn: 45 }], [1, { ahead: STEP + ASIDE, turn: 90 }], [2, { ahead: STEP + ASIDE, turn: 90 }],
    [3, { aside: -STEP, ahead: STEP + ASIDE, turn: 135 }], [4, { aside: -STEP - ASIDE, ahead: STEP + ASIDE, turn: 180 }], [5, { aside: -STEP - ASIDE, ahead: STEP + ASIDE, turn: 180 }],
  ],
};

/** `b` goes once round to the right under the joined hands. */
const ARCH: IFigure = { beats: 6, ends: {}, steps: [0, 1, 2, 3, 4, 5].map((n) => [n, { ahead: n < 3 ? -0.2 : 0, spin: -60 * (n + 1) }] as const) };

/** Ahead on one, back on five, and in place between. */
const BASIC: IFigure = { beats: 8, ends: {}, steps: [[0, { ahead: 0.23 }], [1, {}], [2, {}], [4, { ahead: -0.23 }], [5, {}], [6, {}]] };

/** The same, a quarter round to the left. */
const LEFT_BASIC: IFigure = {
  beats: 8, ends: { turn: 90 }, steps: [[0, { ahead: 0.23, turn: 15 }], [1, { turn: 30 }], [2, { turn: 45 }], [4, { way: 45, ahead: -0.23, turn: 60 }], [5, { turn: 75 }], [6, { turn: 90 }]],
};

/** `a` steps out of the way, `b` passes, and they have changed ends. */
const CROSSED: IFigure = {
  beats: 8, ends: { turn: 180 },
  steps: [
    [0, { ahead: 0.23 }], [1, {}], [2, { turn: 45, leads: 1.5 }], [4, { turn: 90, leads: 1.5, follows: 0.4, spin: 30 }], [5, { turn: 135, leads: 1.5, follows: -0.3, spin: 105 }], [6, { turn: 180 }],
  ],
};

/** What a dance is made of. */
interface IStyle {
  /** Seconds of a beat, and until the first one. */
  readonly beat: number;
  readonly opens: number;

  /** Metres between both, and by which each stands to the left of the other one's line. */
  readonly apart: number;
  readonly beside: number;
  readonly figures: readonly IFigure[];

  /** Beats of a bar on which the bodies rise, on the balls of the feet. */
  readonly rises?: readonly number[];
  readonly meter?: number;

  /** Number of steps after which the music stops, and what happens then. */
  readonly stops?: { readonly steps: number; readonly ends: "close" | "cut" };
}

type ISteps = danceWay.ISteps["steps"];

/** The steps of both, each in the axes that the dancer had at the begin. */
function stepsOf({ beat, opens, apart, beside, figures, rises = [], meter = 4, stops }: IStyle): { readonly a: ISteps; readonly b: ISteps } {
  type IPlaces = { readonly n: number; readonly a: Required<danceWay.IPlace>; readonly b: Required<danceWay.IPlace> };
  const places: IPlaces[] = [];
  let [from, begins] = [{ x: -beside, z: apart / 2, turn: 0 }, 1];
  const middle = ({ aside = 0, ahead = 0, turn = 0, way = 0 }: ICouple) => {
    const gone = danceWay.roundOf({ x: aside, z: ahead }, from.turn + way);
    return { x: from.x + gone.x, z: from.z + gone.z, turn: from.turn + turn };
  };
  for (const { beats, steps, ends } of figures) {
    for (const [n, couple] of steps) {
      const { x, z, turn } = middle(couple);
      const { leads = 1, follows = 1, spin = 0 } = couple;
      const [near, far] = [danceWay.roundOf({ x: beside, z: (-leads * apart) / 2 }, turn), danceWay.roundOf({ x: -beside, z: (follows * apart) / 2 }, turn)];
      // The other one began a way ahead and faced back.
      places.push({ n: begins + n, a: { x: x + near.x, z: z + near.z, turn }, b: { x: -(x + far.x + 2 * beside), z: apart - z - far.z, turn: turn + spin } });
    }
    from = middle(ends);
    begins += beats;
  }
  const last = stops === undefined ? undefined : places[stops.steps - 1];
  const danced: readonly IPlaces[] = last === undefined ? places : [...places.slice(0, stops!.steps), ...(stops!.ends === "close" ? [{ ...last, n: last.n + 1 }] : [])];
  const of = (person: "a" | "b"): ISteps => {
    const [first, ...others] = danced.map((place, index): danceWay.IStep => {
      const [to, before] = [place[person], danced[index - 1]?.[person] ?? { x: 0, z: 0, turn: 0 }];
      const side: AutoMovieBodySide = (index % 2 === 0) === (person === "a") ? "left" : "right";
      const barBeat = (n: number): number => ((n - 1) % meter) + 1;
      const beatOfBar: number = barBeat(place.n);
      const last: IPlaces | undefined = danced[index - 1];
      const turned: number = ((((to.turn - before.turn) % 360) + 540) % 360) - 180;
      const up: boolean = rises.includes(beatOfBar);
      return {
        until: danced[index + 2] === undefined ? null : `off beat${danced[index + 2]!.n}`,
        name: `beat${place.n}`, at: opens + (place.n - 1) * beat, side, foot: danceWay.footAt(side, to), ball: up, rises: up ? 0.032 : beatOfBar === 1 ? -0.043 : -0.022,
        // The feet step in turn, so the one that stays is up where the beat before was one that rises.
        bears: last !== undefined && rises.includes(barBeat(last.n)) ? "ToePads" : "Sole",
        // The body comes after the foot.
        hips: { x: before.x + LEANS * (to.x - before.x), z: before.z + LEANS * (to.z - before.z), turn: to.turn - (1 - LEANS) * turned },
      };
    });
    return [first!, ...others];
  };
  return { a: of("a"), b: of("b") };
}

/** In these figures the leader starts left, the follower right, and the feet alternate. */
function alternating(steps: ISteps, person: "a" | "b"): Pick<danceWay.ISteps, "opening" | "endFacing" | "steps"> {
  const first: string = `off ${steps[0].name}`;
  const second: string | null = steps[1] ? `off ${steps[1].name}` : null;
  return {
    steps,
    opening: person === "a" ? { left: first, right: second } : { left: second, right: first },
    endFacing: sum({ value: steps.at(-2)?.foot.turn ?? 0, factor: 0.5 }, { value: steps.at(-1)!.foot.turn ?? 0, factor: 0.5 }),
  };
}

interface IDance {
  readonly style: IStyle;

  /** The hands and faces that lie on each other, from the opening on for so many seconds or to the end of the steps. */
  readonly holds: readonly (readonly [id: string, holds: AutoMovieMotionGrappling.IHold["holds"], until?: number])[];

  /** Where the left hand of `a` offers itself to the right one of `b`. `null`, no hands are joined. */
  readonly offers: handAt.IPlace | null;
  readonly person?: companyCase.IPerson["person"];
  readonly also: (steps: ReturnType<typeof stepsOf>) => readonly IAutoMovieStagingStatement[];
}

/** Both take hold before the first beat, dance and stand. */
function danced(name: string, { style, holds, offers, person, also }: IDance): IStagedCase {
  const steps = stepsOf(style);
  const { opens, stops, apart, beside } = style;
  const closes: number | null = stops?.ends === "cut" ? null : 0.4;
  const lasting: number = steps.a.at(-1)!.at + (closes ?? 0.1);
  const taken: number = opens - 0.45;
  const joined = [{ grip: { ...palmsMeet(onPart("a", "leftPalm"), onPart("b", "rightPalm"), "along"), hold: propAct.ANYHOW }, closes: null }] as const;
  return companyCase(`dance-${name}`, {
    seconds: lasting + 0.5, persons: [{ id: "a", moves: true }, { id: "b", moves: true, at: { x: -2 * beside, y: 0, z: apart }, facing: 180, ...(person === undefined ? {} : { person }) }],
    does: () => [
      ...(["a", "b"] as const).map((who) => danceWay.steps({ person: who, id: `${who} dances`, ...alternating(steps[who], who), lift: 0.027, closes })),
      ...[...holds, ...(offers === null ? [] : [["joins", joined] as const])].map(([id, held, until = lasting]) => AutoMovieMotionGrappling.hold({
        id, location: here(), from: BEGIN, holds: held, arrives: taken, loads: 0, lasts: until - 0.3 - taken, stance: UNSTATED, returns: [],
      })),
      ...(offers === null ? [] : [propAct.brings("offers", BEGIN, [propAct.comes(onPart("a", "leftPalm"), handAt("left", offers), taken, propAct.nearly(30))], (holds[0]?.[2] ?? lasting) - 0.3 - taken)]),
      ...also(steps),
    ],
  });
}

/** The right palm of `a` on the back of `b`, and the left one of `b` on the shoulder of `a`. */
const CLOSED: IDance["holds"][number][1] = [lies("a", "rightPalm", "leftBack", 50), lies("b", "leftPalm", "rightShoulderTop", 60)];

function lies(who: "a" | "b", end: string, on: string, tilt: number): AutoMovieMotionClosing.IGrip {
  return { grip: laidOn([who, end], [who === "a" ? "b" : "a", on], { tilt }), closes: null };
}

/** The breasts and the noses do not pass each other as long as `a` faces ahead. */
function clear(...beats: readonly number[]): readonly IAutoMovieStagingStatement[] {
  return beats.flatMap((n) => ["sternum", "nose"].map((site) => bodySeen.past(onPart("b", site), onPart("a", site), AXES.ahead, `a dances/beat${n}`, { least: 0 })));
}

const WALTZ: Omit<IStyle, "figures"> = { beat: 60 / 90, opens: 1, apart: 0.44, beside: 0.05, rises: [2, 3], meter: 3 };
const SIDEWAYS: handAt.IPlace = { ...limbs.reach(0.897, 0.31, 0.345), fingers: { x: 0.4, y: 1, z: 0 }, palm: AXES.ahead };

/** A box and then a turn of `b` under the joined hands. */
function waltz(): IStagedCase {
  const [over, archFrom] = [shifted(onPart("b", "crown"), { y: 0.12 }), WALTZ.opens + 5.4 * WALTZ.beat] as const;
  return danced("waltz", {
    style: { ...WALTZ, figures: [BOX, ARCH] }, offers: SIDEWAYS, holds: [["frames", CLOSED, archFrom]],
    also: () => [
      propAct.brings("arches", at(STAGE_START.id, archFrom), [propAct.comes(onPart("a", "leftPalm"), over, 0.7 * WALTZ.beat, propAct.ANYHOW)], 5.2 * WALTZ.beat), ...clear(1, 2, 3, 4, 5, 6),
      bodySeen.past("rightHeel", "rightToePads", AXES.up, "a dances/beat3", { least: limbs.leg(0.033) }), bodySeen.moved("crown", "a dances/beat1", "a dances/beat3", { least: limbs.leg(0.033) }, AXES.up),
      ...[8, 9, 10, 11].map((n) => bodySeen.past("leftPalm", onPart("b", "crown"), AXES.up, `a dances/beat${n}`, { least: 0 })),
      // Half way through, the back of `b` is toward `a`.
      bodySeen.past(onPart("b", "sternum"), onPart("b", "upperBack"), AXES.ahead, "a dances/beat9", { least: limbs.metre(0.08, "b") }),
    ],
  });
}

/** With a partner who is much smaller. */
function smallFollower(): IStagedCase {
  return danced("waltz-short-follower", { style: { ...WALTZ, figures: [BOX] }, person: "f-small", offers: { ...SIDEWAYS, up: limbs.arm(0.086) }, holds: [["frames", CLOSED]], also: () => clear(1, 2, 3, 4, 5, 6) });
}

/** One dancer holds the arms as if there were two and goes round twice by half a turn. */
function alone(): IStagedCase {
  const { a: steps } = stepsOf({ ...WALTZ, figures: [LEFT_BOX, LEFT_BOX] });
  return handCase("dance-waltz-alone", {
    strokes: [{
      arrives: 0.55, lasts: steps.at(-1)!.at - 0.6,
      hands: { left: { at: SIDEWAYS, fingers: FINGERS.eased }, right: { at: { ...limbs.reach(0.241, 0.172, 0.552), fingers: { x: -1, y: 0, z: 0.2 }, palm: AXES.back }, fingers: FINGERS.eased } },
    }],
    back: null, stands: () => [danceWay.steps({ ...alternating(steps, "a"), lift: 0.027 })],
    also: [
      ...([["beat3", AXES.left], ["beat6", AXES.back], ["stood", AXES.ahead]] as const).map(([when, way]) => bodySeen.past("sternum", "upperBack", way, `dances/${when}`, { least: limbs.leg(0.108) })),
    ],
  });
}

const SALSA: Omit<IStyle, "figures"> = { beat: 60 / 170, opens: 1, apart: 0.58, beside: 0.025 };
const NEARER: handAt.IPlace = { ...SIDEWAYS, ...limbs.reach(0.724, 0.103, 0.483) };

/** The basic step, and then the two change ends on hands that stay joined. */
function salsa(): IStagedCase {
  return danced("salsa", {
    style: { ...SALSA, figures: [BASIC, CROSSED] }, offers: NEARER, holds: [["frames", CLOSED, SALSA.opens + 8 * SALSA.beat]],
    also: () => [
      ...clear(1, 2, 3, 5, 6, 7), ...([["beat2", "beat3", 1], ["beat5", "beat6", 1]] as const).map(([since, when]) => bodySeen.moved("hips", `a dances/${since}`, `a dances/${when}`, { least: limbs.leg(0.022) })),
      bodySeen.past("hips", onPart("b", "hips"), AXES.ahead, "a dances/beat15", { least: limbs.metre(0.26) }),
    ],
  });
}

/** The music has three bars and a figure two: it is danced to its end, only closed, or left as it is. */
function stopped(): readonly IStagedCase[] {
  return (["finish", "close", "cut"] as const).map((ends) => danced(`salsa-stopped-${ends}`, {
    style: { ...SALSA, figures: [LEFT_BASIC, LEFT_BASIC], ...(ends === "finish" ? {} : { stops: { steps: 9, ends } }) }, offers: NEARER, holds: [["frames", CLOSED]],
    also: () => [bodySeen.past("sternum", "upperBack", AXES.left, "a dances/beat9", { least: limbs.leg(0.087) })],
  }));
}

const SLOW: Omit<IStyle, "figures"> = { beat: 60 / 66, opens: 1.2, apart: 0.41, beside: 0.05 };

/** A step on every other beat, so many degrees round to the left in all. */
function rocking(count: number, degrees: number): IFigure {
  return { beats: 2 * count, ends: { turn: degrees }, steps: Array.from({ length: count }, (_, index) => [2 * index, { turn: (degrees * (index + 1)) / count }] as const) };
}

/** The hands of `a` at the waist and those of `b` behind the neck, a quarter round in four bars. */
function swaying(): IStagedCase {
  return danced("slow-sway", {
    style: { ...SLOW, figures: [rocking(8, 90)] }, offers: null,
    holds: [["holds", [lies("a", "rightPalm", "leftKidney", 50), lies("a", "leftPalm", "rightKidney", 50), lies("b", "rightPalm", "nape", 60), lies("b", "leftPalm", "yoke", 60)]]],
    also: () => [
      bodySeen.past(onPart("b", "hips"), "hips", AXES.left, "a dances/stood", { least: limbs.metre(0.26) }), bodySeen.apart("sternum", onPart("b", "sternum"), ["a dances/beat1", "a dances/beat15"], { least: limbs.metre(0.02), most: limbs.metre(0.25) }),
      // The arms of `b` lie over the shoulders.
      ...SIDES.map((side) => bodySeen.past(onPart("b", `${side}Forearm`), side === "left" ? "rightShoulderTop" : "leftShoulderTop", AXES.up, "a dances/beat1", { least: 0 })),
    ],
  });
}

/** Cheek to cheek, with joined hands. */
function cheeks(side: AutoMovieBodySide): IStagedCase {
  const cheek: AutoMovieMotionClosing.IGrip = { grip: { ...laidOn(["a", `${side}Cheek`], ["b", `${side}Cheek`]), hold: propAct.ANYHOW }, closes: null };
  return danced(`slow-${side === "left" ? "left-" : ""}cheek`, {
    style: { ...SLOW, figures: [rocking(4, 0)] }, offers: { ...NEARER, up: limbs.arm(0), ahead: limbs.arm(0.31) }, holds: [["holds", [...CLOSED, cheek]]],
    also: () => SIDES.map((foot) => bodySeen.moved(`${foot}Sole`, "a dances/begin", "a dances/stood", { most: limbs.leg(0.043) })),
  });
}

/** Share of a step that the hips have gone when its foot comes down. */
const LEANS: number = 0.6;
