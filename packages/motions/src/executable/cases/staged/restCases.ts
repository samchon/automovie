import { AutoMovieArchetypeTable } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingInterval, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { bounded } from "../../../internal/statement/bounded";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import { BREATH_FACES } from "./BREATH_FACES";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import type { fingerBends } from "./fingerBends";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { onHip } from "./onHip";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { pulsed } from "./pulsed";
import { seated } from "./seated";
import { setCase } from "./setCase";
import { standsStill } from "./standsStill";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";
import { shoulders } from "../../../internal/expression/shoulders";
import { HANGING } from "../../../internal/whole-body/HANGING";

/** Where a site of the person `a` lies, and what it holds there. */
type IMeet = readonly [end: string, target: IAutoMovieFrameReference, hold: IAutoMovieDirections];

/**
 * Hands that rest on the body, on a table or on a friend, folded arms, hands on the hips, behind
 * the back and before the body.
 *
 * All places beside the sites of the skin, all degrees and all seconds are chosen.
 */
export function restCases(): readonly IStagedCase[] {
  return [...resting(), ...placing(), ...folding(), ...akimbo(), boast(), ...behind(), ...clasping()];
}

/** Each hand comes to a place and stays there to the end. */
function resting(): readonly IStagedCase[] {
  const kept = (name: string, meets: readonly IMeet[], fingers: handCase.IStroke["hands"], also: readonly IAutoMovieStagingStatement[] = []): IStagedCase =>
    handCase(`rest-${name}`, { back: null, strokes: [{ arrives: 0.8, lasts: 1.5, hands: fingers, meets }], also });
  const eased: handCase.IStroke["hands"] = onSides({ fingers: FINGERS.eased });
  const pocket: IMeet = lies("leftPalm", "leftPocketFront");
  return [
    kept("pocket-and-side", [pocket], onSides({ fingers: FINGERS.eased }, ["left"])),
    kept("hip-and-pocket", [pocket, onHip("right")], eased, [elbowOut("right", STANDS)]),
    kept("crossed", [lies("leftPalm", "rightUpperArmOuter"), lies("rightPalm", "leftUpperArmOuter")], eased),
    kept("clasped-front", [["rightPalm", facing(onPart("a", "leftPalm")), CLOSED]], {
      left: { fingers: FINGERS.clasped, at: { out: 0, up: 0, ahead: limbs.arm(0.42), fingers: { x: -0.5, y: 0.5, z: 0.7 }, palm: AXES.up } }, right: { fingers: FINGERS.clasped },
    }),
    // The arms hang beside the hips before they go behind them.
    handCase("rest-clasped-behind", {
      back: null, strokes: [
        { arrives: 0.4, hands: onSides({ at: BEHIND_HIP }) },
        { arrives: 0.6, lasts: 1.5, hands: eased, meets: [lies("leftHandBack", "lowerBack"), lies("rightHandBack", "leftPalm")] },
      ],
    }),
    // The back of the head looks back, so its +X goes to the left.
    kept("behind-head", SIDES.map((side): IMeet => [`${side}Palm`, facing(shifted(onPart("a", "headBack"), limbs.arms({ x: 0.07 * outOf(side), y: 0, z: 0 }))), tilted(50)]), eased, SIDES.map((side) => elbowOut(side, STANDS, 0.1))),
    kept("chin-on-fist", [lies("leftPalm", "rightElbow")], {
      left: { fingers: FINGERS.eased }, right: { fingers: FINGERS.fist, at: { from: "head", out: 0, up: limbs.arm(-0.24), ahead: limbs.arm(0.16), fingers: { x: -0.2, y: 1, z: 0 }, palm: AXES.back } },
    }),
  ];
}

/** A hand rests on a table, on a friend, or in the own lap. */
function placing(): readonly IStagedCase[] {
  return [
    handCase("rest-palm-on-table", {
      back: null, beside: () => [placeModel({ declaration: AutoMovieArchetypeTable.create({ kind: "workbench", id: "bench", location: here(), height: TOP, mass: 52 }, 1), at: { x: 0, y: 0, z: 0.72 }, fixed: true })],
      strokes: [{ arrives: 0.8, lasts: 1.5, hands: { right: { fingers: FINGERS.flat } }, meets: [["rightPalm", facing(worldAt({ x: -0.2, y: TOP, z: 0.42 })), FLAT]] }],
    }),
    // The friend stands to the right, and the hand comes to the near shoulder.
    handCase("rest-hand-on-friend", {
      back: null, beside: (person) => [placePerson({ id: "b", person, at: { x: -0.45, y: 0, z: 0 } })], also: [standsStill("b", here())],
      strokes: [{ arrives: 0.8, lasts: 1.5, hands: { right: { fingers: FINGERS.eased } }, meets: [["rightPalm", facing(onPart("b", "leftShoulderTop")), tilted(50)]] }],
    }),
    seated(handCase("rest-seated-hands-on-lap", {
      back: null, strokes: [{ arrives: 0.9, lasts: 1.5, hands: onSides({ fingers: FINGERS.eased }), meets: SIDES.map((side) => lies(`${side}Palm`, `${side}ThighFront`)) }],
    })),
  ];
}

/** One hand is in before the other arm closes over it, and goes last. */
function folding(): readonly IStagedCase[] {
  const folded = (manner: string, top: AutoMovieBodySide, [underOn, topOn]: readonly [string, string], [tuck, close, uncross, back]: readonly [number, number, number, number], wears: playRows.IShown, also: readonly IAutoMovieStagingStatement[] = []): IStagedCase => {
    const under: AutoMovieBodySide = otherOf(top);
    const tucked: IMeet = lies(`${under}Palm`, `${top}${underOn}`);
    const hands = (more: handCase.IHand = {}): handCase.IStroke["hands"] => ({ [under]: { fingers: FINGERS.eased }, [top]: { fingers: FINGERS.eased, ...more } });
    return handCase(`rest-crossed-arms-${manner}`, {
      back, wears, strokes: [
        { arrives: tuck, hands: { [under]: { fingers: FINGERS.eased } }, meets: [tucked] },
        { arrives: close, lasts: HOLD, hands: hands(), meets: [tucked, lies(`${top}Palm`, `${under}${topOn}`)] },
        { arrives: uncross, hands: hands({ at: UNCROSSED }), meets: [tucked] },
      ],
      also: [
        promised("one forearm is before the other", here(), during(at("gesture/stroke1"), at("gesture/left1")), { type: "distance", from: onPart("a", `${under}Forearm`), to: onPart("a", `${top}Forearm`), along: AXES.ahead }, { least: 0 }),
        ...also,
      ],
    });
  };
  return [
    folded("defensive", "right", ["Ribs", "UpperArmOuter"], [0.35, 0.35, 0.3, 0.55], { "chest.flexion": 6, "head.flexion": 5, ...shoulders({ up: 5, ahead: 4 }), ...FACES.scowling }),
    folded("confident", "left", ["Elbow", "UpperArmOuter"], [0.45, 0.45, 0.4, 0.65], { "chest.flexion": -6, "head.flexion": -3, ...shoulders({ up: -2, ahead: -6 }), ...FACES.smirk }),
    // Both hands are deep under the arms, and the back shivers.
    folded("cold", "right", ["Ribs", "Ribs"], [0.35, 0.35, 0.35, 0.6], { "spine.flexion": 14, "head.flexion": 10, ...shoulders({ up: 16, ahead: 8 }), ...BREATH_FACES.freezing }, [
      playRows("shivers", 1, pulsed({ "chest.flexion": 0 }, [{ "chest.flexion": 1.2 }, { "chest.flexion": -1.2 }], { count: 18, seconds: HOLD / 18 })),
    ]),
  ];
}

/** Both palms on the hips, over feet that stay. */
function akimbo(): readonly IStagedCase[] {
  const planted = (name: string, [arrives, lasts, back]: readonly [number, number, number | null], pose: Pick<setCase.IPosition, "hips" | "chest">, wears: playRows.IShown, { thumbs = "back", also = [] }: { readonly thumbs?: "back" | "ahead"; readonly also?: readonly IAutoMovieStagingStatement[] } = {}): IStagedCase => {
    const hipped = { ...pose, arms: HANGING, hands: onSides({ fingers: FINGERS.eased }), meets: SIDES.map((side) => onHip(side, thumbs)) } as const;
    return setCase(`rest-hands-on-hips-${name}`, {
      positions: [{ ...hipped, name: "stroke", arrives }, { ...hipped, name: "leaves", arrives: lasts }, ...(back === null ? [] : [{ name: "home", arrives: back, hips: {}, arms: HANGING }])],
      contacts: SIDES.flatMap((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null }))), balanced: [{ bodies: ["a"], from: "begin", to: null }],
      also: [worn(wears, arrives, lasts, back), ...hipsSeen(thumbs), ...also],
    });
  };
  const assertive: playRows.IShown = { "chest.flexion": -6, "head.flexion": -4, ...shoulders({ ahead: -8 }), ...FACES.determined };
  const breaths = (count: number, seconds: number, chest: number): IAutoMovieStagingStatement => playRows("breaths", setCase.BEGIN + 0.5, pulsed({ "chest.flexion": 0, ...shoulders({}) }, [{ "chest.flexion": chest, ...shoulders({ up: -1.5 * chest }) }], { count, seconds }));
  return [
    planted("assertive", [0.5, 2.2, 0.6], { hips: {} }, assertive), planted("kept", [0.5, 2.2, null], { hips: {} }, assertive),
    // The hip juts to the left, and one long sigh lifts the chest.
    planted("exasperated", [0.45, 2.4, 0.6], { hips: limbs.legs({ x: 0.05 }), chest: limbs.legs({ x: 0.01 }) }, { "head.flexion": -6, ...FACES.exasperated }, { also: [breaths(1, 2.4, -5)] }),
    // Bent over the hips, and three hard breaths.
    planted("catching-breath", [0.5, 4, 0.8], { hips: limbs.legs({ z: -0.09 }), chest: limbs.legs({ z: 0.07 }) }, { "head.flexion": -8, ...FACES.panting }, { thumbs: "ahead", also: [breaths(3, 4 / 3, -6)] }),
  ];
}

/** One foot goes out, the chest and the chin come up over hands on the hips, and the foot comes back. */
function boast(): IStagedCase {
  const wears: playRows.IShown = { "chest.flexion": -12, "head.flexion": -10, ...shoulders({ ahead: -10 }), ...FACES.grin };
  return apart("rest-boast-akimbo", { out: 0.18, load: 0.35, arrives: 0.5, lasts: 2.5, back: 0.6 }, { hands: onSides({ fingers: FINGERS.eased }), meets: SIDES.map((side) => onHip(side)) }, {
    also: [worn(wears, 0.85, 2.5, 0.95), ...hipsSeen("back")],
  });
}

/** The hands go round the hips, meet at the small of the back and part again. */
function behind(): readonly IStagedCase[] {
  const eased: handCase.IStroke["hands"] = onSides({ fingers: FINGERS.eased });
  const round = (moments: readonly string[]): readonly IAutoMovieStagingStatement[] => moments.flatMap((moment) => SIDES.map((side) =>
    promised(`the ${side} hand passes behind the hip at ${moment.split("/").at(-1)}`, here(), at(moment), { type: "distance", from: onPart("a", `${side}Hip`), to: onPart("a", `${side}Palm`), along: AXES.ahead }, { most: 0 })));
  return [
    handCase("rest-hands-behind-back-promenade", {
      back: 0.5, wears: { "chest.flexion": -4, ...shoulders({ ahead: -8 }), ...FACES.content },
      strokes: [
        { arrives: 0.45, hands: onSides({ at: BEHIND_HIP, fingers: FINGERS.eased }) },
        // The outer hand holds the wrist of the other one.
        { arrives: 0.45, lasts: 4, hands: { left: { fingers: FINGERS.eased }, right: { fingers: FINGERS.cupped } }, meets: [lies("leftHandBack", "lowerBack"), lies("rightPalm", "leftWrist")] },
        { arrives: 0.45, hands: onSides({ at: BEHIND_HIP, fingers: FINGERS.eased }) },
      ],
      also: [
        ...round(["gesture/stroke0", "gesture/stroke2"]),
        // The eyes wander to one side and to the other.
        playRows("wanders", 1.2, [[0, turned(0)], [1, turned(1)], [2, turned(-1)], [1, turned(0)]]),
      ],
    }),
    apart("rest-hands-behind-back-parade", { out: 0.15, load: 0.3, arrives: 0.35, lasts: 3, back: 0.4 }, {
      hands: eased, meets: [lies("rightHandBack", "lowerBack"), lies("leftHandBack", "rightPalm")],
    }, { passes: BEHIND_HIP, also: [worn({ "chest.flexion": -6, "head.flexion": -2, ...shoulders({ up: -3, ahead: -10 }) }, 0.65, 3, 0.7), ...round(["set/lifts", "set/returns"])] }),
  ];
}

/** The upper palm lies on the back of the lower hand. */
function clasping(): readonly IStagedCase[] {
  const clasped = (name: string, over: AutoMovieBodySide, place: handAt.IPlace, fingers: fingerBends.IFingers, [arrives, back]: readonly [number, number], wears: playRows.IShown, also: readonly IAutoMovieStagingStatement[] = []): IStagedCase => {
    const under: AutoMovieBodySide = otherOf(over);
    return handCase(`rest-clasped-hands-front-${name}`, {
      back, wears, also, strokes: [{ arrives, lasts: 3, hands: { [under]: { fingers: FINGERS.clasped, at: place }, [over]: { fingers } }, meets: [lies(`${over}Palm`, `${under}HandBack`)] }],
    });
  };
  const { Thumb: _, ...four } = FINGERS.clasped;
  const rubbed = (degrees: number): playRows.IShown => ({ "leftThumbProximal.flexion": degrees });
  return [
    clasped("formal", "right", { out: 0, up: limbs.arm(-0.73), ahead: limbs.arm(0.28), fingers: { x: -0.6, y: -0.8, z: 0.1 }, palm: AXES.back }, FINGERS.clasped, [0.6, 0.6], { "chest.flexion": -3 }),
    // Waiting for bad news: the upper thumb rubs a hundred times a minute.
    clasped("nervous", "left", { out: 0, up: limbs.arm(-0.35), ahead: limbs.arm(0.37), fingers: { x: -1, y: 0.1, z: 0.2 }, palm: { x: 0, y: -0.3, z: -1 } }, four, [0.45, 0.5], { "chest.flexion": 6, "head.flexion": 8, ...shoulders({ up: 8, ahead: 5 }), ...FACES.worried }, [
      playRows("rubs", 0.75, pulsed(rubbed(0), [rubbed(14)], { count: 5, seconds: 0.6 })),
    ]),
  ];
}

/** Seconds and legs of a stand with one foot set out. */
interface IApart {
  /** Legs by which the left foot goes out. */
  readonly out: number;

  /** Seconds in which the weight goes over the right foot, of the step, of the stand, and of the step back. */
  readonly load: number;
  readonly arrives: number;
  readonly lasts: number;
  readonly back: number;
}

/** The left foot goes out as the hands go to their places, and comes back with them. */
function apart(name: string, { out, load, arrives, lasts, back }: IApart, shown: Pick<setCase.IPosition, "hands" | "meets">, { passes, also }: { readonly passes?: handAt.IPlace; readonly also: readonly IAutoMovieStagingStatement[] }): IStagedCase {
  const over = { hips: limbs.legs({ x: -0.08 }), arms: HANGING } as const;
  const lifted = { ...over, hands: passes === undefined ? undefined : onSides({ at: passes }), feet: [footRaised("left", limbs.legs({ x: out / 2, y: 0.05 }))] } as const;
  const stand = { ...shown, hips: limbs.legs({ x: out / 2, y: -0.01 }), arms: HANGING } as const;
  const left = (x: number, span: Pick<ReturnType<typeof footing>, "from" | "to">) => FOOT_PARTS.map((part) => footing(`left${part}`, limbs.legs({ x }), { ...span, sets: null }));
  return setCase(name, {
    positions: [
      { ...over, name: "loaded", arrives: load }, { ...lifted, name: "lifts", arrives: arrives / 2 }, { ...stand, name: "stroke", arrives: arrives / 2 }, { ...stand, name: "leaves", arrives: lasts },
      { ...over, name: "released", arrives: load }, { ...lifted, name: "returns", arrives: back / 2 }, { ...over, name: "back", arrives: back / 2 }, { name: "home", arrives: 0.3, hips: {}, arms: HANGING },
    ],
    contacts: [
      ...FOOT_PARTS.map((part) => footing(`right${part}`, {}, { from: "begin", to: null, sets: null })),
      ...left(0, { from: "begin", to: "loaded" }), ...left(out, { from: "stroke", to: "released" }), ...left(0, { from: "back", to: null }),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: null }], also,
  });
}

/** Face and trunk of a stand that begins with the first position, as the act `wears`. */
function worn(wears: playRows.IShown, arrives: number, lasts: number, back: number | null): IAutoMovieStagingStatement {
  return playRows("wears", setCase.BEGIN, [[0, still(wears)], [arrives, wears], [lasts, wears], ...(back === null ? [] : [[back, still(wears)] as const])]);
}

/** The elbows stand out farther than the hands, with the fingers opposite the thumbs. */
function hipsSeen(thumbs: "back" | "ahead"): readonly IAutoMovieStagingStatement[] {
  return SIDES.flatMap((side) => [
    elbowOut(side, at("set/stroke")),
    promised(`the ${side} thumb points ${thumbs}`, here(), at("set/stroke"), { type: "distance", from: onPart("a", `${side}ThumbTip`), to: onPart("a", `${side}MiddleTip`), along: AXES.ahead }, thumbs === "back" ? { least: 0 } : { most: 0 }),
  ]);
}

function elbowOut(side: AutoMovieBodySide, when: IAutoMovieInstantReference | IAutoMovieStagingInterval, least: number = 0.05): IAutoMovieStagingStatement {
  return promised(`the ${side} elbow stands out`, here(), when, { type: "distance", from: onPart("a", `${side}Palm`), to: onPart("a", `${side}Elbow`), along: { x: outOf(side), y: 0, z: 0 } }, { least });
}

/** An end of a hand on a site of the own skin. */
function lies(end: string, on: string): IMeet {
  return [end, facing(onPart("a", on)), tilted(50)];
}

/** Neck and head to the left by a share, negative to the right. */
function turned(share: number): playRows.IShown {
  return { "neck.twist": 8 * share, "head.twist": 14 * share };
}


/** While a hand that has come once rests. */
const STANDS: IAutoMovieStagingInterval = during(at("gesture/stroke0"), at("gesture/left0"));

/** Seconds for which arms stay folded. */
const HOLD: number = 2.5;

/** Metres from the ground to the top of the workbench. */
const TOP: number = 0.92;

/** A hand beside and behind its own hip, on its way behind the back. */
const BEHIND_HIP: handAt.IPlace = { out: limbs.arm(0.43), up: limbs.arm(-0.57), ahead: limbs.arm(-0.28), fingers: { x: 0, y: -1, z: -0.2 }, palm: { x: -1, y: 0, z: 0 } };

/** The upper hand of folded arms as it comes away. */
const UNCROSSED: handAt.IPlace = { out: limbs.arm(0.17), up: limbs.arm(-0.03), ahead: limbs.arm(0.59), fingers: { x: -0.6, y: 0.2, z: 0.8 }, palm: { x: -0.4, y: -0.3, z: -0.6 } };

/** A palm that lies flat with its fingers about ahead. */
const FLAT: IAutoMovieDirections = { turnX: bounded(12), turnY: bounded(50), turnZ: bounded(12) };

/** Two palms on each other, with the fingers across. */
const CLOSED: IAutoMovieDirections = { turnX: bounded(25), turnY: OPEN, turnZ: bounded(25) };
