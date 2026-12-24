import { AutoMovieArchetypeWall } from "@automovie/archetypes";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AXES } from "./AXES";
import { BREATH_FACES } from "./BREATH_FACES";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { goesOn } from "./goesOn";
import { idleCase } from "./idleCase";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { pair } from "../../../internal/expression/pair";
import type { playRows } from "./playRows";
import { tableAt } from "./tableAt";
import { tilted } from "../../../internal/whole-body/tilted";
import { shoulders } from "../../../internal/expression/shoulders";

const { beats, clasped, CROSSED, KEPT, lies, stir } = idleCase;
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Moods of somebody who stands and waits, who is cold, and who leans on a wall or a counter.
 *
 * All sizes, degrees and seconds are chosen.
 */
export function idleCases(): readonly IStagedCase[] {
  return [...moods(), ...cold(), ...leaning()];
}

/** Heavy lids and a slack mouth. */
const DULL: playRows.IShown = pair({ eyeDroop: 0.45, mouthPress: 0.2, browOuterUp: 0.1 });

function moods(): readonly IStagedCase[] {
  const { Thumb: _, ...four } = FINGERS.clasped;
  const down: playRows.IShown = { "neck.flexion": 0, "neck.twist": 0, "head.flexion": 0, "head.twist": 0 };
  const watch: playRows.IShown = { "neck.flexion": 8, "neck.twist": 5, "head.flexion": 10, "head.twist": 8 };
  const turned = (neck: number, head: number): playRows.IShown => ({ "neck.twist": neck, "head.twist": head });
  const bored = {
    settles: 0.7, leaves: 0.6, pose: { hips: limbs.legs({ x: 0.05 }), chest: limbs.legs({ x: 0.02 }) },
    plays: [
      { id: "rests", rest: { "neck.flexion": 4, "head.abduction": -6, ...DULL } }, { id: "wanders", rest: turned(0, 0), stirs: stir(turned(0, 0), turned(-10, -14), [0.8, 0.8, 0.4, 0.8]) },
      { id: "sighs", rest: lifted(6, 0), stirs: stir(lifted(6, 0), lifted(2, 8), [2.6, 0.8, 0.2, 0.9]) },
    ],
  } as const satisfies idleCase.IIdle;
  const ready = onSides({ fingers: FINGERS.eased, at: { out: limbs.arm(0.31), up: limbs.arm(-0.17), ahead: limbs.arm(0.56), fingers: { x: -0.2, y: 0.3, z: 1 }, palm: { x: -1, y: -0.3, z: 0 } } });
  /** Heavy breaths, 26 in a minute, over a back that hangs. */
  const exhausted = (name: string, lasts: number, count: number): IStagedCase => idleCase(`idle-standing-${name}`, {
    settles: 0.7, leaves: 0.6, lasts, pose: { hips: limbs.legs({ z: -0.05 }), chest: limbs.legs({ z: 0.02 }), arms: [16, 5] },
    plays: [
      { id: "rests", rest: { "neck.flexion": 10, "head.flexion": 8, ...FACES.panting } },
      { id: "breathes", rest: lifted(16, 0), stirs: beats(lifted(16, 0), lifted(11, 8), { after: 0, count, seconds: 60 / 26 }) },
    ],
    also: [seen.bent("head", "set/settled", 5, 11), seen.moved("crown", "set/begin", "set/settled", { most: limbs.leg(-0.011) }, seen.UP)],
  });
  return [
    idleCase("idle-standing-neutral", { also: SIDES.map((side) => seen.moved(`${side}Sole`, "set/begin", "set/home", { most: limbs.leg(0.002) })) }),
    // Two nods in answer.
    idleCase("idle-standing-listening", {
      plays: [
        { id: "rests", rest: { "chest.flexion": 4, "head.abduction": 5, ...FACES.listening } },
        { id: "nods", rest: { "head.flexion": 0 }, stirs: [1.2, 1.4].flatMap((after) => stir({ "head.flexion": 0 }, { "head.flexion": 7 }, [after, 0.2, 0.05, 0.3])) },
      ],
      also: [seen.bent("head", "nods/key3", 4, 9), seen.bent("head", "nods/key7", 4, 9)],
    }),
    // The weight goes over the left foot and comes back, and then a look at the wrist.
    idleCase("idle-standing-waiting", {
      moves: [
        { name: "stands", arrives: 0.3 }, { name: "shifted", arrives: 0.5, hips: limbs.legs({ x: 0.05 }) }, { name: "shifts", arrives: 0.6, hips: limbs.legs({ x: 0.05 }) }, { name: "back", arrives: 0.5 },
        ...(["watched", "watches"] as const).map((name): idleCase.IMove => ({
          name, arrives: name === "watched" ? 0.5 : 0.7, hands: { left: { fingers: FINGERS.eased, at: { out: limbs.arm(-0.03), up: limbs.arm(-0.09), ahead: limbs.arm(0.52), fingers: { x: -1, y: 0, z: 0.2 }, palm: AXES.down } } },
        })),
        { name: "lowered", arrives: 0.5 },
      ],
      plays: [{ id: "looks", rest: down, stirs: stir(down, watch, [1.9, 0.5, 0.7, 0.5]) }],
      also: [seen.moved(onPart("a"), "set/stands", "set/shifted", { least: limbs.leg(0.022) }, seen.LEFT), seen.past("leftWrist", onPart("a"), seen.UP, ["set/watched", "set/watches"], { least: limbs.arm(0.09) }), seen.bent("head", "looks/key3", 6, 13)],
    }),
    // Folded arms, and the toes of one foot tap over a heel that stays.
    idleCase("idle-standing-impatient", {
      pose: { hips: limbs.legs({ x: 0.05 }), ...CROSSED }, legs: { sides: ["right"], through: [], on: [footing("rightHeel", {}, { from: "still", to: "home", sets: null })] },
      plays: [{ id: "rests", rest: FACES.impatient }, { id: "taps", rest: { "rightFoot.flexion": 0 }, stirs: beats({ "rightFoot.flexion": 0 }, { "rightFoot.flexion": 14 }, { after: 0.4, count: 8, seconds: 0.5 }) }],
      also: folded(),
    }),
    // The palms on the hips, and one long breath.
    idleCase("idle-standing-impatient-sigh", {
      pose: { hands: onSides({ fingers: FINGERS.eased }), meets: SIDES.map((side) => lies(`${side}Palm`, `${side}Hip`)) },
      plays: [{ id: "rests", rest: FACES.impatient }, { id: "sighs", rest: lifted(0, 0), stirs: stir(lifted(0, 0), lifted(-4, 8), [1.5, 0.8, 0.2, 0.9]) }],
      also: SIDES.map((side) => seen.apart(`${side}Palm`, `${side}Hip`, ["set/settled", "set/kept"], { most: limbs.arm(0.051) })),
    }),
    // A thumb that beats 105 times in a minute, glances to both sides and a shift of the weight.
    idleCase("idle-standing-nervous", {
      settles: 0.4, leaves: 0.4, pose: clasped(limbs.arm(-0.03), limbs.arm(0.42), four),
      moves: [{ name: "stands", arrives: 2.6 }, { name: "shifted", arrives: 0.4, hips: limbs.legs({ x: 0.04 }) }, { name: "shifts", arrives: 0.3, hips: limbs.legs({ x: 0.04 }) }, { name: "back", arrives: 0.4 }],
      plays: [
        { id: "rests", rest: { "chest.flexion": 4, ...shoulders({ up: 6 }), ...FACES.worried } }, { id: "darts", rest: turned(0, 0), stirs: [...stir(turned(0, 0), turned(10, 16), [0.8, 0.2, 0.3, 0.2]), ...stir(turned(0, 0), turned(-10, -16), [0.9, 0.2, 0.3, 0.2])] },
        { id: "fidgets", rest: { "rightThumbProximal.flexion": 14 }, stirs: beats({ "rightThumbProximal.flexion": 14 }, { "rightThumbProximal.flexion": 28 }, { after: 0, count: 9, seconds: 60 / 105 }) },
      ],
      also: [seen.apart("leftPalm", "rightPalm", ["set/settled", "set/kept"], { most: limbs.arm(0.206) }), seen.bent("rightThumbProximal", "fidgets/key2", 20, 32)],
    }),
    idleCase("idle-standing-bored", { ...bored, also: [seen.moved(onPart("a"), "set/begin", "set/settled", { least: limbs.leg(0.022) }, seen.LEFT)] }),
    // The arm that points leaves the rest of the wait as it is.
    idleCase("idle-standing-overlaid", {
      ...bored,
      moves: [
        { name: "waits", arrives: 1 },
        ...(["points", "pointed"] as const).map((name): idleCase.IMove => ({ name, arrives: 0.8, hands: { right: { fingers: FINGERS.one, at: { surface: "IndexTip", out: limbs.arm(0.21), up: limbs.arm(0.21), ahead: limbs.arm(1.04), fingers: AXES.ahead, palm: AXES.down } } } })),
        { name: "lowered", arrives: 0.8 },
      ],
      also: [seen.past("rightIndexTip", "sternum", seen.AHEAD, ["set/points", "set/pointed"], { least: limbs.arm(0.52) })],
    }),
    idleCase("idle-standing-confident", { plays: [{ id: "rests", rest: { "chest.flexion": -6, "head.flexion": -3, ...shoulders({ up: -2, ahead: -8 }), ...FACES.smirk } }], also: [seen.bent("chest", "set/settled", -9, -3)] }),
    exhausted("exhausted", 6, 2), exhausted("exhausted-long", 12, 4),
    // Low on both feet with the hands before the body, and a look to either side.
    idleCase("idle-standing-alert", {
      settles: 0.4, leaves: 0.4, pose: { hips: limbs.legs({ y: -0.03, z: -0.07 }), chest: limbs.legs({ z: 0.02 }), hands: ready },
      plays: [{ id: "rests", rest: FACES.alert }, { id: "scans", rest: turned(0, 0), stirs: [...stir(turned(0, 0), turned(16, 22), [0.6, 0.2, 0.6, 0.25]), ...stir(turned(0, 0), turned(-16, -22), [0.7, 0.2, 0.6, 0.25])] }],
      also: [seen.moved(onPart("a"), "set/begin", "set/settled", { most: limbs.leg(-0.011) }, seen.UP), ...SIDES.map((side) => seen.past(`${side}Palm`, "sternum", seen.AHEAD, ["set/settled", "set/kept"], { least: limbs.arm(0.09) }))],
    }),
    // The arms are crossed, and one shiver goes through the back.
    idleCase("idle-standing-cold", { pose: CROSSED, plays: [huddled(6), shivers(10, 1.5, [1.5])], also: folded() }),
  ];
}

function cold(): readonly IStagedCase[] {
  const [slides, thrice] = [0.2, [1, 2, 3]] as const;
  /** Three times both palms go down to the elbows and up again. */
  const rubs = (round: string, after: number): readonly idleCase.IMove[] => [
    { name: `holds${round}`, arrives: after },
    ...thrice.flatMap((n): readonly idleCase.IMove[] => [
      { name: `down${n}${round}`, arrives: slides, meets: [lies("leftPalm", "rightElbow", 70), lies("rightPalm", "leftElbow", 70)] }, { name: `up${n}${round}`, arrives: slides },
    ]),
  ];
  const frozen = { settles: 0.4, leaves: 0.4, pose: CROSSED } as const;
  const rubbed = (round: string) => [seen.apart("leftPalm", "rightElbow", `set/down1${round}`, { most: limbs.arm(0.103) }), ...folded(`set/up3${round}`)];
  const chilly = { hands: onSides({ fingers: FINGERS.eased }), meets: SIDES.map((side) => lies(`${side}Palm`, `${side}PocketFront`)) } as const;
  return [
    idleCase("idle-cold-chilly", { pose: chilly, plays: [huddled(0), shivers(6, 1, [1.5])], also: SIDES.map((side) => seen.apart(`${side}Palm`, `${side}PocketFront`, ["set/settled", "set/kept"], { most: limbs.arm(0.051) })) }),
    idleCase("idle-cold-shivering", { pose: CROSSED, plays: [huddled(6), shivers(10, 1.5, [0.8, 1.2])], also: folded() }),
    idleCase("idle-cold-freezing", { ...frozen, moves: rubs("", 1.8), plays: [huddled(6), shivers(10, 2, [0.4, 2.2])], also: rubbed("") }),
    // The same twice over.
    idleCase("idle-cold-long", { ...frozen, lasts: 12, moves: [...rubs("", 1.8), ...rubs(" again", 4.4)], plays: [huddled(6), shivers(10, 2, [0.4, 2.2, 1, 2.2])], also: [...rubbed(""), ...rubbed(" again")] }),
  ];
}

/** Degrees of the chest ahead and of the shoulders up. */
function lifted(chest: number, up: number): playRows.IShown {
  return { "chest.flexion": chest, ...shoulders({ up }) };
}

function huddled(head: number): idleCase.IPlay {
  return { id: "rests", rest: { "neck.flexion": 5, "head.flexion": head, ...shoulders({ up: 14, ahead: 8 }), ...BREATH_FACES.freezing } };
}

/** The back trembles nine times in a second, some seconds after the attitude or the shiver before. */
function shivers(bow: number, by: number, afters: readonly number[]): idleCase.IPlay {
  const rest: playRows.IShown = { "chest.flexion": bow };
  return { id: "shivers", rest, stirs: afters.flatMap((after) => beats(rest, { "chest.flexion": bow + by }, { after, count: 9, seconds: 1 / 9 })) };
}

function folded(when: seen.IWhen = ["set/settled", "set/kept"]) {
  return [seen.apart("leftPalm", "rightUpperArmOuter", when, { most: limbs.arm(0.051) }), seen.apart("rightPalm", "leftUpperArmOuter", when, { most: limbs.arm(0.051) })];
}

/** The feet stay where they stood unless one of them goes to the wall, and the wall or the counter bears the rest. */
function leaning(): readonly IStagedCase[] {
  const span = { settles: 0.9, leaves: 0.9, lasts: 6.8 } as const;
  const upright: idleCase.IIdle["balanced"] = [{ bodies: ["a"], from: "begin", to: "still" }, { bodies: ["a"], from: "home", to: null }];
  const back = { hips: limbs.legs({ y: -0.01, z: -0.13 }), chest: limbs.legs({ z: -0.16 }), ...CROSSED } as const;
  const leansOn = (on: string, site: string, part: string, degrees: number = 40) => ({ a: onPart(on, site), b: onPart("a", part), hold: { ...tilted(degrees), x: OPEN, y: ZERO, z: OPEN }, ...KEPT });
  const behind = (): readonly IPlacedModel[] => [wall({ x: 0, z: -0.25 - THICK / 2 })];
  const passes = footRaised("right", limbs.legs({ y: 0.33, z: -0.09 }));
  return [
    idleCase("idle-leaning-back", { ...span, balanced: upright, beside: behind, pose: back, bears: [leansOn("wall", "face", "upperBack")], also: folded() }),
    // The right sole comes up on the wall behind.
    idleCase("idle-leaning-foot-on-wall", {
      ...span, balanced: upright, beside: behind, pose: { ...back, hips: limbs.legs({ x: 0.04, y: -0.01, z: -0.13 }), chest: limbs.legs({ x: 0.03, z: -0.16 }) }, bears: [leansOn("wall", "face", "upperBack")],
      legs: {
        sides: ["right"], through: [passes],
        // The face looks ahead, so its +Z points down from half its height.
        on: [{ a: shifted(shifted(onPart("wall", "face"), { z: TALL / 2 }), limbs.legs({ x: -0.11, z: -0.46 })), b: onPart("a", "rightSole"), hold: tilted(30), ...KEPT }],
      },
      also: [seen.moved("rightSole", "set/begin", "set/settled", { least: limbs.leg(0.38) }, seen.UP), seen.moved("leftSole", "set/begin", "set/kept", { most: limbs.leg(0.002) })],
    }),
    // The left arm on a wall at that side, the other hand in its pocket.
    idleCase("idle-leaning-shoulder", {
      ...span, balanced: upright, beside: () => [wall({ x: 0.4 + THICK / 2, z: 0 }, -90)], pose: { hips: limbs.legs({ x: 0.13, y: -0.01 }), chest: limbs.legs({ x: 0.19 }), hands: { right: { fingers: FINGERS.eased } }, meets: [lies("rightPalm", "rightPocketFront")] },
      bears: [leansOn("wall", "face", "leftUpperArmOuter")], also: [seen.moved("sternum", "set/begin", "set/settled", { least: limbs.leg(0.05) }, seen.LEFT), seen.apart("rightPalm", "rightPocketFront", ["set/settled", "set/kept"], { most: limbs.arm(0.051) })],
    }),
    // Both forearms on a counter.
    goesOn("idle-leaning-forearms", idleCase("idle-leaning-forearms", {
      ...span, balanced: upright, pose: { hips: limbs.legs({ y: -0.02, z: -0.18 }), chest: limbs.legs({ z: 0.09 }), hands: onSides({ fingers: FINGERS.eased }) }, plays: [{ id: "bows", rest: { "spine.flexion": 12, "chest.flexion": 12, "head.flexion": -14 } }],
      bears: SIDES.map((side) => ({ a: tableAt.spot({ x: side === "left" ? 0.18 : -0.18, z: -0.1 }, 0, "counter"), b: onPart("a", `${side}Forearm`), hold: tilted(70), ...KEPT })),
      also: [seen.moved("sternum", "set/begin", "set/settled", { least: limbs.leg(0.11) }, seen.AHEAD)],
    }), { seconds: 0, boxes: [tableAt({ x: 0, y: 1.02, z: 0.5 }, { id: "counter", x: 0.6, z: 0.15 })], does: () => [] }),
  ];
}

const TALL: number = 2.4;
const THICK: number = 0.12;

function wall({ x, z }: { readonly x: number; readonly z: number }, facing: number = 0): IPlacedModel {
  return placeModel({ declaration: AutoMovieArchetypeWall.create({ location: here(), id: "wall", kind: "full", height: TALL, length: 1.6, thickness: THICK, mass: 200 }), at: { x, y: 0, z }, facing, fixed: true });
}
