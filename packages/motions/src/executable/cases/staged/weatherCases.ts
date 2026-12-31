import { AutoMovieArchetypeUmbrella } from "@automovie/archetypes";
import type { IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionForce } from "../../../primitives/outside/AutoMovieMotionForce";
import { AutoMovieMotionYield } from "../../../primitives/outside/AutoMovieMotionYield";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen } from "./bodySeen";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { feltCase } from "./feltCase";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { goesAlong } from "./goesAlong";
import { handAt } from "./handAt";
import { handCase } from "./handCase";
import { inHand } from "./inHand";
import { joinedPalms } from "./joinedPalms";
import { limbs } from "./limbs";
import { partModel } from "./partModel";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { pulsed } from "./pulsed";
import { setCase } from "./setCase";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";
import { wornOn } from "./wornOn";

/**
 * People in the rain with an umbrella, in the cold, in the heat and in the wind.
 *
 * All places, degrees and seconds are chosen.
 *
 * The coat belongs to whoever plays the case, so a hand at it or at its collar goes to the skin below it.
 */
export function weatherCases(): readonly IStagedCase[] {
  return [opens(), closes(), carriedAlong(), carriedStanding(), shakes(), hugs(), warmsHands(), goesCold(), vents(), standsInWind(), goesInWind()];
}

/** The hand upright round the handle, before the belly, and before the shoulder with the canopy over the head. */
const BEFORE: handAt.IPlace = { ...limbs.reach(0.07, -0.14, 0.59), fingers: AXES.ahead, palm: AXES.right };
const ALOFT: handAt.IPlace = { ...limbs.reach(0.17, 0.03, 0.47), fingers: AXES.ahead, palm: AXES.right };
const TRAVEL: number = 0.23;

function umbrella(open: boolean): () => readonly IPlacedModel[] {
  return () => [inHand.loose(partModel("umbrella", AutoMovieArchetypeUmbrella.part({ gripDiameter: 0.032, open })))];
}

/** The right hand holds the umbrella all the time. */
function held(): readonly IAutoMovieStagingGroup[] {
  return inHand.grips("right", "umbrella", "grip", 0.016);
}

function palm(place: handAt.IPlace, arrives: number) {
  return comesTo(onPart("a", "rightPalm"), handAt("right", place), arrives);
}

/** The left hand takes the runner, moves it along the shaft and lets go of it. */
function runs(from: IAutoMovieInstantReference, turn: 0 | 180): readonly IAutoMovieStagingStatement[] {
  return [
    propAct.drives({
      id: "runs", from, arrives: 0.5, values: [[TRAVEL, 0.7]], lasts: 0.2, joint: ["umbrella", "runner"],
      join: barGrip.join("left", { on: onPart("umbrella", "runner#contact"), radius: AutoMovieArchetypeUmbrella.BUILD.runnerRadius, turn }),
    }),
    propAct.shapes("takes", from, "left", barGrip.closed(AutoMovieArchetypeUmbrella.BUILD.runnerRadius), 0.5, at("runs/end")),
    propAct.home(at("runs/end"), "left", 0.5),
  ];
}

/** The runner goes up the shaft, and the open umbrella goes over the head. */
function opens(): IStagedCase {
  return companyCase("weather-umbrella-open", {
    seconds: 5, things: umbrella(false),
    does: () => [
      ...held(), propAct.brings("comes", BEGIN, [palm(BEFORE, 0.7)], at("runs/end", 0.5)), ...runs(at("comes/brought"), 180),
      propAct.keeps("rises", at("comes/end"), palm(ALOFT, 0.8)),
      bodySeen.moved(onPart("umbrella", "grip"), "runs/contact", ["runs/contact", "runs/value0"], { most: 0.03 }),
      bodySeen.past(onPart("umbrella", "grip"), "sternum", AXES.up, "rises/arrival", { least: 0 }),
    ],
  });
}

/** The runner comes down again, and the furled umbrella sinks. */
function closes(): IStagedCase {
  return companyCase("weather-umbrella-close", {
    seconds: 5, things: umbrella(true),
    does: () => [
      ...held(), propAct.brings("comes", BEGIN, [palm(BEFORE, 0.7)], at("runs/end", 0.5)), ...runs(at("comes/brought"), 0),
      propAct.home(at("comes/end"), "right", 0.8),
      bodySeen.past("sternum", onPart("umbrella", "grip"), AXES.up, "right hand goes home/arrival0", { least: 0 }),
    ],
  });
}

/** An open umbrella that leans into rain from ahead on a walk of 2.75 m. */
function carriedAlong(): IStagedCase {
  const walk = { step: 0.55, steps: 6, seconds: 0.55 } as const;
  return companyCase("weather-umbrella-walk", {
    seconds: goesAlong.lasts(walk) + 0.5, persons: [{ id: "a", moves: true }], things: umbrella(true),
    does: () => [
      ...held(), goesAlong({ id: "walk", from: STAGE_START, carries: ["umbrella"], ...walk }),
      // The shaft leans by 15 degrees, and so do the fingers that are square to it.
      propAct.keeps("covers", STAGE_START, palm({ ...ALOFT, fingers: { x: 0, y: -0.26, z: 0.97 } }, 0.5)),
      bodySeen.past(onPart("umbrella", "canopy"), "crown", AXES.up, ["covers/arrival", "walk/end"], { least: limbs.metre(0.1) }),
      bodySeen.moved("sternum", "covers/arrival", "walk/end", { least: limbs.leg(2.151) }, AXES.ahead),
    ],
  });
}

/** Rain from the left and ahead. */
function carriedStanding(): IStagedCase {
  return companyCase("weather-umbrella-stand", {
    seconds: 3, things: umbrella(true),
    does: () => [
      ...held(), propAct.keeps("covers", STAGE_START, palm({ ...ALOFT, fingers: { x: 0.05, y: -0.16, z: 0.97 }, palm: { x: -0.91, y: 0.28, z: -0.05 } }, 0.5)),
      bodySeen.past(onPart("umbrella", "canopy"), "crown", AXES.up, ["covers/arrival", null], { least: limbs.metre(0.1) }),
      bodySeen.past(onPart("umbrella", "canopy"), onPart("umbrella", "grip"), AXES.left, "covers/arrival", { least: 0.1 }),
    ],
  });
}

/** The furled umbrella hangs with its tip down and is jerked up three times. */
function shakes(): IStagedCase {
  const [count, cycle] = [3, 0.4];
  const low = (up: number): handAt.IPlace => ({ ...limbs.reach(0.45, -0.38 + up, 0.56), fingers: { x: 0.1, y: -0.35, z: 0.93 }, palm: { x: -0.2, y: -0.93, z: -0.33 } });
  return companyCase("weather-umbrella-shake", {
    seconds: 3.6, things: umbrella(false),
    does: () => [
      ...held(),
      propAct.passes("shakes", BEGIN, [palm(low(0), 0.8), ...Array.from({ length: count }).flatMap(() => [palm(low(0.1), cycle * 0.4), palm(low(0), cycle * 0.6)])]),
      propAct.home(at("shakes/end"), "right", 0.8),
      ...Array.from({ length: count }, (_, n) => bodySeen.moved(onPart("umbrella", "grip"), `shakes/arrival${2 * n}`, `shakes/arrival${2 * n + 1}`, { least: 0.03 }, AXES.up)),
    ],
  });
}

const HUNCHED: playRows.IShown = { "chest.flexion": 10, "neck.flexion": 6, "head.flexion": 8, ...FACES.strained };

/** Nine quick turns of the trunk to and fro. */
function shivers(id: string, start: number, seconds: number): IAutoMovieStagingGroup {
  return playRows(id, start, pulsed({ "spine.twist": 0 }, [{ "spine.twist": 2 }, { "spine.twist": -2 }], { count: 9, seconds: seconds / 9 }));
}

function hugs(): IStagedCase {
  return feltCase("weather-cold-hug", {
    approach: 0.7, lasts: 8, recover: 0.6, wears: HUNCHED, touches: ARMS_CROSSED, fingers: { left: FINGERS.eased, right: FINGERS.eased },
    also: [shivers("shivers", 1.8, 0.75), shivers("shivers again", 4.4, 1), shivers("shivers still", 7, 0.8)],
  });
}

/** The palms rub each other and then take the breath of the mouth between them. */
function warmsHands(): IStagedCase {
  const [strokes, rub, breaths] = [6, 1.4, 2];
  const place: handAt.IPlace = { out: limbs.arm(0.02), up: 0, ahead: limbs.arm(0.47), fingers: { x: 0, y: 0.6, z: 0.8 }, palm: AXES.right };
  const rubbed = (z: number, arrives: number, lasts?: number): handCase.IStroke => ({
    arrives, ...(lasts === undefined ? {} : { lasts }), hands: { left: { fingers: FINGERS.flat, at: place }, right: { fingers: FINGERS.flat } },
    meets: [["rightPalm", facing(shifted(onPart("a", "leftPalm"), { z })), tilted(15)]],
  });
  const each: number = rub / strokes / 2;
  const mouth = joinedPalms(FINGERS.cupped, { from: "head", ...limbs.reach(0.03, -0.07, 0.35), fingers: { x: 0, y: 0.95, z: 0.3 }, palm: AXES.right });
  const blows: number = 0.3 + 0.6 + rub + 0.5;
  return handCase("weather-cold-hands", {
    strokes: [
      rubbed(-0.025, 0.6), ...Array.from({ length: strokes }).flatMap(() => [rubbed(0.025, each), rubbed(-0.025, each)]), { ...mouth, arrives: 0.5, lasts: breaths * 2 }, rubbed(0, 0.5, 1),
    ],
    also: [
      playRows("blows", blows, [[0, still(FACES.blowing)], ...Array.from({ length: breaths }).flatMap((): readonly playRows.IRow[] => [[0.7, still(FACES.blowing)], [0.2, FACES.blowing], [0.8, FACES.blowing], [0.3, still(FACES.blowing)]])]),
      shivers("shivers", blows + breaths * 2, 0.8),
      bodySeen.apart("leftPalm", "mouth", `gesture/stroke${2 * strokes + 1}`, { most: limbs.arm(0.35) }),
    ],
  });
}

/** Crossed arms and a hunched back on a walk of 6.7 m. */
function goesCold(): IStagedCase {
  const walk = { step: 0.56, steps: 13, seconds: 0.5 } as const;
  const seconds: number = goesAlong.lasts(walk) + 0.5;
  const shown = feltCase("weather-cold-walk", {
    approach: 0.7, lasts: seconds - 2, recover: 0.6, wears: HUNCHED, touches: ARMS_CROSSED,
    also: [shivers("shivers", 1.8, 0.75), shivers("shivers again", 4.4, 1), bodySeen.moved("sternum", "touch0/contact", "walk/end", { least: limbs.leg(6.452) }, AXES.ahead)],
  });
  return {
    name: shown.name,
    stage: (person) => {
      const { statements, ...stage } = shown.stage(person);
      return { ...stage, statements: statements.map((statement) => (statement.id === "a stands" ? goesAlong({ id: "walk", from: STAGE_START, ...walk }) : statement)) };
    },
  };
}

/** A finger holds the collar off the breastbone and pumps it. */
function vents(): IStagedCase {
  const [pull, cycle] = [0.05, 0.35];
  const off = (y: number, arrives: number) => propAct.comes(onPart("a", "rightIndexPad"), facing(shifted(onPart("a", "sternum"), { y })), arrives, propAct.nearly(50));
  const hot: playRows.IShown = { ...FACES.blowing, "head.flexion": -8 };
  return companyCase("weather-vent-collar", {
    seconds: 3.2,
    does: () => [
      propAct.shapes("hooks", BEGIN, "right", FINGERS.pinched, 0.4, 3 * cycle),
      propAct.passes("pumps", BEGIN, [off(0.004, 0.4), ...[1, 2, 3].flatMap(() => [off(pull, cycle / 2), off(0.004, cycle / 2)])]),
      playRows.once("blows", 0.3, hot, [0.4, 3 * cycle, 0.5]),
      propAct.home(at("pumps/end"), "right", 0.5),
    ],
  });
}

/** A gust on top of the wind, to which the trunk gives way by some degrees, the chest a little after the spine, for 1.3 s. */
function gust(from: number, axis: "flexion" | "abduction", degrees: number): IAutoMovieStagingGroup {
  return AutoMovieMotionYield.give({
    id: "gust", location: here(), from: at(STAGE_START.id, from), rises: 0.25, holds: 0.55, returns: 0.5,
    on: ["spine", "chest"].map((of, index) => ({ type: "coordinate", coordinate: { body: "a", of, axis }, factor: degrees / 2, delay: 0.05 * index })),
  });
}

/** Air of 15 degrees that streams past bodies all the time, with 8 metres in a second. */
function wind(bodies: readonly string[], flow: IAutoMovieVector3): IAutoMovieStagingGroup {
  return AutoMovieMotionForce.immerse({ id: "wind", location: here(), from: STAGE_START, fluid: { on: { bodies }, surface: GROUND_TOP, bounded: false, density: 1.225, viscosity: 1.8e-5, flow }, lasts: null });
}

/** The wind comes from ahead, and the body leans into it. The gust drives the right foot back. */
function standsInWind(): IStagedCase {
  const back: number = -0.323;
  const holds = { arms: [15, 15], hands: { left: { fingers: FINGERS.fist } }, meets: [["leftPalm", facing(shifted(onPart("a", "sternum"), { y: 0.03 })), tilted(45)]] } as const;
  const leans = { ...holds, hips: limbs.legs({ z: -0.02 }), chest: limbs.legs({ z: 0.08 }) } as const;
  const braced = { ...holds, hips: limbs.legs({ y: -0.075, z: back / 2 + 0.054 }), chest: limbs.legs({ z: back / 2 + 0.215 }) } as const;
  const face: playRows.IShown = { ...FACES.strained, "neck.flexion": 8, "head.flexion": 8, "head.twist": -16 };
  return setCase("weather-wind-stand", {
    positions: [
      { ...leans, name: "leans", arrives: 0.6 }, { ...leans, name: "gust", arrives: 0.5 }, { ...braced, name: "drives", arrives: 0.18, feet: [footRaised("right", limbs.legs({ y: 0.054, z: back / 2 }))] },
      { ...braced, name: "braced", arrives: 0.17 }, { ...braced, name: "bears", arrives: 0.5 }, { ...braced, name: "eased", arrives: 0.5 }, { ...braced, name: "kept", arrives: 1.2 },
    ],
    contacts: [
      ...["leftHeel", "leftToePads"].map((part) => footing(part, {}, { from: "begin", to: null, sets: null })), ...["rightHeel", "rightToePads"].map((part) => footing(part, {}, { from: "begin", to: "gust", sets: null })),
      ...["rightHeel", "rightToePads"].map((part) => footing(part, limbs.legs({ z: back }), { from: "braced", to: null, sets: null })),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "gust" }, { bodies: ["a"], from: "bears", to: null }],
    also: [
      wind(["a"], { ...ORIGIN, z: -8 }), gust(1.4, "flexion", -8),
      // It presses until the trunk comes back.
      AutoMovieMotionForce.push({ id: "gust presses", location: here(), from: at(STAGE_START.id, 1.4), at: onPart("a", "sternum"), in: { type: "world" }, force: { ...ORIGIN, z: -40 }, lasts: 0.8 }),
      playRows("turns away", 0.3, [[0, still(face)], [0.6, face], [3.4, face]]),
      bodySeen.past("sternum", onPart("a"), AXES.ahead, ["set/leans", "set/gust"], { least: limbs.leg(0.05) }),
    ],
  });
}

/** The wind comes from the left, against which the body leans while a hand keeps the hat on. */
function goesInWind(): IStagedCase {
  const walk = { step: 0.56, steps: 13, seconds: 0.55 } as const;
  const face: playRows.IShown = { ...FACES.strained, "chest.abduction": -5, "head.twist": -14, "head.flexion": 6 };
  const seconds: number = goesAlong.lasts(walk) + 0.5;
  return companyCase("weather-wind-walk", {
    seconds, persons: [{ id: "a", moves: true }],
    things: () => [inHand.placed(wornOn.brimHat())],
    does: () => [
      wornOn.wears("hat", wornOn.crown()), wind(["a", "hat"], { ...ORIGIN, x: -8 }),
      goesAlong({ id: "walk", from: STAGE_START, ...walk }), gust(2.4, "abduction", 8),
      propAct.shapes("spreads", STAGE_START, "right", FINGERS.cupped, 0.6, null),
      propAct.keeps("keeps the hat", STAGE_START, propAct.comes(onPart("a", "rightPalm"), facing(onPart("hat", "crownTop")), 0.7, propAct.nearly(20))),
      playRows("leans", 0, [[0, still(face)], [0.7, face], [seconds - 0.8, face]]),
      bodySeen.moved("sternum", "keeps the hat/arrival", "walk/end", { least: limbs.leg(6.452) }, AXES.ahead),
    ],
  });
}

/** Each palm on the outside of the other upper arm. */
const ARMS_CROSSED: NonNullable<feltCase.IFelt["touches"]> = [
  ["leftPalm", "rightUpperArmOuter", 45], ["rightPalm", "leftUpperArmOuter", 45],
];
