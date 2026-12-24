import { AutoMovieArchetypeCleaning, AutoMovieArchetypeDrinkware, AutoMovieArchetypeFood, AutoMovieArchetypeInhaler, AutoMovieArchetypePourVessel, AutoMovieArchetypeTableKnife, AutoMovieArchetypeTableware } from "@automovie/archetypes";
import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AXES } from "./AXES";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { gripOf } from "./gripOf";
import { gulpRows } from "./gulpRows";
import { inHand } from "./inHand";
import { outAt } from "./outAt";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { still } from "../../../internal/expression/still";
import { tableAt } from "./tableAt";
import { workBench } from "./workBench";

/**
 * A bundle that is put away, a dish that is washed, food that is cut and eaten, a medicine and a hot drink.
 *
 * All metres, degrees and seconds are chosen.
 *
 * A folded bundle and a napkin keep their folds in the hand, so each is one piece. Water, a drink and a bite are none of the
 * bodies: the tilt of a cup and the way to the mouth say them.
 */
export function householdCases(): readonly IStagedCase[] {
  return [loadsLaundry(false), loadsLaundry(true), washesDish(), chops(), inhales(), takesMedicine(), sips(false), sips(true), eats()];
}

const { TOP } = workBench;
const { loose, lying } = inHand;
const { nearly, steadies } = propAct;
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);

/** A small shelf beside the right hand, on which the thing lies. */
const SHELF: IAutoMovieVector3 = { x: -0.34, y: 0.95, z: 0.3 };
const shelf = (): tableAt.ITable => tableAt(SHELF, { id: "shelf", x: 0.1, z: 0.12, kind: "counter" });
const onShelf: IAutoMovieFrameReference = tableAt.spot({}, 0, "shelf");

/** The right hand takes the thing from the shelf. */
function taken(thing: string, grip: IAutoMovieMotionJoin, holds: string | null = null): IAutoMovieStagingGroup {
  return propAct.takes({ id: "takes", from: BEGIN, thing, grip, lies: onShelf, arrives: 0.7, clear: 0.06, closes: { open: "cupped" }, holds: holds === null ? null : at(holds) });
}

/** The mouth looks along `+Y` of its site and up along `+Z`. The frame stands before it, its `+Y` up and leaning back to it by some degrees. */
function atLips(before: number, below: number, leans: number = 0): IAutoMovieFrameReference {
  const angle: number = (leans * Math.PI) / 180;
  return outAt({ x: 0, y: before, z: -below }, { x: 0, y: -Math.sin(angle), z: Math.cos(angle) }, { x: 1, y: 0, z: 0 }, onPart("a", "mouth"));
}

/** The bundle comes down from above on its place, straight or through an opening nearer to the person. */
function loadsLaundry(opened: boolean): IStagedCase {
  const [seat, gate, half] = [{ x: 0, y: 0.9, z: 0.42 }, { x: -0.1, y: 1.1, z: 0.28 }, 0.05];
  const face = onPart("bundle", "face");
  return companyCase(`household-load-laundry${opened ? "-opening" : ""}`, {
    seconds: opened ? 4.2 : 3.7, tables: [shelf(), tableAt({ ...seat, x: 0.1 }, { x: 0.25, z: 0.15, kind: "counter" })],
    things: () => [lying(AutoMovieArchetypeCleaning.create({ location: here(), id: "bundle", kind: "cloth", width: 0.16, length: 0.16 }, 1), { at: SHELF })],
    does: () => [
      taken("bundle", gripOf({ on: onPart("bundle", "grip") }), "loads/leaves"),
      propAct.puts({
        id: "loads", from: at("takes/end"), thing: "bundle", base: "face", on: tableAt.spot({ x: seat.x - 0.1 }), hold: nearly(4), arrives: 0.8, releases: 0.3, clear: half, returns: { arrives: 0.6 },
        ...(opened ? { through: [propAct.comes(face, outAt(gate, AXES.down, AXES.ahead), 0.5, nearly(20))] } : {}),
      }),
      seen.moved(face, "loads/leaves", "loads/end", { most: 0.003 }),
    ],
  });
}

/** A sponge goes over the floor of a platter and back, twice, and comes off it. */
function washesDish(): IStagedCase {
  const [height, near, far, stroke] = [0.87, 0.31, 0.39, 0.4];
  const thickness = 0.004;
  const stands = { x: 0, y: height - thickness, z: 0.35 } as const;
  const face = onPart("sponge", "face");
  return companyCase("household-wash-dish", {
    seconds: 4.8, tables: [shelf(), tableAt(stands, { x: 0.25, z: 0.13, kind: "counter" })],
    things: () => [lying(AutoMovieArchetypeTableware.create({ location: here(), id: "dish", kind: "platter", model: "specimen", length: 0.48, width: 0.3, height: 0.03, mass: 1.6, ...AutoMovieArchetypeTableware.REFERENCE.platter, thickness }), { at: stands, fixed: true }), lying(AutoMovieArchetypeCleaning.create({ location: here(), id: "sponge", kind: "sponge", width: 0.07, length: 0.11, thickness: 0.03, mass: 0.02 }, 1), { at: SHELF })],
    does: () => [
      taken("sponge", gripOf({ on: onPart("sponge", "grip") })),
      propAct.slides({ id: "scrubs", from: at("takes/end"), on: tableAt.spot({ x: -0.12 }, 0, "dish"), end: face, arrives: 0.7, tilt: 3, points: [[0, near - 0.35], [0, far - 0.35, stroke], [0, near - 0.35, stroke], [0, far - 0.35, stroke], [0, near - 0.35, stroke]] }),
      propAct.leads("lifts", at("scrubs/end"), face, [[outAt({ x: -0.12, y: height + 0.05, z: near }, AXES.down, AXES.ahead), 0.5]], nearly(15)),
      seen.moved(face, "scrubs/contact", "scrubs/end", { most: 0.003 }), seen.moved(face, "scrubs/end", "lifts/arrival0", { least: 0.045 }, seen.UP),
    ],
  });
}

/** The whole edge comes down on the board three times, a slice farther each time. */
function chops(): IStagedCase {
  const [height, slice, edge] = [0.06, 0.01, onPart("knife", "face")];
  const place = (cut: number, up: number): IAutoMovieFrameReference => outAt({ x: -0.12 + cut * slice, y: TOP + up, z: 0.5 }, AXES.down, AXES.ahead);
  const [raised, down] = [(cut: number): propAct.IStop => [place(cut, height), 0.3], (cut: number): propAct.IStop => [place(cut, 0.001), 0.2]];
  return companyCase("household-chop-on-board", {
    seconds: 3.2, tables: [workBench()], things: () => [loose(AutoMovieArchetypeTableKnife.create({ location: here(), id: "knife", model: "eichenlaub", gripDiameter: 0.0095 }, 1))],
    does: () => [
      inHand.round("right", "knife", "grip", 0.00475), propAct.shapes("grips", STAGE_START, "right", FINGERS.gripped, 0.2, null),
      propAct.leads("chops", BEGIN, edge, [[place(0, height), 0.6], down(0), raised(1), down(1), raised(2), down(2), raised(2)], nearly(4)),
    ],
  });
}

/** The mouthpiece is at the lips while the index presses the canister down and a breath is drawn. */
function inhales(): IStagedCase {
  const [width, travel, piece] = [0.025, 0.003, onPart("inhaler", "mouthpiece")];
  // It looks into the mouth, and the canister is up.
  const lips = shifted(onPart("a", "mouth"), { y: 0.003 }, turnedBy("x", 180));
  const pushed = (when: number, value: number) => ({ when, values: [{ of: "canister", value }] as const });
  const [presses, breathes] = [{ "rightIndexProximal.flexion": 40 }, { "chest.flexion": -4, mouthPucker: 0.3 }];
  return companyCase("household-use-inhaler", {
    seconds: 5, tables: [shelf()], things: () => [lying(AutoMovieArchetypeInhaler.create({ location: here(), id: "inhaler", width, travel, mass: 0.03 }), { at: SHELF, facing: 180 })],
    does: () => [
      propAct.takes({
        id: "takes", from: BEGIN, thing: "inhaler", grip: gripOf({ on: onPart("inhaler", "grip"), out: { x: 0, y: 0, z: -1 }, fingers: AXES.up, at: { x: 0, y: 0, z: -width / 2 }, before: { y: 0.01, z: 0.05 } }), lies: onShelf, base: "foot", arrives: 0.7, clear: 0.06,
        closes: { digits: ["Thumb", "Middle", "Ring"], open: "cupped" },
      }),
      propAct.brings("inhales", at("takes/end"), [propAct.comes(piece, lips, 0.8, propAct.within(12))], 1.6), propAct.leads("lowers", at("inhales/end"), onPart("inhaler"), [[worldAt({ x: -0.2, y: 1.05, z: 0.32 }), 0.7]], nearly(20)),
      AutoMovieMotionPosture.play({ id: "canister goes down", location: here(), from: STAGE_START, body: "inhaler", pace: { type: "keyed" }, keys: [pushed(0, 0), pushed(2.2, 0), pushed(0.25, travel), pushed(0.3, 0)] }),
      playRows("presses", 2.2, [[0, { "rightIndexProximal.flexion": 20 }], [0.25, presses], [0.3, { "rightIndexProximal.flexion": 20 }]]), playRows("breathes", 2.4, [[0, still(breathes)], [0.7, breathes], [0.5, breathes], [0.6, still(breathes)]]),
      seen.apart(piece, onPart("a", "mouth"), ["inhales/brought", "inhales/end"], { most: 0.01 }),
    ],
  });
}

/** The rim comes to the lips, the cup is tipped about it, and the throat swallows. */
function takesMedicine(): IStagedCase {
  const lip = onPart("cup", "lip");
  return companyCase("household-take-medicine", {
    // Its lip is toward the person and its handle away from them.
    seconds: 5.2, tables: [shelf()], things: () => [lying(AutoMovieArchetypePourVessel.create({ location: here(), id: "cup", kind: "cup" }, 1), { at: SHELF, facing: 180 })],
    does: () => [
      propAct.takes({ id: "takes", from: BEGIN, thing: "cup", grip: barGrip.join("right", { on: onPart("cup", "grip"), radius: 0.005 }), lies: tableAt.spot({}, 180, "shelf"), arrives: 0.7, clear: 0.06 }),
      propAct.leads("drinks", at("takes/end"), lip, [[atLips(0.004, 0), 0.8], [atLips(0.004, 0, 30), 0.4], [atLips(0.004, 0, 30), 0.8], [worldAt({ x: -0.12, y: 1.15, z: 0.32 }), 0.7]], nearly(6)),
      playRows("swallows", 2.6, gulpRows(0.16, 0.8)), seen.apart(lip, onPart("a", "mouth"), ["drinks/arrival0", "drinks/arrival2"], { most: 0.015 }), seen.moved(onPart("cup", "grip"), "drinks/arrival0", "drinks/arrival1", { least: 0.02 }, seen.UP),
    ],
  });
}

/** A mug is cooled before the lips and sipped, and then put back or kept in both hands. */
function sips(cradled: boolean): IStagedCase {
  const [lip, stands] = [onPart("mug", "lip"), workBench.spot(-0.14, 0.44, 180)];
  const { blowing } = FACES;
  return companyCase(cradled ? "dining-sip-cradled" : "dining-sip-hot-drink", {
    seconds: 8.4, tables: [workBench()],
    things: () => [lying(AutoMovieArchetypeDrinkware.create({ location: here(), id: "mug", kind: "mug", wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31 }, 1), { at: workBench.place(-0.14, 0.44), facing: 180 })],
    does: () => [
      propAct.takes({
        id: "takes", from: BEGIN, thing: "mug", grip: barGrip.join("right", { on: onPart("mug", "grip"), radius: 0.006, hold: "firm" }), lies: stands, arrives: 0.8, clear: 0.05, closes: { digits: ["Thumb", "Index", "Middle", "Ring"], open: "cupped" }, holds: cradled ? null : at("puts/leaves"),
        carry: propAct.comes(lip, atLips(0.05, 0.05), 1, nearly(6)), stays: 1.2,
      }),
      propAct.leads("sips", at("takes/end"), lip, [[atLips(0.004, 0), 0.5], [atLips(0.004, 0, 18), 0.4], [atLips(0.004, 0, 18), 0.8], [atLips(0.05, 0.05), 0.4], [atLips(0.05, 0.05), 0.6]], nearly(6)),
      playRows("cools", 2.2, [[0, still(blowing)], [0.2, blowing], [0.9, blowing], [0.2, still(blowing)]]), playRows("swallows", 5.2, gulpRows(0.12, 0.8)),
      ...(cradled ? [
        propAct.shapes("cradles", BEGIN, "left", FINGERS.cupped, 0.8, null), ...steadies("holds too", "left", at("takes/contact"), { a: onPart("mug", "body"), b: facing(onPart("a", "leftPalm")), hold: nearly(25) }, 0.8, null),
        propAct.keeps("keeps", at("sips/arrival4"), propAct.comes(lip, atLips(0.16, 0.22), 0.9, nearly(6))),
      ] : [propAct.puts({ id: "puts", from: at("sips/arrival4"), thing: "mug", on: stands, arrives: 0.9 }), seen.moved(lip, "takes/contact", "puts/leaves", { most: 0.003 })]),
      seen.apart(lip, onPart("a", "mouth"), ["sips/arrival0", "sips/arrival2"], { most: 0.015 }),
    ],
  });
}

/** A bite is taken from a drumstick and chewed, and a napkin wipes the lips. */
function eats(): IStagedCase {
  const [mouth, bite, face, lay] = [onPart("a", "mouth"), onPart("drumstick", "bite"), onPart("napkin", "face"), workBench.spot(0.24, 0.46)];
  // What faces the lips, before them and below them.
  const before = (metres: number, below: number, x: number = 0): IAutoMovieFrameReference => outAt({ x, y: metres, z: -below }, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: -1 }, mouth);
  const [open, shut, chewed] = [{ jawOpen: 0.45, "neck.flexion": 8, "head.flexion": 6 }, { jawOpen: 0, "neck.flexion": 0, "head.flexion": 0 }, { jawOpen: 0, cheekPuff: 0.1, mouthPressLeft: 0.25, mouthPressRight: 0.25 }];
  return companyCase("dining-eat-and-chew", {
    seconds: 9.4, tables: [workBench()],
    things: () => [
      loose(AutoMovieArchetypeFood.create({ location: here(), id: "drumstick", kind: "drumstick", length: 0.12, diameter: 0.045 }, 1)), lying(AutoMovieArchetypeCleaning.create({ location: here(), id: "napkin", kind: "cloth", width: 0.16, length: 0.16 }, 1), { at: workBench.place(0.24, 0.46) }),
    ],
    does: () => [
      inHand.round("right", "drumstick", "grip", 0.008), propAct.shapes("grips", STAGE_START, "right", FINGERS.gripped, 0.2, null),
      propAct.leads("eats", BEGIN, bite, [[before(0.05, 0.01), 0.9], [before(0.004, 0), 0.4], [before(0.004, 0), 0.5], [before(0.16, 0.24), 0.7]], nearly(20)),
      playRows("bites", 0.8, [[0, shut], [0.4, open], [0.4, open], [0.5, { ...open, jawOpen: 0.05 }], [0.4, shut]]),
      playRows("chews", 2.9, [[0, still(chewed)], ...Array.from({ length: 3 }).flatMap((): readonly playRows.IRow[] => [[0.25, { ...still(chewed), jawOpen: 0.16 }], [0.3, chewed]]), [0.3, still(chewed)]]),
      propAct.takes({ id: "takes", from: at("chews/key6"), thing: "napkin", grip: gripOf({ side: "left", on: onPart("napkin", "grip") }), lies: lay, arrives: 0.8, closes: { side: "left" }, holds: at("puts/leaves") }),
      propAct.leads("dabs", at("takes/end"), face, [[before(0.004, 0, 0.02), 0.9], [before(0.004, 0, -0.02), 0.4], [before(0.004, 0, 0.02), 0.4]], nearly(30)),
      propAct.puts({ id: "puts", from: at("dabs/arrival2"), thing: "napkin", on: lay, arrives: 0.9, returns: { side: "left" } }), propAct.home(at("dabs/arrival0"), "right", 0.6),
      seen.apart(bite, mouth, "eats/arrival0", { least: 0.03 }), seen.apart(bite, mouth, ["eats/arrival1", "eats/arrival2"], { most: 0.015 }), seen.apart(face, mouth, ["dabs/arrival0", "dabs/arrival2"], { most: 0.03 }),
    ],
  });
}
