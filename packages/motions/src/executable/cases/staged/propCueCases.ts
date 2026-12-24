import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import { AutoMovieArchetypeMotorcycle, AutoMovieArchetypePourVessel, AutoMovieArchetypeVaultingPole, AutoMovieArchetypeWheelchair } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieStagingValue } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { BREATH_FACES } from "./BREATH_FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { floorWay } from "./floorWay";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { placeOnSeat } from "./placeOnSeat";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { standsStill } from "./standsStill";
import { standsUntil } from "./standsUntil";
import { stepsTo } from "./stepsTo";
import { still } from "../../../internal/expression/still";

/**
 * A cup that somebody holds up to show it, to whom another one answers at that moment, or from the
 * seat of a motorcycle and of a wheelchair, and a pole that bends between the ground and a hand.
 *
 * All places, degrees and seconds are chosen.
 */
export function propCueCases(): readonly IStagedCase[] {
  return [fell(), left(), startled(), astride("scene-mounted-prop-display", 0.3), astride("scene-mounted-prop-display-cued", 1.5), inWheelchair(), bentPole()];
}

/** Seconds of the way up, of the show and of the way back. The show begins at `SHOWN`. */
const [RAISES, STAYS, BACK] = [1, 1, 1] as const;
const BEGIN: number = 0.3;
const SHOWN: number = BEGIN + RAISES;
const cup: IAutoMovieFrameReference = onPart("cup");

/** The right hand holds the cup by its handle, shows it before the face and takes it back to where it was. */
function shows(person: string, from: number, place: IAutoMovieFrameReference): readonly IAutoMovieStagingStatement[] {
  return [
    inHand.holds("cup", barGrip.join("right", { person, on: onPart("cup", "grip"), radius: 0.006, turn: 180, hold: "firm" })),
    propAct.brings("shows", at(STAGE_START.id, from), [propAct.comes(cup, place, RAISES, propAct.nearly(5))], STAYS), propAct.passes("restores", at("shows/end"), [propAct.comes(cup, held(cup, STAGE_START), BACK)]),
    seen.moved(cup, STAGE_START.id, "shows/brought", { least: 0.2 }), seen.moved(cup, "shows/brought", ["shows/brought", "shows/end"], { most: 0.002 }), seen.moved(cup, STAGE_START.id, "restores/end", { most: 0.002 }),
  ];
}

const vessel = (): IPlacedModel => inHand.loose(AutoMovieArchetypePourVessel.create({ location: here(), kind: "cup", id: "cup" }, 1));

/** The one who shows the cup, `b`, stands two metres before the one who answers, `a`, who has not moved until then. */
function shown(name: string, seconds: number, does: () => readonly IAutoMovieStagingStatement[]): IStagedCase {
  return companyCase(name, {
    seconds, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 2 }, facing: 180 }], things: () => [vessel()],
    does: () => [...shows("b", BEGIN, shifted(held(onPart("b"), STAGE_START), { x: -0.2, y: 0.38, z: 0.4 })), ...does(), seen.moved("hips", STAGE_START.id, [STAGE_START.id, "shows/brought"], { most: limbs.leg(0.01) })],
  });
}

/** The knees give way, the seat comes down behind the hands, and the back follows. */
function fell(): IStagedCase {
  const { positions, contacts, on, balanced } = floorWay.supine();
  return shown("scene-prop-cue-fall", SHOWN + positions.reduce((sum, { arrives }) => sum + arrives, 0) + 0.8, () => [
    AutoMovieMotionPassage.course({
      id: "set", location: here(), from: STAGE_START, balanced,
      beats: [
        // The feet stand until the cup is up.
        beat("still", SHOWN),
        ...positions.map(({ name, arrives, hips, chest = hips, feet = [], sets = null }, index) => beat(name, arrives, {
          root: hips === null ? null : setCase.hipsAt(hips), named: [...(chest === null ? [] : [setCase.chestAt(chest)]), ...feet], sets: index === 0 ? "still" : sets,
        })),
      ],
      contacts: [...contacts, ...["seat", "lowerBack", "upperBack", "headBack", "leftHeel", "leftToePads", "rightHeel", "rightToePads"].map((part) => on(part, null))],
    }),
    ...["hips", "chest", "head"].map((part) => seen.past(part, onPart("ground", "top"), AXES.up, "set/supine", { most: 0.3 })),
  ]);
}

/** The one who sees it turns to the right and goes out of the door. */
function left(): IStagedCase {
  /** The soles of somebody who has come so far to the right and faces there. */
  const step = (side: AutoMovieHumanSide, far: number, degrees: number): stepsTo.IStep => ({ side, to: shifted(worldAt({ x: -far, y: 0, z: 0 }), { x: 0, z: side === "left" ? 0.1 : -0.1 }, turnedBy("y", degrees)) });
  const way: Pick<stepsTo.IWay, "steps" | "seconds"> = { steps: [step("right", 0.2, -60), step("left", 0.65, -90), step("right", 1.15, -90), step("left", 1.65, -90), step("right", 1.65, -90)], seconds: 0.55 };
  return shown("scene-prop-cue-exit", SHOWN + stepsTo.lasts(way) + 0.5, () => [
    standsUntil("a", at("shows/brought")), stepsTo({ id: "leaves", from: at("shows/brought"), ...way }), seen.moved("hips", "shows/brought", "leaves/land5", { least: limbs.leg(1.56), most: limbs.leg(1.881) }, AXES.right), seen.turned("hips", { type: "world" }, "leaves/end", { least: -110, most: -70 }),
  ]);
}

/** A start: the trunk goes back, the brows go up, and the eyes stay on the cup. */
function startled(): IStagedCase {
  const start: playRows.IShown = { ...BREATH_FACES.gaspShock, "chest.flexion": -7, "spine.flexion": -4 };
  const latency: number = 0.15;
  const from: IAutoMovieInstantReference = at("shows/brought", latency);
  return shown("scene-prop-cue-react", SHOWN + 2.6, () => [
    standsStill("a", here()), playRows("starts", SHOWN + latency, [[0, still(start)], [0.2, start], [0.6, start], [0.7, still(start)]]), AutoMovieMotionAttention.eyes({ body: "a", id: "sees", location: here(), from, toward: onPart("cup", "grip"), arrives: 0.2, lasts: 1 }),
    AutoMovieMotionReach.look({ id: "head follows", location: here(), from, frame: onPart("a", "head"), axis: AXES.ahead, toward: cup, within: 20, arrives: 0.25, lasts: 1 }), seen.past("sternum", "hips", AXES.back, "starts/key1", { least: limbs.leg(-0.096) }),
  ]);
}

/** What somebody on a seat keeps: the seat, the soles and the left hand on the vehicle. */
function sitsOn(seat: IAutoMovieFrameReference, feet: (side: AutoMovieHumanSide) => IAutoMovieMotionJoin, hand: IAutoMovieMotionJoin): readonly IAutoMovieStagingStatement[] {
  return [
    AutoMovieMotionContact.bear({ id: "a sits", location: here(), from: STAGE_START, lasts: null, balanced: [], pose: UNSTATED, ends: [{ a: seat, b: onPart("a", "seat"), hold: placeOnSeat.LEANS }] }),
    ...SIDES.map((side) => AutoMovieMotionContact.hold({ ...facesOf(feet(side)), id: `${side} foot rests`, location: here(), from: STAGE_START, arrives: 0.3, lead: 1, lasts: null, stance: UNSTATED })),
    ...propAct.steadies("left hand holds on", "left", STAGE_START, hand, 0.3, null),
    seen.moved("leftPalm", "shows/brought", ["shows/brought", "shows/end"], { most: limbs.arm(0.017) }), seen.moved("seat", "shows/brought", ["shows/brought", "shows/end"], { most: limbs.leg(0.01) }),
  ];
}

/** Two sites that face each other as two frames that agree. */
function facesOf({ a, b, hold }: IAutoMovieMotionJoin): IAutoMovieMotionJoin {
  return { a, b: shifted(b, undefined, turnedBy("z", 180)), ...(hold === undefined ? {} : { hold }) };
}

/** A place before the face of whoever sits: metres to the left, up from the chest and ahead. */
const BEFORE: IAutoMovieFrameReference = shifted(held(onPart("a", "chest"), STAGE_START), { x: -0.2, y: 0.12, z: 0.36 });

/** One hand is on the grip of a motorcycle that stands, and the other one shows the cup. */
function astride(name: string, from: number): IStagedCase {
  const diameter: number = 0.022225;
  const seat: IAutoMovieFrameReference = onPart("bike", "seat");
  const legs: readonly IAutoMovieStagingValue[] = SIDES.map((side) => ({ of: `${side}UpperLeg`, axis: "abduction", value: 20 }));
  return companyCase(name, {
    seconds: from + RAISES + STAYS + BACK + 0.4, persons: [],
    things: (person) => [
      placeModel({ declaration: AutoMovieArchetypeMotorcycle.create({ location: here(), id: "bike", kind: "motorcycle", model: "cb500Hornet", seatWidth: 0.3, seatDepth: 0.35, gripDiameter: diameter, forkRise: 0.2, forkBack: 0.3, pegRadius: 0.012, footrestHeight: 0.34 }, 1), at: { x: 0, y: 0, z: 0 }, fixed: true }),
      placeOnSeat({ person, seat, back: 0.18, sole: 0.445, values: legs }), vessel(),
    ],
    does: () => [
      ...sitsOn(seat, (side) => ({ a: onPart("bike", `${side}Footrest#contact`), b: onPart("a", `${side}ToePads`), hold: propAct.nearly(35) }), swapped(barGrip.join("left", { on: onPart("bike", "leftGrip"), radius: diameter / 2 }))),
      propAct.shapes("left closes", STAGE_START, "left", FINGERS.gripped, 0.3, null), ...shows("a", from, BEFORE),
    ],
  });
}

/** One hand is on the armrest of a wheelchair, and the other one shows the cup. */
function inWheelchair(): IStagedCase {
  const seat: IAutoMovieFrameReference = shifted(onPart("chair", "seat"), { y: -0.02 });
  return companyCase("scene-seated-prop-display", {
    seconds: BEGIN + RAISES + STAYS + BACK + 0.4, persons: [],
    things: (person) => [
      placeModel({ declaration: AutoMovieArchetypeWheelchair.create({ location: here(), id: "chair", kind: "selfPropelled", model: "ergo3-410-7", wheelLocks: true, swingAwayFootplates: true, removableArmrests: true }, 1), at: { x: 0, y: 0, z: 0 }, fixed: true }),
      placeOnSeat({ person, seat, back: 0.2, sole: 0.4, ahead: 20 }), vessel(),
    ],
    does: () => [
      ...sitsOn(seat, (side) => ({ a: onPart("chair", `${side}Footplate#contact`), b: onPart("a", `${side}Sole`), hold: propAct.nearly(20) }), { a: onPart("a", "leftPalm"), b: shifted(onPart("chair", "leftArm"), undefined, turnedBy("z", 180)), hold: propAct.nearly(30) }), ...shows("a", BEGIN, BEFORE),
    ],
  });
}

function swapped({ a, b, ...join }: IAutoMovieMotionJoin): IAutoMovieMotionJoin {
  return { ...join, a: b, b: a };
}

/** The tip of a pole is planted ahead, and the hand at its top grip comes nearer than the pole is long. */
function bentPole(): IStagedCase {
  const POLE = { series: "305", hold: 0.25, spacing: 0.5, diameter: 0.035, mass: 2.2, handLength: 0.19 } as const;
  const [length, hand] = [3.05 - POLE.hold - POLE.handLength / 2, { x: -0.25, y: 1.35, z: 0.35 }] as const;
  /** Metres along the ground from under the hand to the tip when a share of that length is between both. */
  const ahead = (share: number): number => Math.sqrt((share * length) ** 2 - hand.y ** 2);
  const planted: IAutoMovieFrameReference = worldAt({ x: hand.x, y: 0, z: hand.z + ahead(0.999) });
  const [palm, grip, tip] = [onPart("a", "rightPalm"), onPart("pole", "topGrip"), onPart("pole", "tip")] as const;
  const bent: number = 0.96;
  return companyCase("custody-bend-pole", {
    seconds: 0.3 + 0.9 + 0.8 + 0.8, things: () => [inHand.loose(AutoMovieArchetypeVaultingPole.create({ ...POLE, location: here(), id: "pole" }, 1))],
    does: () => [
      inHand.holds("pole", barGrip.join("right", { on: grip, radius: POLE.diameter / 2 })), propAct.shapes("closes", STAGE_START, "right", FINGERS.gripped, 0.2, null),
      propAct.brings("plants", at(STAGE_START.id, 0.3), [propAct.comes(palm, worldAt(hand), 0.9, propAct.ANYHOW), propAct.comes(tip, planted, 0.9, propAct.ANYHOW)], 0),
      AutoMovieMotionContact.hold({ a: planted, b: tip, hold: propAct.ANYHOW, id: "tip stays", location: here(), from: at("plants/brought"), lead: 0, lasts: null, stance: UNSTATED }),
      propAct.keeps("bends", at("plants/end"), propAct.comes(palm, worldAt({ ...hand, z: hand.z + ahead(0.999) - ahead(bent) }), 0.8, propAct.ANYHOW)),
      seen.apart(grip, tip, "plants/brought", { least: 0.98 * length }), seen.apart(grip, tip, "bends/arrival", { most: (bent + 0.015) * length }), seen.moved(tip, "plants/brought", ["plants/brought", "bends/arrival"], { most: 0.002 }), seen.apart(palm, grip, ["plants/brought", "bends/arrival"], { most: 0.05 }),
    ],
  });
}
