import { AutoMovieArchetypeChessBoard, AutoMovieArchetypeChessPiece, AutoMovieArchetypeDie, AutoMovieArchetypePlayingCard, AutoMovieArchetypeTabletopSocialProps } from "@automovie/archetypes";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingPath, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionStrike } from "../../../primitives/target/AutoMovieMotionStrike";
import { AutoMovieMotionThrowing } from "../../../templates/activity/sport/AutoMovieMotionThrowing";
import { outOf } from "../../../internal/whole-body/outOf";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { goesHome } from "./goesHome";
import { gripOf } from "./gripOf";
import { handAt } from "./handAt";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { leaning } from "../../../internal/statement/leaning";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { partModel } from "./partModel";
import { propAct } from "./propAct";
import { workBench } from "./workBench";

/**
 * Games at a table: a pawn that takes another one and a clock that is pressed, two dice, a deck that
 * is shuffled in two ways and squared, and a card that is played out of a fan.
 *
 * All places, degrees and seconds are chosen.
 *
 * The cards of a deck go in two packets. What the thumbs let fall is one corner of each card, some millimetres that no hint shows.
 */
export function gameCases(): readonly IStagedCase[] {
  return [captured(), rolled(), riffled(), overhand(), squared(), played()];
}

const { TOP } = workBench;

/** The head turns to a place until the eyes reach it with ease. */
function looks(toward: IAutoMovieFrameReference, lasts: IAutoMovieInstantReference | null = null): IAutoMovieStagingGroup {
  return AutoMovieMotionReach.look({ id: "sees it", location: here(), from: STAGE_START, frame: onPart("a", "head"), axis: AXES.ahead, toward, within: 15, arrives: 0.5, lasts });
}

/** The pawn on e2 takes the one on d3 close past the one on e3, and the same hand stops the clock. */
function captured(): IStagedCase {
  const [lift, reference] = [0.08, AutoMovieArchetypeTabletopSocialProps.REFERENCE.chessClock] as const;
  const square = (name: "d3" | "e2" | "e3") => onPart("board", name);
  const pawn = (id: string, side: "white" | "black") => inHand.loose(partModel(id, AutoMovieArchetypeChessPiece.part({ kind: "pawn", side, kg: 0.025 })));
  /** Straight up off its place, over the other one and straight down on it. */
  const goes = (id: string, from: IAutoMovieInstantReference, lies: IAutoMovieFrameReference, onto: IAutoMovieFrameReference): readonly IAutoMovieStagingGroup[] => [
    propAct.takes({ id: `takes ${id}`, from, thing: id, grip: gripOf({ on: onPart(id, "grip") }), lies, arrives: 0.6, clear: lift, holds: at(`puts ${id}/leaves`), carry: propAct.comes(onPart(id), shifted(onto, { y: lift }), 0.7, propAct.nearly(5)) }),
    propAct.puts({ id: `puts ${id}`, from: at(`takes ${id}/end`), thing: id, on: onto, hold: propAct.nearly(1), arrives: 0.3, releases: 0.15, clear: lift, returns: null }),
  ];
  const waits = (id: string, on: IAutoMovieFrameReference, lasts: IAutoMovieInstantReference | null): IAutoMovieStagingGroup => AutoMovieMotionContact.rest({ id: `${id} waits`, location: here(), from: STAGE_START, lasts, a: on, b: facing(onPart(id)), stance: UNSTATED });
  const aside = worldAt({ x: -0.3, y: TOP, z: 0.46 });
  return companyCase("game-chess-capture", {
    seconds: 6, tables: [workBench()],
    things: () => [
      placeModel({ declaration: partModel("board", AutoMovieArchetypeChessBoard.part({ square: 0.055, border: 0.02, thickness: 0.015, kg: 1.2 })), at: { x: 0, y: TOP, z: 0.645 }, fixed: true }),
      // Its left button is next to the player.
      placeModel({ declaration: partModel("clock", AutoMovieArchetypeTabletopSocialProps.part({ kind: "chessClock" })), at: { x: -0.33, y: TOP, z: 0.66 }, facing: 90, fixed: true }), pawn("white", "white"), pawn("black", "black"), pawn("between", "white"),
    ],
    does: () => [
      waits("between", square("e3"), null), waits("black", square("d3"), at("takes black/begin")), waits("white", square("e2"), at("takes white/begin")),
      ...goes("black", BEGIN, square("d3"), aside), ...goes("white", at("puts black/leaves"), square("e2"), square("d3")),
      propAct.shapes("points", at("puts white/leaves", 0.1), "right", FINGERS.one, 0.3, at("stops/end")),
      propAct.drives({ id: "stops", from: at("puts white/leaves"), join: propAct.worked({ a: onPart("a", "rightIndexPad"), b: facing(onPart("clock", "leftButton")), hold: propAct.nearly(50) }), joint: ["clock", "leftButton"], arrives: 0.5, values: [[reference.buttonTravel, 0.12]], lasts: 0.1 }),
      jointKept("clock", "leftButton", 0, { until: at("stops/contact") }), jointKept("clock", "leftButton", reference.buttonTravel, { from: at("stops/end") }), jointKept("clock", "rightButton", 0), propAct.home(at("stops/end"), "right", 0.6), looks(square("d3"), at("stops/begin")),
      // The foot of the carried piece passes over the head of the one beside its way.
      bodySeen.past(onPart("white"), onPart("between", "grip"), AXES.up, "takes white/end", { least: 0.03 }), bodySeen.apart(onPart("white"), square("d3"), "stops/end", { most: 0.001 }),
    ],
  });
}

/** Metres of a side of a die. */
const DIE: number = 0.016;

/**
 * The way of a die out of the hand: the parabola of its first speed, down on an edge, and quarter
 * turns over its sides ever slower, until it lies.
 *
 * @param out Where it leaves the hand.
 * @param speed Metres per second there.
 * @param ends Second of the staging to which it lies.
 */
function tumbles(id: string, out: IAutoMovieVector3, speed: IAutoMovieVector3, ends: number): IAutoMovieStagingPath {
  /** Eighths of a turn on the table. The first and every second one more end flat on a side. */
  const [eighths, slows] = [7, 0.4] as const;
  /** Metres of the middle of the die over the table, on an edge and flat. */
  const [edge, flat] = [DIE / Math.SQRT2, DIE / 2];
  const falls: number = (speed.y + Math.sqrt(speed.y * speed.y + 2 * STAGE_GRAVITY * (out.y - TOP - edge))) / STAGE_GRAVITY;
  const pace: number = AutoMovieGeometryMath.hypot(speed.x, speed.z);
  const mark = (seconds: number, turned: number, velocity?: IAutoMovieVector3) => {
    const far: number = pace * falls + turned * flat;
    return {
      point: { place: { x: out.x + (speed.x / pace) * far, y: TOP + (turned % 2 === 0 ? edge : flat), z: out.z + (speed.z / pace) * far }, at: at("rolls/release", seconds), velocity },
      key: { at: at("rolls/release", seconds), rotation: leaning({ yaw: (AutoMovieGeometryMath.atan2(speed.x, speed.z) * 180) / Math.PI, pitch: -45 * (turned + 1) }) },
    };
  };
  const rolling = Array.from({ length: eighths - 1 }, (_, index) => mark(falls + slows * (1 - Math.sqrt(1 - (index + 1) / eighths)), index + 1));
  const last = mark(falls + slows, eighths, ORIGIN);
  const marks = [
    mark(falls, 0, { ...speed, y: speed.y - STAGE_GRAVITY * falls }), mark(falls + 0.005, 0, ORIGIN), ...rolling, last,
    { point: { ...last.point, at: at(STAGE_START.id, ends) }, key: { ...last.key, at: at(STAGE_START.id, ends) } },
  ];
  return {
    type: "path", id: `${id} tumbles`, location: here(), during: during(at("rolls/release"), at(STAGE_START.id, ends)), pace: { type: "keyed" },
    course: { type: "points", frame: shifted(onPart(id), { y: flat }), in: { type: "world" }, points: marks.map(({ point }) => point), attitude: { type: "keyed", keys: marks.map(({ key }) => key) } },
  };
}

/** Two dice rattle three times in the closed hand, leave it together and part as they roll. */
function rolled(): IStagedCase {
  const [count, cycle, seconds] = [3, 0.3, 4] as const;
  const palm = onPart("a", "rightPalm");
  const shaken = (up: number) => handAt("right", { out: 0.1, up, ahead: 0.36, fingers: { x: -0.4, y: 0, z: 1 }, palm: handAt.INWARD });
  const [high, low] = [shaken(-0.06), shaken(-0.12)];
  const release: IAutoMovieVector3 = { x: -0.12, y: 1.05, z: 0.4 };
  const speeds = { die: { x: 0.15, y: 0.2, z: 0.8 }, other: { x: -0.15, y: 0.1, z: 0.6 } } as const;
  const opening = digitBends("a", "right", "flat");
  /** One die beside the other between the palm and the fingers. */
  const lies = (id: string, along: number) => inHand.holds(id, { a: onPart(id), b: shifted(palm, { y: 0.002, z: along }) }, at("rolls/release"));
  return companyCase("game-roll-dice", {
    seconds, tables: [workBench()], things: () => ["die", "other"].map((id) => inHand.loose(partModel(id, AutoMovieArchetypeDie.part({ kg: 0.005, side: DIE })))),
    does: () => [
      lies("die", 0.015), lies("other", 0.035), propAct.shapes("closes", STAGE_START, "right", FINGERS.gripped, 0.2, at("rolls/release")),
      propAct.leads("raises", BEGIN, palm, [[high, 0.6]], STEADY), propAct.rounds({ id: "shakes", from: at("raises/end"), end: palm, places: [[low, 0.5], [high, 1]], count, seconds: cycle, hold: STEADY }),
      AutoMovieMotionThrowing.throwObject({
        id: "rolls", location: here(), from: at("shakes/end"), thrown: onPart("die"), grips: [], windup: { type: "place", release: worldAt(release), turn: { x: 0, y: 0.05, z: -0.12 } },
        leaves: { type: "speed", in: worldAt(release), velocity: { linear: speeds.die }, speedTolerance: 0.2 }, preparation: 0.2, delivery: 0.25, finish: 0.35,
        bearings: [], balanced: [], root: null, named: [], free: [], goes: null, guides: [], opens: { bends: opening, arrives: 0.1 }, returns: [goesHome({ arrives: 0.6 })],
      }),
      AutoMovieMotionStrike.send({ id: "other rolls", location: here(), from: at("rolls/release"), thing: onPart("other"), leaves: { type: "speed", in: { type: "world" }, velocity: { linear: speeds.other }, speedTolerance: 0.2 } }),
      // The other one lay two centimetres farther along the fingers.
      tumbles("die", release, speeds.die, seconds), tumbles("other", { ...release, z: release.z + 0.02 }, speeds.other, seconds), looks(worldAt({ x: -0.1, y: TOP, z: 0.6 })),
      { ...after("rolled", at("rolls/release"), 0.7), location: here() }, { ...after("rattled", at("raises/end"), cycle / 2), location: here() }, bodySeen.moved(onPart("die"), "raises/end", "rattled", { least: 0.02 }, AXES.down),
      ...["die", "other"].flatMap((id) => [bodySeen.moved(onPart(id), "rolls/release", "rolled", { least: 0.08 }, AXES.down), bodySeen.moved(onPart(id), "rolls/release", "rolled", { least: 0.1 }, AXES.ahead), bodySeen.apart(onPart(id), palm, "rolls/end", { least: limbs.metre(0.1) })]),
      bodySeen.apart(onPart("die"), onPart("other"), "rolled", { least: 0.03 }),
    ],
  });
}

const DECK = AutoMovieArchetypeTabletopSocialProps.REFERENCE.cardDeck;
const deck = (): IPlacedModel => inHand.loose(partModel("deck", AutoMovieArchetypeTabletopSocialProps.part({ kind: "cardDeck" })));

/** The upper half goes to the right, both thumbs let the near inner corners down, and the halves close, two times. */
function riffled(): IStagedCase {
  const cut: number = 0.07;
  const halves = { left: "leftHalf", right: "rightHalf" } as const;
  /** A place at the near inner corner of a half, some metres over the table. The `+X` of a half looks ahead, and its `+Z` to the right. */
  const corner = (side: AutoMovieBodySide, up: number) => shifted(onPart("deck", halves[side]), { x: 0.01 - DECK.cardLength / 2, y: up, z: (outOf(side) * DECK.cardWidth) / 2 });
  const over = (side: AutoMovieBodySide) => gripOf({ side, on: onPart("deck", halves[side]), at: { x: 0.01, y: 0, z: 0 }, fingers: AXES.left, hold: propAct.within(15) });
  const [riffles, opens, closes] = [0.7, 0.5, 0.5] as const;
  const seconds: number = 2 * (opens + riffles + closes);
  return companyCase("game-riffle-shuffle", {
    seconds: 0.3 + 0.8 + seconds + 0.7 + 0.3, tables: [workBench()], things: () => [deck()],
    does: () => [
      AutoMovieMotionContact.rest({ id: "lies", location: here(), from: STAGE_START, lasts: null, a: workBench.spot(0, 0.45), b: facing(onPart("deck")), stance: UNSTATED }), jointKept("deck", "fanPivot", 0),
      jointKept("deck", "cut", 0, { until: at("cuts/contact") }), jointKept("deck", "cut", 0, { from: at("cuts/end") }),
      propAct.drives({ id: "cuts", from: BEGIN, join: propAct.worked(over("right")), joint: ["deck", "cut"], arrives: 0.8, values: [[cut, opens], [cut, riffles], [0, closes], [cut, opens], [cut, riffles], [0, closes]], lasts: 0 }),
      ...propAct.steadies("steadies", "left", BEGIN, propAct.worked(over("left")), 0.8, "cuts/end"), propAct.home(at("cuts/end")),
      ...SIDES.map((side) => propAct.leads(`${side} thumb`, at("cuts/contact"), onPart("a", `${side}ThumbPad`), [[corner(side, 0.01), opens], [corner(side, 0), riffles], [corner(side, 0.01), closes + opens], [corner(side, 0), riffles]], propAct.ANYHOW)),
      looks(onPart("deck", "leftHalf")),
      bodySeen.moved(onPart("deck", "rightHalf"), "cuts/contact", "cuts/value2", { most: 0.001 }),
      bodySeen.moved(onPart("deck", "leftHalf"), "cuts/contact", "cuts/end", { most: 0.001 }),
    ],
  });
}

/** The deck stands on its long edge in the left hand, and the right one draws packets up out of it and drops them back. */
function overhand(): IStagedCase {
  const [packets, each] = [[0.07, 0.05, 0.065, 0.045, 0.07], 0.22] as const;
  const palm = onPart("a", "leftPalm");
  const [first, ...others] = packets.flatMap((metres): readonly propAct.IWorked[] => [[metres, each], [0, each]]);
  const grip = gripOf({ on: onPart("deck", "rightHalf"), out: AXES.ahead, fingers: AXES.right, hold: propAct.within(20) });
  return companyCase("game-overhand-shuffle", {
    seconds: 0.3 + 0.6 + 0.6 + 2 * packets.length * each + 0.3 + 0.6 + 0.3, things: () => [deck()],
    does: () => [
      // The bottom of the deck is on the palm, and the way of the upper half goes up to the thumb.
      inHand.holds("deck", { a: onPart("deck"), b: shifted(palm, { z: 0.03 }, turnedBy("y", 180)) }), propAct.shapes("left holds", STAGE_START, "left", FINGERS.cupped, 0.2, null), jointKept("deck", "fanPivot", 0),
      propAct.keeps("left raises it", BEGIN, propAct.comes(palm, handAt("left", { ...limbs.reach(0.086, -0.207, 0.517), fingers: { x: -0.3, y: 0, z: 1 }, palm: handAt.INWARD }), 0.6, STEADY)),
      jointKept("deck", "cut", 0, { until: at("draws/contact") }), jointKept("deck", "cut", 0, { from: at("draws/end") }),
      propAct.drives({ id: "draws", from: at("left raises it/arrival"), join: propAct.worked(grip), joint: ["deck", "cut"], arrives: 0.6, values: [first!, ...others], lasts: 0.3 }), propAct.home(at("draws/end"), "right", 0.6), looks(onPart("deck", "leftHalf")),
    ],
  });
}

/** Both hands stand the deck on its short edge, tap it twice from 4 cm, and lay it down. */
function squared(): IStagedCase {
  /** The deck upright with its backs to the player, some metres over the table. */
  const upright = (metres: number) => shifted(worldAt({ x: 0, y: TOP + DECK.cardLength / 2 + metres, z: 0.45 }), undefined, turnedBy("x", -90));
  const beside = (side: AutoMovieBodySide) => {
    const out: number = outOf(side);
    return gripOf({ side, on: onPart("deck"), at: { x: (out * DECK.cardWidth) / 2, y: 0.008, z: 0 }, out: AXES[side] });
  };
  const [above, edge] = [upright(0.04), upright(0)];
  return companyCase("game-square-deck", {
    seconds: 5, tables: [workBench()], things: () => [deck()],
    does: () => [
      jointKept("deck", "fanPivot", 0), jointKept("deck", "cut", 0),
      propAct.takes({ id: "takes", from: BEGIN, thing: "deck", grip: beside("right"), lies: workBench.spot(0, 0.45), arrives: 0.7, clear: 0.02, holds: at("puts/leaves") }), ...propAct.steadies("steadies", "left", BEGIN, propAct.worked(beside("left")), 0.7, "puts/leaves"),
      propAct.leads("taps", at("takes/lifts"), onPart("deck"), [[above, 0.5], [edge, 0.15], [above, 0.15], [edge, 0.15], [above, 0.2]], propAct.within(2)), propAct.puts({ id: "puts", from: at("taps/end"), thing: "deck", on: workBench.spot(0, 0.45), arrives: 0.5, clear: 0.02 }), looks(onPart("deck")),
      ...SIDES.map((side) => bodySeen.apart(onPart("deck"), `${side}Palm`, "puts/end", { least: limbs.metre(0.1) })),
    ],
  });
}

/** Five cards in the left hand open into a fan with their faces to the player, and a sixth one is drawn up out of it and laid down. */
function played(): IStagedCase {
  const spread: number = 25;
  const [slot, laid] = [onPart("cards", "mouth"), workBench.spot(-0.1, 0.5)] as const;
  // The backs look ahead and the far edge is up. The +Z of the slot comes back to the player then.
  const fan = gripOf({ on: slot, out: AXES.back, fingers: AXES.right, hold: propAct.within(20) });
  return companyCase("game-play-from-fan", {
    seconds: 7.6, tables: [workBench()],
    things: () => [
      inHand.loose(partModel("cards", AutoMovieArchetypeTabletopSocialProps.part({ kind: "cardHand" }))), inHand.loose(partModel("card", AutoMovieArchetypePlayingCard.part({ thickness: 0.0003, kg: 0.0018 }))),
    ],
    does: () => [
      inHand.pinched("cards", { side: "left", site: "pinch", out: AXES.ahead, fingers: AXES.down }),
      // The sixth card lies behind the outer one until it is drawn.
      inHand.holds("card", { a: onPart("card"), b: outAt({ x: 0, y: -0.044, z: -0.0006 }, AXES.back, AXES.up, slot) }, at("takes card/lifts")),
      propAct.brings("shows", BEGIN, [propAct.comes(onPart("cards", "pinch"), outAt({ x: 0.08, y: 1.12, z: 0.3 }, AXES.down, { x: 0, y: -0.2, z: 1 }), 0.7, propAct.within(10))], at("puts card/end")), propAct.home(at("shows/end"), "left", 0.6),
      jointKept("cards", "fan", 0, { until: at("fans/contact") }), jointKept("cards", "fan", spread, { from: at("fans/end") }),
      propAct.drives({ id: "fans", from: at("shows/brought"), join: propAct.worked(fan), joint: ["cards", "fan"], arrives: 0.5, values: [[spread, 0.5]], lasts: 0 }),
      propAct.passes("right hand waits", at("fans/end"), [propAct.comes(onPart("a", "rightPalm"), worldAt({ x: -0.2, y: 1.05, z: 0.32 }), 0.4)]),
      propAct.takes({
        id: "takes card", from: at("fans/end", 1.6), thing: "card", grip: gripOf({ on: onPart("card"), at: { x: 0, y: 0, z: 0.035 }, fingers: AXES.right }), lies: null, arrives: 0.5, holds: at("puts card/leaves"),
        carry: propAct.comes(onPart("card"), outAt({ x: -0.1, y: 1.35, z: 0.35 }, { x: 0, y: 0.3, z: 1 }, AXES.up), 0.5, propAct.within(15)),
      }),
      propAct.puts({ id: "puts card", from: at("takes card/end"), thing: "card", on: laid, hold: propAct.nearly(1), arrives: 0.8 }), looks(slot, at("takes card/lifts")),
      bodySeen.moved(slot, "fans/contact", "fans/end", { least: 0.025 }), bodySeen.moved(onPart("card"), "takes card/lifts", "takes card/end", { least: 0.05 }, AXES.up), bodySeen.moved(onPart("cards", "pinch"), "takes card/lifts", "takes card/end", { most: 0.005 }),
      // The printed side looks to the player.
      bodySeen.past(onPart("card", "top"), onPart("card"), AXES.ahead, "fans/end", { least: 0.0002 }), bodySeen.apart(onPart("card"), laid, "puts card/end", { most: 0.003 }), bodySeen.apart(onPart("card"), "rightPalm", "puts card/end", { least: limbs.metre(0.1) }),
    ],
  });
}

const STEADY = propAct.within(20);
