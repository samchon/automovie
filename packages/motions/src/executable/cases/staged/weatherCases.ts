import { AutoMovieArchetypeHat, AutoMovieArchetypeUmbrella } from "@automovie/archetypes";
import type { IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { AutoMovieMotionForce } from "../../../primitives/outside/AutoMovieMotionForce";
import { AXES } from "./AXES";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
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
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { pulsed } from "./pulsed";
import { setCase } from "./setCase";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * People in the rain with an umbrella, in the cold, in the heat and in the wind.
 *
 * All places, degrees, newtons and seconds are chosen.
 *
 * @todo The coat and the cloth of the collar wait for woven matter, so a hand takes the place of each on the skin.
 */
export function weatherCases(): readonly IStagedCase[] {
  return [opens(), closes(), carriedAlong(), carriedStanding(), shakes(), hugs(), warmsHands(), goesCold(), vents(), standsInWind(), goesInWind()];
}

/** The hand upright round the handle, before the belly, and before the shoulder with the canopy over the head. */
const BEFORE: handAt.IPlace = { out: limbs.arm(0.07), up: limbs.arm(-0.14), ahead: limbs.arm(0.59), fingers: AXES.ahead, palm: AXES.right };
const ALOFT: handAt.IPlace = { out: limbs.arm(0.17), up: limbs.arm(0.03), ahead: limbs.arm(0.47), fingers: AXES.ahead, palm: AXES.right };
const TRAVEL: number = 0.23;

function umbrella(open: boolean): () => readonly IPlacedModel[] {
  return () => [inHand.placed(placeModel({ declaration: AutoMovieArchetypeUmbrella.create({ location: here(), id: "umbrella", gripDiameter: 0.032, open }, 1), at: { x: 0, y: 0, z: 0 } }))];
}

/** The right hand holds the umbrella all the time. */
function held(): readonly IAutoMovieStagingGroup[] {
  return [inHand.round("right", "umbrella", "grip", 0.016), propAct.shapes("closed", STAGE_START, "right", FINGERS.gripped, 0.2, null)];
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
    propAct.shapes("takes", from, "left", FINGERS.gripped, 0.5, at("runs/end")),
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
      seen.moved(onPart("umbrella", "grip"), "runs/contact", ["runs/contact", "runs/value0"], { most: 0.03 }),
      seen.past(onPart("umbrella", "grip"), "sternum", seen.UP, "rises/arrival", { least: 0 }),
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
      seen.past("sternum", onPart("umbrella", "grip"), seen.UP, "right hand goes home/arrival0", { least: 0 }),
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
      seen.past(onPart("umbrella", "canopy"), "crown", seen.UP, ["covers/arrival", "walk/end"], { least: 0.1 }),
      seen.moved("sternum", "covers/arrival", "walk/end", { least: 2 }, seen.AHEAD),
    ],
  });
}

/** Rain from the left and ahead. */
function carriedStanding(): IStagedCase {
  return companyCase("weather-umbrella-stand", {
    seconds: 3, things: umbrella(true),
    does: () => [
      ...held(), propAct.keeps("covers", STAGE_START, palm({ ...ALOFT, fingers: { x: 0.05, y: -0.16, z: 0.97 }, palm: { x: -0.91, y: 0.28, z: -0.05 } }, 0.5)),
      seen.past(onPart("umbrella", "canopy"), "crown", seen.UP, ["covers/arrival", "covers/end"], { least: 0.1 }),
      seen.past(onPart("umbrella", "canopy"), onPart("umbrella", "grip"), seen.LEFT, "covers/arrival", { least: 0.1 }),
    ],
  });
}

/** The furled umbrella hangs with its tip down and is jerked up three times. */
function shakes(): IStagedCase {
  const [count, cycle] = [3, 0.4];
  const low = (up: number): handAt.IPlace => ({ out: limbs.arm(0.45), up: limbs.arm(-0.38 + up), ahead: limbs.arm(0.56), fingers: { x: 0.1, y: -0.35, z: 0.93 }, palm: { x: -0.2, y: -0.93, z: -0.33 } });
  return companyCase("weather-umbrella-shake", {
    seconds: 3.6, things: umbrella(false),
    does: () => [
      ...held(),
      propAct.passes("shakes", BEGIN, [palm(low(0), 0.8), ...Array.from({ length: count }).flatMap(() => [palm(low(0.1), cycle * 0.4), palm(low(0), cycle * 0.6)])]),
      propAct.home(at("shakes/end"), "right", 0.8),
      ...Array.from({ length: count }, (_, n) => seen.moved(onPart("umbrella", "grip"), `shakes/arrival${2 * n}`, `shakes/arrival${2 * n + 1}`, { least: 0.03 }, seen.UP)),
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
  const mouth = joinedPalms(FINGERS.cupped, { from: "head", out: limbs.arm(0.03), up: limbs.arm(-0.07), ahead: limbs.arm(0.35), fingers: { x: 0, y: 0.95, z: 0.3 }, palm: AXES.right });
  const blows: number = 0.3 + 0.6 + rub + 0.5;
  return handCase("weather-cold-hands", {
    strokes: [
      rubbed(-0.025, 0.6), ...Array.from({ length: strokes }).flatMap(() => [rubbed(0.025, each), rubbed(-0.025, each)]), { ...mouth, arrives: 0.5, lasts: breaths * 2 }, rubbed(0, 0.5, 1),
    ],
    also: [
      playRows("blows", blows, [[0, still(FACES.blowing)], ...Array.from({ length: breaths }).flatMap((): readonly playRows.IRow[] => [[0.7, still(FACES.blowing)], [0.2, FACES.blowing], [0.8, FACES.blowing], [0.3, still(FACES.blowing)]])]),
      shivers("shivers", blows + breaths * 2, 0.8),
      seen.apart("leftPalm", "mouth", `gesture/stroke${2 * strokes + 1}`, { most: limbs.arm(0.35) }),
    ],
  });
}

/** Crossed arms and a hunched back on a walk of 6.7 m. */
function goesCold(): IStagedCase {
  const walk = { step: 0.56, steps: 13, seconds: 0.5 } as const;
  const seconds: number = goesAlong.lasts(walk) + 0.5;
  const shown = feltCase("weather-cold-walk", {
    approach: 0.7, lasts: seconds - 2, recover: 0.6, wears: HUNCHED, touches: ARMS_CROSSED,
    also: [shivers("shivers", 1.8, 0.75), shivers("shivers again", 4.4, 1), seen.moved("sternum", "touch0/contact", "walk/end", { least: 6 }, seen.AHEAD)],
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
      playRows("blows", 0.3, [[0, still(hot)], [0.4, hot], [3 * cycle, hot], [0.5, still(hot)]]),
      propAct.home(at("pumps/end"), "right", 0.5),
      ...[1, 3, 5].map((n) => seen.apart("rightIndexPad", "sternum", `pumps/arrival${n}`, { least: pull - 0.01, most: pull + 0.01 })),
    ],
  });
}

/** A gust that comes on top of the wind, grows, stays and dies down, for 1.3 s. */
function gust(id: string, from: number, force: IAutoMovieVector3): readonly IAutoMovieStagingGroup[] {
  return [[0, 1.3, 0.5], [0.15, 1, 0.5]].map(([after, lasts, share], index) => AutoMovieMotionForce.push({
    id: `${id} ${index}`, location: here(), from: at(STAGE_START.id, from + after!), at: onPart("a", "chest"), in: { type: "world" }, force: { x: force.x * share!, y: 0, z: force.z * share! }, lasts: lasts!,
  }));
}

function wind(force: IAutoMovieVector3): IAutoMovieStagingGroup {
  return AutoMovieMotionForce.push({ id: "wind", location: here(), from: STAGE_START, at: onPart("a", "chest"), in: { type: "world" }, force, lasts: null });
}

/** Fifty newtons from ahead. The gust drives the right foot back. */
function standsInWind(): IStagedCase {
  const back: number = -0.3;
  const holds = { arms: [15, 15], hands: { left: { fingers: FINGERS.fist } }, meets: [["leftPalm", facing(shifted(onPart("a", "sternum"), { y: 0.03 })), tilted(45)]] } as const;
  const leans = { ...holds, hips: limbs.legs({ z: -0.02 }), chest: limbs.legs({ z: 0.08 }) } as const;
  const braced = { ...holds, hips: { y: -0.07, z: back / 2 + 0.05 }, chest: { z: back / 2 + 0.2 } } as const;
  const face: playRows.IShown = { ...FACES.strained, "neck.flexion": 8, "head.flexion": 8, "head.twist": -16 };
  return setCase("weather-wind-stand", {
    positions: [
      { ...leans, name: "leans", arrives: 0.6 }, { ...leans, name: "gust", arrives: 0.5 }, { ...braced, name: "drives", arrives: 0.18, feet: [footRaised("right", { y: 0.05, z: back / 2 })] },
      { ...braced, name: "braced", arrives: 0.17 }, { ...braced, name: "bears", arrives: 0.5 }, { ...braced, name: "eased", arrives: 0.5 }, { ...braced, name: "kept", arrives: 1.2 },
    ],
    contacts: [
      ...["leftHeel", "leftToePads"].map((part) => footing(part, {}, { from: "begin", to: null, sets: null })), ...["rightHeel", "rightToePads"].map((part) => footing(part, {}, { from: "begin", to: "gust", sets: null })),
      ...["rightHeel", "rightToePads"].map((part) => footing(part, { z: back }, { from: "braced", to: null, sets: null })),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "gust" }, { bodies: ["a"], from: "bears", to: null }],
    also: [
      wind({ x: 0, y: 0, z: -50 }), ...gust("gust", 1.4, { x: 0, y: 0, z: -30 }), playRows("turns away", 0.3, [[0, still(face)], [0.6, face], [3.4, face]]),
      seen.past("sternum", onPart("a"), seen.AHEAD, ["set/leans", "set/gust"], { least: limbs.leg(0.05) }),
    ],
  });
}

/** Forty newtons from the left, against which the body leans while a hand keeps the hat on. */
function goesInWind(): IStagedCase {
  const walk = { step: 0.56, steps: 13, seconds: 0.55 } as const;
  const face: playRows.IShown = { ...FACES.strained, "chest.abduction": -5, "head.twist": -14, "head.flexion": 6 };
  const seconds: number = goesAlong.lasts(walk) + 0.5;
  return companyCase("weather-wind-walk", {
    seconds, persons: [{ id: "a", moves: true }],
    things: () => [inHand.placed(placeModel({
      declaration: AutoMovieArchetypeHat.create({ location: here(), id: "hat", style: "brimHat", width: 0.32, height: 0.11, depth: 0.176, thickness: 0.003, mass: 0.14 }, 1), at: { x: 0, y: 0, z: 0 },
    }))],
    does: () => [
      // The place that rests on the head runs ahead along its own first axis.
      inHand.holds("hat", { a: shifted(onPart("hat", "wear"), undefined, turnedBy("y", 90)), b: facing(onPart("a", "crown")) }),
      goesAlong({ id: "walk", from: STAGE_START, ...walk }), wind({ x: -40, y: 0, z: 0 }), ...gust("gust", 2.4, { x: -30, y: 0, z: 0 }),
      propAct.shapes("spreads", STAGE_START, "right", FINGERS.cupped, 0.6, null),
      propAct.keeps("keeps the hat", STAGE_START, propAct.comes(onPart("a", "rightPalm"), facing(onPart("hat", "crownTop")), 0.7, propAct.nearly(20))),
      playRows("leans", 0, [[0, still(face)], [0.7, face], [seconds - 0.8, face]]),
      seen.moved("sternum", "keeps the hat/arrival", "walk/end", { least: 6 }, seen.AHEAD),
    ],
  });
}

/** Each palm on the outside of the other upper arm. */
const ARMS_CROSSED: NonNullable<feltCase.IFelt["touches"]> = [
  ["leftPalm", "rightUpperArmOuter", 45], ["rightPalm", "leftUpperArmOuter", 45],
];
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
