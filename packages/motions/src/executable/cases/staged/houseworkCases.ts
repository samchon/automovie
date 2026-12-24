import {
  AutoMovieArchetypeBed, AutoMovieArchetypeBlanket, AutoMovieArchetypeCleaning, AutoMovieArchetypeGarmentStorage, AutoMovieArchetypeIroningSet, AutoMovieArchetypeMirror, AutoMovieArchetypePillow,
  AutoMovieArchetypeStageJacket, AutoMovieArchetypeTableware, AutoMovieArchetypeVacuumCleaner, AutoMovieArchetypeWateringCan, AutoMovieArchetypeWindow, AutoMovieArchetypeWindowCovering,
} from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { floorTool } from "./floorTool";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { outAt } from "./outAt";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";
import { stepsTo } from "./stepsTo";
import { thingStays } from "./thingStays";
import { workBench } from "./workBench";

/**
 * Work about the house: dishes, a bed, a garment on its hanger, an iron, plants, curtains, blinds, a
 * window, a mirror and the floor.
 *
 * All metres, degrees and seconds are chosen. What a hand holds free is before the chest of
 * whoever plays the case, and what stands in the room is where it is.
 *
 * @todo The cover, the garment, the towel and the sheet are stiff, a mattress does not yield to a
 *   hand, and no water runs. They wait for soft and loose matter.
 */
export function houseworkCases(): readonly IStagedCase[] {
  return [
    washesAndDries(), scrubsDish(), makesBed(), tucksCorner(), hangsGarment(), irons(), watersPlants(), watersWithBoth(),
    drawsCurtains(), drawsByWand(), tiltsBlinds(), liftsBlinds(), raisesSash(), polishesMirror(), wipesColumns(), cleansWay("mop"), cleansWay("broom"), vacuumsWay(),
  ];
}

const { ANYHOW, nearly, steadies, within, worked } = propAct;
const { TOP } = workBench;
const { loose, lying } = inHand;
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const grips = (side: AutoMovieHumanSide, from: IAutoMovieInstantReference = STAGE_START, until: string | null = null): IAutoMovieStagingStatement =>
  propAct.shapes(`${side} grips`, from, side, FINGERS.gripped, 0.3, until === null ? null : at(until));

/** The chest as it was at the begin. The person faces ahead, so its axes are those of the world. */
const CHEST: IAutoMovieFrameReference = held(onPart("a", "chest"), STAGE_START);

/** The plate before the chest with its top to the face and its left rim to the left. */
const shown = (y: number, z: number): IAutoMovieFrameReference => outAt({ x: 0.04, y, z }, { x: 0, y: 0.7, z: -0.7 }, { x: 0, y: 0.7, z: 0.7 }, CHEST);
const SHOWN: IAutoMovieFrameReference = shown(-0.15, 0.42);
const PLATE_TOP: IAutoMovieFrameReference = onPart("plate", "top");
const SPONGE: IAutoMovieFrameReference = onPart("sponge", "face");

/** A place over a face of the plate for something that looks into it. */
const over = (site: "top" | "underside", x: number, z: number, y: number = 0): IAutoMovieFrameReference => facing(shifted(onPart("plate", site), { x, y, z }));

/** The left hand holds the rim from below, and the right one a sponge. */
function dishInHands(until: { readonly plate?: string; readonly sponge?: string } = {}): readonly IAutoMovieStagingStatement[] {
  const [plate, sponge] = [until.plate, until.sponge].map((moment) => (moment === undefined ? null : at(moment)));
  return [
    inHand.pinched("plate", { side: "left", site: "leftRim", out: AXES.down }, plate), inHand.pinched("sponge", { site: "grip" }, sponge),
    propAct.shapes("left pinches", STAGE_START, "left", FINGERS.pinched, 0.2, plate ?? null),
  ];
}
const dish = (): readonly IPlacedModel[] => [
  loose(AutoMovieArchetypeTableware.create({ location: here(), id: "plate", kind: "plate", model: "dinnerPlate" }, 1)), loose(AutoMovieArchetypeCleaning.create({ location: here(), id: "sponge", kind: "sponge", mass: 0.02 }, 1)),
];

/** The sponge comes to a face of the plate and goes round on it. */
function scrubbed(name: string, from: IAutoMovieInstantReference, site: "top" | "underside", way: number, { radius, count, seconds }: { readonly radius: number; readonly count: number; readonly seconds: number }): readonly IAutoMovieStagingStatement[] {
  return [
    propAct.leads(`${name} comes`, from, SPONGE, [[over(site, radius, 0, 0.04), way - 0.2], [over(site, radius, 0), 0.2]], nearly(12)),
    propAct.rounds({ id: name, from: at(`${name} comes/arrival1`), end: SPONGE, places: propAct.circle((x, z) => over(site, x, z), radius), count, seconds, hold: nearly(12) }),
    seen.apart(SPONGE, onPart("plate", site), [`${name}/begin`, `${name}/end`], { least: radius - 0.01, most: radius + 0.01 }),
  ];
}

/** Both faces are scrubbed, the plate is held under the tap, dried with a towel and put down. */
function washesAndDries(): IStagedCase {
  // The underside looks to the right hand, over the rim that the left one keeps.
  const turned = outAt({ x: 0, y: -0.13, z: 0.36 }, { x: 0.8, y: 0.3, z: -0.5 }, { x: 0, y: 0.857, z: 0.514 }, CHEST);
  const [rinse, spot, towel] = [shown(-0.21, 0.5), workBench.spot(-0.25, 0.66), onPart("towel", "face")];
  return companyCase("housework-dishes", {
    seconds: 12.4, boxes: [workBench()], things: () => [...dish(), lying(AutoMovieArchetypeCleaning.create({ location: here(), id: "towel", kind: "cloth" }, 1), { at: workBench.place(-0.25, 0.66) })],
    does: () => [
      ...dishInHands({ plate: "plate lies/leaves", sponge: "sponge lies/leaves" }),
      propAct.leads("shows", BEGIN, PLATE_TOP, [[SHOWN, 0.7], [SHOWN, 2], [turned, 0.7], [turned, 1.4], [rinse, 0.7]], within(8)), propAct.brings("dries", at("shows/arrival4", 0.8), [propAct.comes(PLATE_TOP, SHOWN, 0.7, within(8))], at("wipes/end")),
      ...scrubbed("scrubs top", BEGIN, "top", 0.9, { radius: 0.05, count: 3, seconds: 0.6 }), ...scrubbed("scrubs back", at("scrubs top/end"), "underside", 0.7, { radius: 0.04, count: 2, seconds: 0.7 }),
      propAct.puts({ id: "sponge lies", from: at("shows/arrival4"), thing: "sponge", base: "face", on: workBench.spot(-0.3, 0.42), hold: nearly(5), arrives: 0.8, returns: null }),
      propAct.takes({ id: "towel comes", from: at("sponge lies/leaves"), thing: "towel", grip: gripOf({ on: onPart("towel", "grip") }), lies: spot, arrives: 0.6, holds: at("towel lies/leaves"), carry: propAct.comes(towel, over("top", 0.05, 0), 0.8, nearly(12)) }),
      propAct.rounds({ id: "wipes", from: at("towel comes/end"), end: towel, places: [[over("top", -0.05, 0), 0.5], [over("top", 0.05, 0), 1]], count: 3, seconds: 0.7, hold: nearly(12) }),
      propAct.puts({ id: "towel lies", from: at("wipes/end"), thing: "towel", on: spot, arrives: 0.8 }),
      propAct.puts({ id: "plate lies", from: at("wipes/end"), thing: "plate", on: workBench.spot(0.2, 0.55), arrives: 0.8, clear: 0.06, returns: { side: "left" } }),
      seen.apart(towel, PLATE_TOP, ["wipes/begin", "wipes/end"], { most: 0.06 }), seen.moved(PLATE_TOP, "plate lies/leaves", "plate lies/end", { most: 0.003 }),
    ],
  });
}

/** One face is scrubbed, and both hands keep what they hold. */
function scrubsDish(): IStagedCase {
  return companyCase("housework-dish-kept", {
    seconds: 3.3, things: dish,
    does: () => [
      ...dishInHands(), propAct.keeps("shows", BEGIN, propAct.comes(PLATE_TOP, SHOWN, 0.7, within(8))), ...scrubbed("scrubs", BEGIN, "top", 0.9, { radius: 0.05, count: 2, seconds: 0.6 }),
      propAct.leads("leaves", at("scrubs/end"), SPONGE, [[over("top", -0.1, 0, 0.14), 0.6]], nearly(30)), seen.apart(SPONGE, PLATE_TOP, "leaves/arrival0", { least: 0.1 }),
    ],
  });
}

/** Metres from the ground to the top of the mattress. */
const BED: number = 0.6;

/** The cover is drawn up and smoothed with both palms. Then a pillow is taken by two corners, shaken down twice and laid nearer. */
function makesBed(): IStagedCase {
  const [edge, cover, pillow] = [0.56, onPart("cover"), onPart("pillow")];
  /** It lies with its corners to the person, and hangs from them with its broad side to them. */
  const lies = (z: number): IAutoMovieFrameReference => outAt({ x: 0, y: BED + 0.02, z }, AXES.up, AXES.back);
  const hangs = (y: number): IAutoMovieFrameReference => outAt({ x: 0, y: BED + y, z: 0.5 }, AXES.ahead, AXES.up);
  const corner = (side: AutoMovieHumanSide): IAutoMovieMotionJoin => worked(gripOf({ side, on: onPart("pillow", side === "left" ? "rightCornerGrip" : "leftCornerGrip"), hold: nearly(50) }));
  return companyCase("housework-bed", {
    seconds: 0.3 + 0.9 + 0.2 + 0.7 + 0.5 + 1.4 + 0.8 + 0.2 + 0.7 + 1 + 0.8 + 0.8,
    things: () => [
      lying(AutoMovieArchetypeBed.create({ location: here(), id: "bed", kind: "single", height: BED, thickness: 0.2, mass: 45 }, 1), { at: { x: 0, y: 0, z: 0.82 }, facing: 90, fixed: true }),
      lying(AutoMovieArchetypeBlanket.create({ location: here(), id: "cover", kind: "throw", width: 0.7, length: 0.7, thickness: 0.02, arealMass: 0.4 }), { at: { x: 0, y: BED, z: 0.9 } }),
      lying(AutoMovieArchetypePillow.create({ location: here(), id: "pillow", kind: "bed", ...AutoMovieArchetypePillow.REFERENCE.bed }), { at: { x: 0, y: BED + 0.02, z: 0.8 }, facing: 180 }),
    ],
    does: () => [
      thingStays("cover", at("draws/begin")), thingStays("pillow", at("shakes/begin")),
      ...SIDES.map((side) => AutoMovieMotionContact.hold({
        ...worked(gripOf({ side, on: cover, at: { x: side === "left" ? 0.25 : -0.25, y: 0.02, z: -0.33 }, before: { y: 0.03, z: 0.08 } })), id: `${side} draws`, location: here(), from: BEGIN, arrives: 0.9, lead: 1, lasts: at("draws/arrival0"), stance: UNSTATED,
      })),
      propAct.leads("draws", at(STAGE_START.id, 1.4), cover, [[outAt({ x: 0, y: BED, z: 0.78 }, AXES.up, AXES.ahead), 0.7]], within(3)),
      ...SIDES.map((side) => {
        const sign: number = side === "left" ? 1 : -1;
        const [inner, outer] = [sign * 0.14, sign * 0.34];
        return propAct.slides({
          id: `${side} smooths`, from: at("draws/arrival0"), on: outAt({ x: 0, y: BED + 0.02, z: edge }, AXES.up, AXES.ahead), end: onPart("a", `${side}Palm`), arrives: 0.5, tilt: 15,
          points: [[inner, 0], [outer, 0, 0.35], [inner, 0, 0.35], [outer, 0, 0.35], [inner, 0, 0.35]],
        });
      }),
      ...SIDES.flatMap((side) => steadies(`${side} takes`, side, at(`${side} smooths/end`), corner(side), 0.8, "shakes/arrival5")),
      propAct.leads("shakes", at("left smooths/end", 1), pillow, [[hangs(0.42), 0.7], [hangs(0.26), 0.25], [hangs(0.42), 0.25], [hangs(0.26), 0.25], [hangs(0.42), 0.25], [lies(0.6), 0.8]], within(8)),
      seen.moved(cover, "draws/begin", "draws/arrival0", { least: 0.11 }, AXES.back), seen.moved(cover, "draws/arrival0", "shakes/arrival5", { most: 0.01 }),
      seen.moved(pillow, "shakes/arrival0", "shakes/arrival1", { least: 0.15 }, AXES.down), seen.moved(pillow, "shakes/begin", "shakes/arrival5", { least: 0.19 }, AXES.back),
    ],
  });
}

/** One hand lifts the corner of the mattress while the other one pushes the sheet below it, twice. The hands move alone. */
function tucksCorner(): IStagedCase {
  const [left, right] = [onPart("a", "leftPalm"), onPart("a", "rightPalm")];
  const below = (x: number, y: number, z: number): IAutoMovieFrameReference => outAt({ x, y, z }, AXES.down, AXES.ahead);
  const [out, under] = [below(-0.12, BED + 0.06, 0.36), below(-0.12, BED + 0.06, 0.52)];
  const lifted = below(0.2, BED + 0.12, 0.44);
  return companyCase("housework-tuck-corner", {
    seconds: 0.3 + 0.9 + 0.5 + 1.6 + 0.8 + 0.3,
    does: () => [
      propAct.leads("lifts", BEGIN, left, [[below(0.2, BED + 0.02, 0.44), 0.9], [lifted, 0.5], [lifted, 1.6]], within(10)), propAct.leads("tucks", BEGIN, right, [[out, 1.4], [under, 0.4], [out, 0.4], [under, 0.4], [out, 0.4]], within(10)),
      propAct.home(at("lifts/arrival2"), "left", 0.8), propAct.home(at("tucks/arrival4"), "right", 0.8),
      seen.moved(left, "lifts/arrival0", "lifts/arrival1", { least: 0.09, most: 0.11 }, seen.UP), seen.moved(right, "tucks/arrival0", "tucks/arrival1", { least: 0.14 }, seen.AHEAD),
    ],
  });
}

/** The bar of a hanger goes into a jacket, which hangs from it then, and the hook goes over a rail. */
function hangsGarment(): IStagedCase {
  const { clothesHanger, garmentRack } = AutoMovieArchetypeGarmentStorage.REFERENCE;
  const rail: number = garmentRack.height - 0.5 * garmentRack.postDiameter + 0.5 * garmentRack.railDiameter;
  const [bar, wear, hook] = [onPart("hanger", "trouserBar"), onPart("jacket", "wear"), onPart("hanger", "hook")];
  // The hook goes over the rail with the hanger square to it.
  const onRail = outAt({ x: -0.05, y: rail, z: 0.5 }, AXES.up, AXES.left);
  return companyCase("housework-hang", {
    seconds: 0.3 + 1.4 + 0.6 + 1.2 + 0.2 + 0.7 + 0.3,
    things: () => [
      lying(AutoMovieArchetypeGarmentStorage.create({ location: here(), id: "rack", kind: "garmentRack", ...garmentRack }), { at: { x: 0, y: 0, z: 0.5 }, fixed: true }),
      loose(AutoMovieArchetypeGarmentStorage.create({ location: here(), id: "hanger", kind: "clothesHanger", ...clothesHanger })),
      loose(AutoMovieArchetypeStageJacket.create({ location: here(), id: "jacket", mass: 0.46, width: 0.42, depth: 0.32, sleeveWidth: 0.2, sleeveLength: 0.04, length: 0.55, zipTravel: 0.15 })),
    ],
    does: () => [
      inHand.round("right", "hanger", "trouserBar", 0.006, { turn: 180 }, at("hangs/leaves")), inHand.round("left", "jacket", "hold", 0.012, { turn: 180 }, at("threads/arrival2")), grips("right", STAGE_START, "hangs/leaves"), grips("left", STAGE_START, "threads/arrival2"),
      // The fronts of both look at the person.
      propAct.brings("shows", BEGIN, [propAct.comes(bar, outAt({ x: -0.05, y: 0.1, z: 0.35 }, AXES.up, AXES.back, CHEST), 0.7, within(8))], at("threads/arrival2")),
      propAct.leads("threads", BEGIN, wear, [[shifted(bar, { x: 0.06, y: -0.08 }), 0.9], [shifted(bar, { x: -0.03, y: -0.03 }), 0.5], [bar, 0.6]], within(8)),
      propAct.joins("jacket hangs", at("threads/arrival2"), { a: wear, b: bar }, null), propAct.home(at("threads/arrival2", 0.1), "left", 0.7),
      propAct.puts({ id: "hangs", from: at("threads/arrival2"), thing: "hanger", base: "hook", on: onRail, arrives: 1.2, clear: 0.08 }),
      seen.apart(wear, bar, "threads/arrival0", { least: 0.09, most: 0.11 }), seen.apart(wear, bar, ["threads/arrival2", "hangs/end"], { most: 0.01 }), seen.apart(hook, onRail, ["hangs/contact", "hangs/end"], { most: 0.01 }),
    ],
  });
}

/** An iron is taken from its heel, goes round on the board twice with one touch of steam, and stands on its heel again. The other palm holds the cloth. */
function irons(): IStagedCase {
  const { clothesIron, ironingBoard } = AutoMovieArchetypeIroningSet.REFERENCE;
  const [z, board, press] = [0.48, ironingBoard.height, clothesIron.buttonTravel];
  const [sole, button] = [onPart("iron", "soleplate"), onPart("iron", "steamButtonPad")];
  /** The heel looks down and the handle toward the person. */
  const stand = outAt({ x: -0.41, y: 0.8775, z }, AXES.up, AXES.back);
  /** Metres to the left and ahead over the board, with the nose to the left. */
  const on = outAt({ x: 0.02, y: board, z }, AXES.up, AXES.right);
  const first = shifted(on, { x: -0.03, z: 0.12 });
  return companyCase("housework-iron", {
    seconds: 0.3 + 0.9 + 0.15 + 0.8 + 2.1 + 0.9 + 0.2 + 0.6 + 0.2,
    things: () => [
      // The rest for the iron is at the right hand and the nose of the board at the left one.
      lying(AutoMovieArchetypeIroningSet.create({ location: here(), id: "board", kind: "ironingBoard", ...ironingBoard }), { at: { x: 0.3, y: 0, z }, facing: 90, fixed: true }),
      loose(AutoMovieArchetypeIroningSet.create({ location: here(), id: "iron", kind: "clothesIron", ...clothesIron })),
    ],
    does: () => [
      propAct.takes({
        id: "takes", from: BEGIN, thing: "iron", base: "heelRest", lies: stand, grip: worked(barGrip.join("right", { on: onPart("iron", "handle"), radius: 0.015, hold: "firm" })), arrives: 0.9,
        // The thumb is left to the button.
        closes: { digits: ["Index", "Middle", "Ring", "Little"], open: "cupped" }, holds: at("stands/leaves"), carry: propAct.comes(facing(sole), first, 0.8, within(4)),
      }),
      propAct.slides({
        id: "irons", from: at("takes/end"), on, end: sole, arrives: 0.1, tilt: 2, attitude: { type: "keyed", keys: [{ at: at("contact"), rotation: { x: 0, y: 0, z: 0, w: 1 } }] },
        points: [[-0.03, 0.12], [-0.03, -0.14, 0.4], [0.03, -0.14, 0.1], [0.03, 0.12, 0.4], [-0.03, 0.12, 0.1], [-0.03, -0.14, 0.4], [0.03, -0.14, 0.1], [0.03, 0.12, 0.4], [-0.03, 0.12, 0.1]],
      }),
      propAct.drives({ id: "steams", from: at("irons/contact", 0.5), join: { a: button, b: facing(onPart("a", "rightThumbPad")), hold: nearly(60) }, joint: ["iron", "steamButton"], arrives: 0.3, values: [[press, 0.1], [press, 0.5], [0, 0.1]], lasts: 0.05 }),
      ...steadies("holds the cloth", "left", BEGIN, { a: outAt({ x: 0.42, y: board, z: 0.4 }, AXES.up, AXES.ahead), b: facing(onPart("a", "leftPalm")), hold: nearly(10) }, 0.9, "irons/end"),
      propAct.puts({ id: "stands", from: at("irons/end"), thing: "iron", base: "heelRest", on: stand, arrives: 0.9, clear: 0.05, returns: { arrives: 0.6 } }),
      seen.past(sole, on, seen.UP, ["irons/contact", "irons/end"], { least: -0.003, most: 0.003 }), seen.past("leftPalm", sole, seen.LEFT, ["irons/contact", "irons/end"], { least: 0.15 }),
      seen.past(sole, onPart("iron", "heelRest"), seen.UP, ["stands/contact", "stands/end"], { least: 0.1 }),
    ],
  });
}

/** Metres from the bench to the soil, from the person to the plants, and from the soil to the rose. */
const [SOIL, PLANTS, GAP] = [TOP + 0.2, 0.86, 0.15] as const;

/** The rose of the can at a place across the plants while the can is tipped ahead by some degrees, and the seconds since the place before. */
type IPoured = readonly [x: number, tipped: number, when: number];

/** The rose goes from place to place above the soil and the can tips and comes level: `<id>` and `<id> tips`, each with `arrival0` and so on. */
function poured(id: string, from: IAutoMovieInstantReference, stops: readonly [IPoured, ...IPoured[]]): readonly IAutoMovieStagingStatement[] {
  const [first, ...others] = stops;
  const rose = ([x, , when]: IPoured): propAct.IStop => [outAt({ x, y: SOIL + GAP, z: PLANTS }, AXES.up, AXES.ahead), when];
  const tipped = ([, degrees, when]: IPoured): propAct.IStop => {
    const angle: number = (degrees * Math.PI) / 180;
    return [outAt({ x: 0, y: 0, z: 0 }, { x: 0, y: Math.cos(angle), z: Math.sin(angle) }, { x: 0, y: -Math.sin(angle), z: Math.cos(angle) }), when];
  };
  return [propAct.leads(id, from, onPart("can", "roseHead"), [rose(first), ...others.map(rose)], ANYHOW), propAct.leads(`${id} tips`, from, onPart("can"), [tipped(first), ...others.map(tipped)], { ...within(4), ...ANYWHERE })];
}
const ANYWHERE: IAutoMovieDirections = { x: { type: "open" }, y: { type: "open" }, z: { type: "open" } };
const can = () => AutoMovieArchetypeWateringCan.create({ location: here(), id: "can", ...AutoMovieArchetypeWateringCan.REFERENCE });

/** Two plants are watered one after the other, and the can goes back to its place. */
function watersPlants(): IStagedCase {
  const [spot, tilt, sweep, place] = [workBench.spot(-0.32, 0.55), 30, 0.04, [-0.12, 0.18] as const];
  const plant = (x: number): readonly [IPoured, ...IPoured[]] => [[x + sweep, 0, 1], [x + sweep, tilt, 0.6], [x - sweep, tilt, 0.5], [x + sweep, tilt, 0.5], [x - sweep, tilt, 0.5], [x + sweep, tilt, 0.5], [x + sweep, 0, 0.6]];
  const rose = onPart("can", "roseHead");
  return companyCase("housework-water-plants", {
    seconds: 0.3 + 0.8 + 0.3 + 2 * 4.2 + 0.9 + 0.2 + 0.7, boxes: [workBench()], things: () => [lying(can(), { at: workBench.place(-0.32, 0.55) })],
    does: () => [
      propAct.takes({ id: "takes", from: BEGIN, thing: "can", grip: worked(barGrip.join("right", { on: onPart("can", "topHandle"), radius: 0.011, hold: "firm" })), lies: spot, arrives: 0.8, clear: 0.1, closes: { digits: ["Thumb", "Index", "Middle", "Ring", "Little"], open: "cupped" }, holds: at("puts/leaves") }),
      ...poured("pours", at("takes/end"), [...plant(place[0]), ...plant(place[1])]), propAct.puts({ id: "puts", from: at("pours/arrival13"), thing: "can", on: spot, arrives: 0.9, clear: 0.1, returns: { arrives: 0.6 } }),
      seen.moved(rose, "pours/arrival1", "pours/arrival2", { least: 2 * sweep - 0.01 }, AXES.right), seen.moved(onPart("can", "rearHandle"), "pours/arrival0", "pours/arrival1", { least: 0.15 }, seen.UP),
      seen.moved(rose, "pours/arrival0", "pours/arrival7", { least: 0.28, most: 0.32 }, seen.LEFT),
    ],
  });
}

/** The can is in the right hand from the begin, and the left palm bears its rear handle while it pours. */
function watersWithBoth(): IStagedCase {
  const [x, tilt, sweep, rear] = [-0.05, 25, 0.03, onPart("can", "rearHandle")];
  return companyCase("housework-water-both-hands", {
    seconds: 0.3 + 1.2 + 0.6 + 1.4 + 0.6 + 0.9, boxes: [workBench()], things: () => [loose(can())],
    does: () => [
      inHand.round("right", "can", "topHandle", 0.011), grips("right"), ...steadies("bears", "left", BEGIN, { a: rear, b: facing(onPart("a", "leftPalm")), hold: nearly(35) }, 0.9, "pours/arrival4"),
      ...poured("pours", BEGIN, [[x + sweep, 0, 1.2], [x + sweep, tilt, 0.6], [x - sweep, tilt, 0.7], [x + sweep, tilt, 0.7], [x + sweep, 0, 0.6]]),
      seen.apart("leftPalm", rear, ["bears/contact", "bears/end"], { most: 0.03 }), seen.moved(rear, "pours/arrival0", "pours/arrival1", { least: 0.12 }, seen.UP),
    ],
  });
}

const { REFERENCE: COVERING, create: createCovering } = AutoMovieArchetypeWindowCovering;
const covering = (kind: "curtain" | "blinds", x: number, joint: string): IPlacedModel => {
  const params = { location: here(), id: kind };
  return lying(kind === "curtain" ? createCovering({ ...params, kind, ...COVERING.curtain }) : createCovering({ ...params, kind, ...COVERING.blinds }), { at: { x, y: 0, z: 0.5 }, facing: 180, fixed: true, values: [{ of: joint, value: 0 }] });
};

/** One hand takes a part of a thing that stands in the room, moves its joint through values after a fifth of a second, lets go and goes home. */
function operates(name: string, { side = "right", join, joint: [thing, of], values, things, also = [], sees }: {
  readonly side?: AutoMovieHumanSide;
  readonly join: IAutoMovieMotionJoin;
  readonly joint: readonly [thing: string, of: string];
  readonly values: readonly [propAct.IWorked, ...propAct.IWorked[]];
  readonly things: () => readonly IPlacedModel[];
  readonly also?: readonly IAutoMovieStagingStatement[];
  readonly sees: readonly IAutoMovieStagingStatement[];
}): IStagedCase {
  return companyCase(name, {
    seconds: 0.3 + 0.8 + 0.2 + values.reduce((sum, [, when]) => sum + when, 0) + 0.2 + 0.6 + 0.3, things,
    does: () => [
      jointKept(thing, of, 0, { until: at("moves/contact") }), propAct.drives({ id: "moves", from: BEGIN, join, joint: [thing, of], arrives: 0.8, values: [[0, 0.2], ...values], lasts: 0.2 }), jointKept(thing, of, values.at(-1)![0], { from: at("moves/end") }),
      grips(side, BEGIN, "moves/end"), propAct.home(at("moves/end"), side, 0.6), ...also, ...sees,
    ],
  });
}

/** Both edges of a curtain are drawn apart. That of its own left side is at the right hand. */
function drawsCurtains(): IStagedCase {
  const [way, right, left] = [0.42, onPart("curtain", "leftDrawEdge"), onPart("curtain", "rightDrawEdge")];
  const give = { type: "bounded", least: -40, most: 40 } as const;
  /** The palm looks ahead at the edge from before it, with the fingers up. */
  const edge = (side: AutoMovieHumanSide): IAutoMovieMotionJoin =>
    worked(gripOf({ side, on: side === "right" ? right : left, out: side === "right" ? AXES.ahead : AXES.back, fingers: AXES.left, hold: { turnX: give, turnY: give, turnZ: give } }));
  return operates("housework-curtains", {
    join: edge("right"), joint: ["curtain", "track"], values: [[way, 1.2]], things: () => [covering("curtain", 0, "track")],
    also: [grips("left", BEGIN, "moves/end"), ...steadies("left draws", "left", BEGIN, edge("left"), 0.8, "moves/end")],
    sees: [seen.moved(right, "moves/contact", "moves/value1", { least: way - 0.01 }, AXES.right), seen.moved(left, "moves/contact", "moves/value1", { least: way - 0.01 }, AXES.left)],
  });
}

/** One hand draws a curtain by its wand, and both edges go. */
function drawsByWand(): IStagedCase {
  const [way, wand] = [0.3, onPart("curtain", "wand")];
  return operates("housework-curtain-wand", {
    join: barGrip.join("right", { on: wand, radius: 0.005 }), joint: ["curtain", "track"], values: [[way, 1]], things: () => [covering("curtain", 0, "track")],
    sees: [seen.moved(wand, "moves/contact", "moves/value1", { least: way - 0.01 }, AXES.right), seen.moved(onPart("curtain", "rightDrawEdge"), "moves/contact", "moves/value1", { least: way - 0.01 }, AXES.left)],
  });
}

/** The wand of a blind is turned, held, and turned back in part. */
function tiltsBlinds(): IStagedCase {
  const wand = onPart("blinds", "tiltWand");
  return operates("housework-blinds-tilt", {
    join: barGrip.join("right", { on: wand, radius: 0.005 }), joint: ["blinds", "slatTilt"], values: [[40, 0.6], [40, 0.4], [10, 0.5]], things: () => [covering("blinds", 0.3, "slatTilt")],
    sees: [seen.apart("rightPalm", wand, ["moves/contact", "moves/value3"], { most: 0.06 })],
  });
}

/** The cord of a blind is drawn down, and the lower bar goes up. */
function liftsBlinds(): IStagedCase {
  const [way, cord, bar] = [0.4, onPart("blinds", "liftCord"), onPart("blinds", "bottomBar")];
  return operates("housework-blinds-lift", {
    side: "left", join: barGrip.join("left", { on: cord, radius: 0.003, turn: 180 }), joint: ["blinds", "cordPull"], values: [[way, 1]], things: () => [covering("blinds", -0.3, "cordPull")],
    sees: [seen.moved(cord, "moves/contact", "moves/value1", { least: way - 0.01 }, AXES.down), seen.moved(bar, "moves/contact", "moves/value1", { least: way - 0.01 }, seen.UP)],
  });
}

/** A sash is pushed up by its handle, with the other palm on its lower rail. */
function raisesSash(): IStagedCase {
  const [way, handle] = [0.35, onPart("window", "handle")];
  return operates("housework-window", {
    join: barGrip.join("right", { on: handle, radius: 0.01, turn: 180 }), joint: ["window", "sash"], values: [[way, 1.3]],
    things: () => [lying(AutoMovieArchetypeWindow.create({ location: here(), id: "window", kind: "hung", width: 0.9, height: 1.05, sillHeight: 0.914, mass: 40, travel: 0.4 }, 1), { at: { x: 0, y: 0, z: 0.55 }, facing: 180, fixed: true, values: [{ of: "sash", value: 0 }] })],
    // The rail is two centimetres behind the handle.
    also: steadies("left pushes", "left", BEGIN, { a: shifted(handle, { x: -0.2, y: -0.02 }), b: facing(onPart("a", "leftPalm")), hold: nearly(40) }, 0.8, "moves/end"),
    sees: [seen.moved(handle, "moves/contact", "moves/value1", { least: way - 0.01 }, seen.UP), seen.moved("leftPalm", "moves/contact", "moves/value1", { least: way - 0.02 }, seen.UP)],
  });
}

/** A wall mirror before the person. */
const mirror = (bottom: number, z: number): IPlacedModel => lying(AutoMovieArchetypeMirror.create({ location: here(), id: "mirror", kind: "wall", size: "24x36", bottom, mass: 9 }), { at: { x: 0, y: 0, z }, facing: 180, fixed: true });
const GLASS: IAutoMovieFrameReference = onPart("mirror", "face");

/** Metres to the left of the person and up from the middle of the glass, whose own axes run right and down. */
const onGlass = (left: number, up: number, off: number = 0): IAutoMovieFrameReference => facing(shifted(GLASS, { x: -left, y: off, z: -up }));
const wiped = (left: number, up: number, when: number = 0): propAct.IPoint => [-left, -up, when];

/** A cloth goes over a mirror from side to side and down, and then round on one spot. */
function polishesMirror(): IStagedCase {
  const [side, clear, radius, row, down] = [0.14, 0.06, 0.05, 0.64, 0.24];
  const cloth = onPart("cloth", "face");
  const round = (x: number, z: number): IAutoMovieFrameReference => onGlass(-0.05 - x, -0.15 - z);
  return companyCase("housework-mirror", {
    seconds: 0.3 + 0.9 + 3 * row + 2 * down + 0.3 + 0.4 + 0.2 + 1.8 + 0.3 + 0.3, things: () => [mirror(0.95, 0.55), loose(AutoMovieArchetypeCleaning.create({ location: here(), id: "cloth", kind: "cloth" }, 1))],
    does: () => [
      inHand.pinched("cloth", { site: "grip", before: { y: 0.01 } }), propAct.shapes("lies flat", STAGE_START, "right", FINGERS.flat, 0.2, null),
      propAct.slides({ id: "wipes", from: BEGIN, on: GLASS, end: cloth, arrives: 0.9, tilt: 3, points: [wiped(side, 0.2), wiped(-side, 0.2, row), wiped(-side, 0.1, down), wiped(side, 0.1, row), wiped(side, 0, down), wiped(-side, 0, row)] }),
      propAct.leads("crosses", at("wipes/end"), cloth, [[onGlass(-side, 0, clear), 0.3], [onGlass(-0.05 - radius, -0.15, clear), 0.4], [round(radius, 0), 0.2]], nearly(8)),
      propAct.rounds({ id: "buffs", from: at("crosses/arrival2"), end: cloth, places: propAct.circle(round, radius), count: 3, seconds: 0.6, hold: nearly(5) }), propAct.leads("leaves", at("buffs/end"), cloth, [[onGlass(-0.05 - radius, -0.15, clear), 0.3]], nearly(12)),
      seen.past(cloth, GLASS, seen.AHEAD, ["wipes/contact", "wipes/end"], { least: -0.003, most: 0.003 }), seen.moved(cloth, "wipes/contact", "wipes/end", { least: 0.19 }, AXES.down),
      seen.past(cloth, GLASS, seen.AHEAD, ["buffs/begin", "buffs/end"], { least: -0.005, most: 0.005 }), seen.past(cloth, GLASS, AXES.back, "leaves/arrival0", { least: clear - 0.01 }),
    ],
  });
}

/** The bare palm goes down one column of a mirror and, after a step to the left, down the next one. */
function wipesColumns(): IStagedCase {
  const [column, top, clear, step, palm] = [-0.12, 0.25, 0.06, 0.3, onPart("a", "rightPalm")];
  const wipes = (id: string, from: IAutoMovieInstantReference, left: number, arrives: number): readonly IAutoMovieStagingStatement[] => [
    propAct.slides({ id, from, on: GLASS, end: palm, arrives, tilt: 10, points: [wiped(left, top), wiped(left, -top, 1.2)] }), seen.moved(palm, `${id}/contact`, `${id}/end`, { least: 2 * top - 0.02 }, AXES.down),
  ];
  const strides = { seconds: 0.5, steps: SIDES.map((side) => ({ side, to: facing(shifted(held(onPart("a", `${side}Sole`), STAGE_START), { x: -step })) })) } as const;
  const [first, second] = strides.steps;
  return companyCase("housework-pane-columns", {
    seconds: 5.4, persons: [{ id: "a", moves: true }], things: () => [mirror(0.9, 0.5)],
    does: () => [
      standsUntil("a", at("strides/begin")), ...wipes("wipes", BEGIN, column, 0.9), propAct.leads("leaves", at("wipes/end"), palm, [[onGlass(column, -top, clear), 0.3]], nearly(20)),
      stepsTo({ id: "strides", from: at("leaves/arrival0"), seconds: strides.seconds, steps: [first!, second!] }), ...wipes("wipes on", at("strides/land1"), column + step, 0.7),
      seen.moved("leftSole", "strides/begin", "strides/land1", { least: step - 0.02 }, seen.LEFT), seen.moved("rightSole", "strides/begin", "strides/land2", { least: step - 0.02 }, seen.LEFT),
    ],
  });
}

/** Metres of each stroke along the floor and of each step, and seconds of the strokes out and back. */
const [STROKE, STEP] = [0.3, 0.3] as const;

/** The left foot goes ahead with the first stroke out and the right one with the second, while the feet stand for the strokes back. */
function goesOut(from: IAutoMovieInstantReference, out: number, back: number): readonly IAutoMovieStagingStatement[] {
  const [seconds, swings] = [0.5, 0.39];
  const ahead = (side: AutoMovieHumanSide): IAutoMovieFrameReference => facing(shifted(held(onPart("a", `${side}Sole`), STAGE_START), { z: STEP }));
  const waits: number = 0.35;
  return [
    standsUntil("a", at("strides/begin")), stepsTo({ id: "strides", from, seconds, steps: [{ side: "left", to: ahead("left"), waits }, { side: "right", to: ahead("right"), waits: out + back - swings }] }),
    seen.moved("leftSole", "strides/begin", "strides/land1", { least: STEP - 0.02 }, seen.AHEAD), seen.moved("rightSole", "strides/begin", "strides/land2", { least: STEP - 0.02 }, seen.AHEAD),
  ];
}

/** A mop or a broom goes out and back twice, half a step farther the second time. */
function cleansWay(kind: floorTool.IKind): IStagedCase {
  const [near, out, back] = [0.55, 0.8, 0.6];
  const far: number = near + 0.5 * STEP;
  const head = onPart(kind, "face");
  return companyCase(`housework-${kind === "mop" ? "mop" : "sweep"}-way`, {
    seconds: 0.3 + 0.8 + 2 * (out + back) + 0.4, persons: [{ id: "a", moves: true }], things: () => [floorTool.thing(kind)],
    does: () => [
      ...floorTool.holds(kind), ...floorTool.strokes(kind, "cleans", BEGIN, [[0, near, 35, 0.8], [0, near + STROKE, 25, out], [0, far, 35, back], [0, far + STROKE, 25, out], [0, far, 35, back]]), ...goesOut(at("cleans/contact"), out, back),
      seen.moved(head, "cleans leans/arrival0", "cleans leans/arrival1", { least: STROKE - 0.02 }, seen.AHEAD), seen.moved(head, "cleans leans/arrival2", "cleans leans/arrival3", { least: STROKE - 0.02 }, seen.AHEAD),
    ],
  });
}

/** One hand sends the head of a cleaner out and back twice, half a step farther the second time. */
function vacuumsWay(): IStagedCase {
  const [out, back, near, across] = [0.9, 0.7, 0.75, -0.2];
  const { REFERENCE } = AutoMovieArchetypeVacuumCleaner;
  const [far, head] = [0.5 * STEP, onPart("cleaner", "floorHead")];
  return companyCase("housework-vacuum-way", {
    seconds: 0.3 + 0.8 + 2 * (out + back) + 0.4, persons: [{ id: "a", moves: true }],
    things: () => [lying(AutoMovieArchetypeVacuumCleaner.create({ location: here(), id: "cleaner", ...REFERENCE }, 1), { at: { x: across, y: 0, z: near }, values: [{ of: "neckHinge", value: 40 }] })],
    does: () => [
      inHand.round("right", "cleaner", "handle", REFERENCE.handleDiameter / 2), grips("right"),
      propAct.slides({ id: "cleans", from: BEGIN, on: shifted(onPart("ground", "top"), { x: across, z: near }), end: head, arrives: 0.8, tilt: 3, points: [[0, 0], [0, STROKE, out], [0, far, back], [0, far + STROKE, out], [0, far, back]] }),
      ...goesOut(at("cleans/contact"), out, back), seen.moved(head, "cleans/contact", "cleans/end", { least: far - 0.02, most: far + 0.02 }, seen.AHEAD),
    ],
  });
}
