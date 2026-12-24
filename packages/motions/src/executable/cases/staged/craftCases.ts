import {
  AutoMovieArchetypeClayWorkpiece, AutoMovieArchetypeCraftTool, AutoMovieArchetypeEasel, AutoMovieArchetypeHandSaw, AutoMovieArchetypePalette, AutoMovieArchetypePotteryWheel, AutoMovieArchetypeSculptingStand, AutoMovieArchetypeWoodStock,
  AutoMovieArchetypeWoodworkingTool,
} from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { bounded } from "../../../internal/statement/bounded";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { danceWay } from "./danceWay";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { laidOn } from "./laidOn";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { propAct } from "./propAct";
import { seated } from "./seated";
import { standingCase } from "./standingCase";
import { standsUntil } from "./standsUntil";
import { tilted } from "../../../internal/whole-body/tilted";
import { workBench } from "./workBench";

/**
 * Hands and tools at a craft: a brush between palette and canvas, clay on a wheel and on a stand, a
 * saw, a sanding block and a tape on a plank.
 *
 * All places, degrees and seconds are chosen. The wall on the wheel stays round while it is drawn up, so it
 * is a part that slides. The saw goes to and fro at one depth, since a stroke sinks it by about a millimetre.
 */
export function craftCases(): readonly IStagedCase[] {
  return [painted(), thrown(), smeared(), carved(), sawn(), sanded(), measured()];
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);

/** The tip of a tool meets a surface nearly square and may turn about the length of the tool. */
const POINTING: IAutoMovieDirections = { turnX: bounded(40), turnY: bounded(40), turnZ: { type: "open" } };

/** A place on a surface, metres along its axes and off it, whose `+Z` goes into the surface as the length of a tool does. */
function into(surface: IAutoMovieFrameReference, x: number, z: number, off: number = 0): IAutoMovieFrameReference {
  return shifted(surface, { x, y: off, z }, turnedBy("x", 90));
}

/** The head turns to a place until the eyes reach it with ease, for so many seconds. `null`, to the end. */
function looks(id: string, from: IAutoMovieInstantReference, toward: IAutoMovieFrameReference, lasts: number | null): IAutoMovieStagingGroup {
  return AutoMovieMotionReach.look({ id, location: here(), from, frame: onPart("a", "head"), axis: AXES.ahead, toward, within: 15, arrives: 0.4, lasts });
}

/** A row of dabs, a sweep across and a fine line with the little finger on the canvas, each with fresh paint, and then some steps back with a tilted head. */
function painted(): IStagedCase {
  const [tip, canvas, face] = [onPart("brush", "tip"), onPart("easel", "canvas"), onPart("palette", "face")] as const;
  /** Once round in the paint, 12 mm about a place on the palette. */
  const dips = (n: number, from: IAutoMovieInstantReference): readonly IAutoMovieStagingStatement[] => [
    propAct.leads(`to paint${n}`, from, tip, [[into(face, 0.012, 0.03, 0.03), 0.6], [into(face, 0.012, 0.03), 0.2]], POINTING),
    propAct.rounds({ id: `dip${n}`, from: at(`to paint${n}/end`), end: tip, places: propAct.circle((x, z) => into(face, x, 0.03 + z), 0.012), count: 1, seconds: 0.8, hold: POINTING }),
    looks(`sees paint${n}`, from, face, 1.5), looks(`sees canvas${n}`, at(`dip${n}/end`), canvas, 1.6), seen.apart(tip, into(face, 0, 0.03), `dip${n}/end`, { most: 0.014 }),
  ];
  const strokes = (id: string, n: number, stops: Parameters<typeof propAct.leads>[3]): IAutoMovieStagingGroup => propAct.leads(id, at(`dip${n}/end`), tip, stops, POINTING);
  const dab = (x: number, z: number, off: number): readonly [IAutoMovieFrameReference, number] => [into(canvas, x, z, off), 0.2];
  const off = (when: string, least: number) => seen.past(tip, canvas, AXES.back, when, { least, most: least + 0.02 });
  return companyCase("craft-paint-at-easel", {
    seconds: 14.2, persons: [{ id: "a", moves: true }],
    things: () => [
      placeModel({ declaration: AutoMovieArchetypeEasel.create({ location: here(), id: "easel", width: 0.5, height: 0.6, centre: 1.25, mass: 4 }), at: { x: 0, y: 0, z: 0.62 }, fixed: true }),
      inHand.loose(AutoMovieArchetypeCraftTool.create({ location: here(), id: "brush", kind: "paintbrush" })), inHand.loose(AutoMovieArchetypePalette.create({ location: here(), id: "palette", kind: "palette" })),
    ],
    does: () => [
      inHand.pinched("brush", { site: "grip" }), inHand.pinched("palette", { side: "left", site: "grip" }), propAct.keeps("holds the palette", STAGE_START, propAct.comes(face, worldAt({ x: 0.1, y: 1, z: 0.3 }), 0.6, propAct.nearly(5))),
      ...dips(1, BEGIN), strokes("dabs", 1, [[into(canvas, -0.05, 0.02, 0.02), 0.7], dab(-0.05, 0.02, 0), dab(-0.03, 0.03, 0.02), dab(-0.01, 0.035, 0), dab(0.01, 0.04, 0.02), dab(0.03, 0.05, 0), dab(0.03, 0.05, 0.06)]),
      ...dips(2, at("dabs/end")), strokes("sweep", 2, [[into(canvas, 0.08, -0.04, 0.06), 0.6], dab(0.08, -0.04, 0), [into(canvas, -0.12, -0.04), 0.9], dab(-0.12, -0.04, 0.06)]),
      ...dips(3, at("sweep/end")), strokes("detail", 3, [[into(canvas, -0.03, -0.02, 0.06), 0.6], dab(-0.03, -0.02, 0), [into(canvas, -0.02, -0.02), 1], dab(-0.02, -0.02, 0.06)]),
      // The little finger lies on the canvas below the fine line.
      propAct.presses("steadies", at("dip3/end"), "rightLittleTip", [[shifted(canvas, { x: -0.07, z: -0.08 }), 0.75, 1.05]], { clear: 0.03, hold: propAct.ANYHOW }),
      off("dabs/arrival1", -0.01), off("dabs/arrival2", 0.01), off("dabs/arrival3", -0.01), off("dabs/arrival5", -0.01), off("dabs/end", 0.05), off("sweep/arrival2", -0.01), off("sweep/end", 0.05), off("detail/arrival2", -0.01), seen.moved(tip, "sweep/arrival1", "sweep/arrival2", { least: 0.19, most: 0.21 }),
      standsUntil("a", at("detail/end")),
      danceWay.steps({
        id: "backs", from: at("detail/end"), lift: 0.04, steps: [
          { name: "back", at: 0.8, side: "right", foot: { z: -0.25 } }, { name: "backed", at: 1.3, side: "left", foot: { z: -0.25 } }, { name: "returns", at: 2.9, side: "left", foot: {} }, { name: "returned", at: 3.4, side: "right", foot: {} },
        ],
      }),
      looks("appraises", at("backs/back"), canvas, 1.6), AutoMovieMotionPosture.show({ id: "tilts", location: here(), from: at("backs/back"), bends: [{ coordinate: { body: "a", of: "head", axis: "abduction" }, value: 8, spread: 3 }], arrives: 0.5, lasts: 1.2 }),
      ...SIDES.map((side) => seen.moved(`${side}Sole`, "backs/begin", "backs/stood", { most: limbs.leg(0.021) })), seen.past("leftEar", "rightEar", AXES.down, "tilts/arrival", { least: limbs.leg(0.011) }),
    ],
  });
}

/** The axis of the wheel from a seated potter, metres of the clay round it, and of its open middle. */
const AXIS: number = 0.68;
const [OUT, IN] = [0.06, 0.052] as const;

/** The palms centre the clay, the thumbs open it, the fingers draw its wall up, and the palms stroke that wall. The elbows are on the thighs. */
function thrown(): IStagedCase {
  /** A surface of each hand beside the axis, which it looks toward or away from. */
  const both = (end: string, beside: number, up: number, arrives: number, looks: 1 | -1, fingers: { readonly y: number; readonly z: number }, sides: readonly AutoMovieHumanSide[] = SIDES) => sides.map((side) => {
    const out: number = outOf(side);
    return propAct.comes(onPart("a", `${side}${end}`), outAt({ x: out * beside, y: TOP + up, z: AXIS }, { x: looks * out, y: 0, z: 0 }, { x: 0, ...fingers }), arrives, propAct.nearly(30));
  });
  const passes = (id: string, from: IAutoMovieInstantReference, ...stops: readonly (readonly ReturnType<typeof propAct.comes>[])[]): readonly IAutoMovieStagingGroup[] => SIDES.map((side, index) => {
    const [first, ...others] = stops.map((stop) => stop[index]!);
    return propAct.passes(`${side} ${id}`, from, [first!, ...others]);
  });
  const ahead = { y: -0.2, z: 1 } as const;

  const raised = onPart("wheel", "outside");
  const middle = worldAt({ x: 0, y: TOP, z: AXIS });
  return seated(standingCase("craft-throw-on-wheel", 12.2, () => [
    AutoMovieMotionPosture.play({ id: "spins", location: here(), from: STAGE_START, body: "wheel", pace: { type: "keyed" }, keys: [{ when: 0, values: [{ of: "head", value: 0 }] }, { when: 11.4, values: [{ of: "head", value: 10260 }] }] }),
    // The wall comes up with the fingers.
    AutoMovieMotionPosture.play({ id: "rises", location: here(), from: STAGE_START, body: "wheel", pace: { type: "eased" }, keys: [{ when: 0, values: [{ of: "raise", value: 0 }] }, { when: 6.1, values: [{ of: "raise", value: 0 }] }, { when: 2.4, values: [{ of: "raise", value: 0.07 }] }] }),
    ...passes("centres", BEGIN, both("Palm", OUT, -0.04, 1, -1, ahead), both("Palm", OUT, -0.04, 1.6, -1, ahead)),
    ...passes("opens", at(STAGE_START.id, 2.9), both("ThumbPad", 0.015, -0.01, 0.8, 1, ahead), both("ThumbPad", IN, -0.01, 1.6, 1, ahead)),
    // The left fingers are inside and the right ones outside the same wall.
    ...SIDES.map((side) => {
      const [first, second] = ([[-0.015, 0.8], [0.055, 2.4]] as const).map(([up, arrives]) => {
        const place = { x: side === "left" ? -IN : -OUT, y: TOP + up, z: AXIS };
        return propAct.comes(onPart("a", `${side}MiddlePad`), outAt(place, side === "left" ? AXES.right : AXES.left, side === "left" ? { x: 0, y: -1, z: 0.3 } : { x: 0, y: -0.4, z: 1 }), arrives, propAct.nearly(35));
      });
      return propAct.passes(`${side} pulls`, at(STAGE_START.id, 5.3), [first!, second!]);
    }),
    ...passes("shapes", at(STAGE_START.id, 8.5), both("Palm", OUT, -0.01, 0.8, -1, ahead), both("Palm", OUT, 0.03, 1.6, -1, ahead)),
    ...SIDES.map((side) => AutoMovieMotionContact.hold({ ...laidOn(["a", `${side}Elbow`], ["a", `${side}ThighFront`], { tilt: 80 }), id: `${side} elbow rests`, location: here(), from: BEGIN, arrives: 1, lead: 1, lasts: 9.9, stance: UNSTATED })),
    ...SIDES.map((side) => propAct.home(at(STAGE_START.id, 11.2), side, 0.7)), looks("sees the clay", STAGE_START, middle, null),
    ...SIDES.flatMap((side) => {
      const way = side === "left" ? AXES.left : AXES.right;
      return [
        ...["centres", "shapes"].map((act) => seen.past(`${side}Palm`, middle, way, `${side} ${act}/arrival0`, { least: OUT - 0.005, most: OUT + 0.008 })), seen.past(`${side}ThumbPad`, middle, way, `${side} opens/arrival0`, { least: 0.01, most: 0.02 }),
        seen.moved(`${side}MiddlePad`, `${side} pulls/arrival0`, `${side} pulls/end`, { least: limbs.arm(0.113), most: limbs.arm(0.129) }, AXES.up),
      ];
    }),
    seen.moved(raised, "rises/key1", "rises/end", { least: 0.069 }, AXES.up),
  ], undefined, () => [placeModel({ declaration: AutoMovieArchetypePotteryWheel.create({ location: here(), id: "wheel" }), at: { x: 0, y: 0, z: AXIS }, fixed: true })]));
}

const STAND = AutoMovieArchetypeSculptingStand.REFERENCE;
const { cylinder } = AutoMovieArchetypeClayWorkpiece.REFERENCE;
const RADIUS: number = cylinder.bellyDiameter / 2;

/** Half the metres of a mark across the near face of the clay, and how far the clay stands out in its middle. */
const HALF: number = 0.02;
const CHORD: number = Math.sqrt(RADIUS ** 2 - HALF ** 2);

/** A stand ahead of the sculptor with its edge at the left, and clay on its disc. */
function stand(): readonly IPlacedModel[] {
  return [
    placeModel({ declaration: AutoMovieArchetypeSculptingStand.create({ location: here(), id: "stand", ...STAND }), at: { x: 0, y: 0, z: 0.45 }, facing: 90, fixed: true }),
    inHand.loose(AutoMovieArchetypeClayWorkpiece.create({ location: here(), id: "clay", kind: "cylinder", ...cylinder })),
  ];
}
const onDisc = (): IAutoMovieStagingGroup => inHand.holds("clay", { a: onPart("clay", "baseMount"), b: facing(onPart("stand", "top")) });

/** An end crosses the near face of the clay at a height over the disc, along its curve, and comes off again. */
function marks(id: string, from: IAutoMovieInstantReference, end: IAutoMovieFrameReference, up: number, turned: (place: Parameters<typeof worldAt>[0]) => IAutoMovieFrameReference, hold: IAutoMovieDirections): IAutoMovieStagingGroup {
  const on = (x: number, z: number) => turned({ x, y: STAND.height + up, z: 0.45 - z });
  return propAct.leads(id, from, end, [[on(-HALF, CHORD + 0.04), 0.6], [on(-HALF, CHORD), 0.15], [on(0, RADIUS), 0.45], [on(HALF, CHORD), 0.45], [on(HALF, CHORD + 0.04), 0.2]], hold);
}
const rim = (): gripOf.IHand => ({ side: "left", on: onPart("stand", "edge") });

/** The thumb smears the clay twice, and the other hand turns the stand between. */
function smeared(): IStagedCase {
  const thumb = onPart("a", "rightThumbPad");
  const flat = (place: Parameters<typeof worldAt>[0]) => outAt(place, AXES.ahead, { x: 0.6, y: 0.8, z: 0 });
  const [first, second] = [marks("mark1", BEGIN, thumb, 0.09, flat, propAct.nearly(40)), marks("mark2", at("turns/value1"), thumb, 0.075, flat, propAct.nearly(40))];
  const edge = onPart("stand", "edge");
  return companyCase("craft-smear-clay-by-thumb", {
    seconds: 6, things: stand,
    does: () => [
      onDisc(), first, second, propAct.home(at("mark2/end")), looks("sees the clay", STAGE_START, onPart("clay", "rimTop"), null),
      propAct.drives({ id: "turns", from: BEGIN, join: propAct.worked(gripOf(rim())), joint: ["stand", "turn"], arrives: 0.5, values: [[0, 1.4], [35, 0.6]], lasts: at("mark2/end") }), propAct.home(at("turns/end"), "left"),
      // The disc turns between the marks and stands while the thumb is on the clay.
      seen.moved(edge, "mark1/arrival1", "mark1/arrival3", { most: 0.002 }), seen.moved(edge, "turns/value0", "turns/value1", { least: 0.095 }, AXES.back), seen.moved(edge, "mark2/arrival1", "mark2/arrival3", { most: 0.002 }),
      ...(["mark1", "mark2"] as const).map((mark, index) => seen.past(thumb, worldAt({ x: 0, y: STAND.height + (index === 0 ? 0.09 : 0.075), z: 0.45 - RADIUS }), AXES.ahead, `${mark}/arrival2`, { least: -0.003, most: 0.003 })),
    ],
  });
}

/** The loop of a tool goes over the same place, and the other hand keeps the stand from turning. */
function carved(): IStagedCase {
  const tip = onPart("loop", "tip");
  return companyCase("craft-carve-clay-with-loop", {
    seconds: 3.2, things: () => [...stand(), inHand.loose(AutoMovieArchetypeCraftTool.create({ location: here(), id: "loop", kind: "loopTool" }))],
    does: () => [
      onDisc(), inHand.pinched("loop", { site: "grip" }), marks("mark1", BEGIN, tip, 0.09, worldAt, POINTING), propAct.home(at("mark1/end")), looks("sees the clay", STAGE_START, onPart("clay", "rimTop"), null),
      ...propAct.steadies("steadies", "left", BEGIN, gripOf(rim()), 0.5, "mark1/end"), jointKept("stand", "turn", 0),
      seen.moved(tip, "mark1/arrival1", "mark1/arrival3", { least: 2 * HALF - 0.002 }, AXES.left), seen.past(tip, worldAt({ x: 0, y: 0, z: 0.45 - CHORD }), AXES.back, "mark1/arrival4", { least: 0.035 }),
    ],
  });
}

const PLANK = { ...AutoMovieArchetypeWoodStock.REFERENCE.board, hold: 0.6 } as const;
const plank = (place: { readonly x: number; readonly y: number }, turn: number): IPlacedModel =>
  placeModel({ declaration: AutoMovieArchetypeWoodStock.create({ location: here(), id: "plank", kind: "board", ...PLANK }), at: { ...place, z: 0.5 }, facing: turn, fixed: true });

/** Six strokes at 45 degrees over two sawhorses, with the right foot back and the left palm on the plank. */
function sawn(): IStagedCase {
  const horse = AutoMovieArchetypeWoodStock.REFERENCE.sawhorse;
  const [slope, stroke, count, cycle] = [Math.SQRT1_2, 0.26, 6, 0.9] as const;
  const teeth = onPart("saw", "face");
  const line = { x: 0.07 - PLANK.length / 2 + PLANK.cut, y: horse.height + PLANK.thickness, z: 0.5 };
  /** The blade goes ahead and down, and its teeth look into the wood. */
  const along = (far: number) => outAt({ x: line.x, y: line.y - far * slope, z: line.z + far * slope }, { x: 0, y: -1, z: -1 }, AXES.left);
  const done: number = 1.3 + count * cycle;
  return companyCase("craft-saw-plank", {
    seconds: done + 1.6, persons: [{ id: "a", moves: true }],
    things: () => [
      ...([["near", 0.02], ["far", 0.52]] as const).map(([id, x]) => placeModel({ declaration: AutoMovieArchetypeWoodStock.create({ location: here(), id, kind: "sawhorse", ...horse }), at: { x, y: 0, z: 0.62 }, facing: 90, fixed: true })),
      plank({ x: 0.07, y: horse.height }, 180), inHand.loose(AutoMovieArchetypeHandSaw.create({ location: here(), id: "saw", length: 0.55, blade: 0.42, bladeWidth: 0.1, gripDiameter: 0.028, mass: 0.45 })),
    ],
    does: () => [
      // The thumb lies toward the blade.
      inHand.holds("saw", barGrip.join("right", { on: onPart("saw", "grip"), radius: 0.014, turn: 180, hold: "firm" })), propAct.leads("comes", BEGIN, teeth, [[along(-stroke / 2), 1]], propAct.nearly(3)),
      propAct.rounds({ id: "saws", from: at("comes/end"), end: teeth, places: [[along(stroke / 2), 0.45], [along(-stroke / 2), 1]], count, seconds: cycle, hold: propAct.nearly(3) }),
      propAct.home(at("saws/end"), "right", 0.9), ...propAct.steadies("steadies", "left", BEGIN, { a: onPart("a", "leftPalm"), b: facing(onPart("plank", "grip")), hold: tilted(25) }, 0.9, "saws/end"), looks("sees the line", STAGE_START, onPart("plank", "cutLine"), done),
      danceWay.steps({ steps: [{ name: "back", at: 1.1, side: "right", foot: { z: -0.3 }, rises: -0.054 }, { name: "home", at: done + 0.6, side: "right", foot: {} }], lift: 0.043 }),
      // The teeth stay in the plane of the cut and go the whole stroke, and no part of the thumb comes near them.
      seen.past(teeth, onPart("plank", "cutLine"), AXES.left, ["comes/end", "saws/end"], { least: -0.003, most: 0.003 }), seen.past("leftThumbTip", teeth, AXES.left, ["comes/end", "saws/end"], { least: 0.12 }),
      seen.past("head", "hips", AXES.ahead, "comes/end", { least: limbs.leg(0.216) }), seen.moved("rightSole", "dances/begin", "dances/stood", { most: limbs.leg(0.021) }),
    ],
  });
}

/** Ten quick strokes along the grain, and the dust swept away with the left palm. */
function sanded(): IStagedCase {
  const [cycle, count] = [0.4, 10] as const;
  const [grit, wood] = [onPart("block", "gritFace"), onPart("plank", "grip")] as const;
  const on = (z: number) => facing(shifted(wood, { z }));
  const surface = worldAt({ x: 0, y: workBench.TOP + PLANK.thickness, z: 0.5 });
  const done: number = 1.1 + count * cycle;
  return companyCase("craft-sand-plank", {
    seconds: done + 2.4, boxes: [workBench()],
    things: () => [plank({ x: 0, y: workBench.TOP }, 0), inHand.loose(AutoMovieArchetypeWoodworkingTool.create({ location: here(), id: "block", kind: "sandingBlock", ...AutoMovieArchetypeWoodworkingTool.REFERENCE.sandingBlock }))],
    does: () => [
      inHand.holds("block", { a: onPart("block", "grip"), b: facing(onPart("a", "rightPalm")) }), propAct.leads("comes", BEGIN, grit, [[on(-0.02), 0.8]]),
      propAct.rounds({ id: "sands", from: at("comes/end"), end: grit, places: [[on(0.2), 0.5], [on(-0.02), 1]], count, seconds: cycle }), propAct.home(at("sands/end"), "right", 0.7), looks("sees the work", STAGE_START, wood, done),
      AutoMovieMotionContact.hold({ a: onPart("a", "leftPalm"), b: facing(shifted(surface, { x: 0.33 })), hold: tilted(20), id: "steadies", location: here(), from: BEGIN, arrives: 0.8, lead: 1, lasts: at("sands/end"), stance: UNSTATED }),
      propAct.slides({ id: "sweeps", from: at("sands/end"), on: surface, end: onPart("a", "leftPalm"), arrives: 0.8, points: [[0.02, 0], [0.36, 0, 0.7]] }), propAct.home(at("sweeps/end"), "left", 0.6),
      seen.past(grit, onPart("plank", "top"), AXES.up, ["comes/end", "sands/end"], { least: -0.002, most: 0.002 }), seen.moved("leftPalm", "sweeps/contact", "sweeps/end", { least: limbs.arm(0.569) }, AXES.left),
    ],
  });
}

/** The hook of a tape catches the end of the plank, the case is drawn off to the right, locked, read and let back. */
function measured(): IStagedCase {
  const [ends, length] = [0.3, 0.4] as const;
  const [hook, held] = [onPart("tape", "hookTip"), onPart("tape", "caseGrip")] as const;
  const drawn = (when: number, value: number) => ({ when, values: [{ of: "bladeExtension", value }] as const });
  return companyCase("craft-measure-plank", {
    seconds: 6.2, boxes: [workBench()],
    things: () => [plank({ x: ends - PLANK.length / 2, y: workBench.TOP }, 0), inHand.loose(AutoMovieArchetypeWoodworkingTool.create({ location: here(), id: "tape", kind: "measuringTape", ...AutoMovieArchetypeWoodworkingTool.REFERENCE.measuringTape }))],
    does: () => [
      inHand.holds("tape", { a: held, b: facing(onPart("a", "rightPalm")) }, null),
      // The hook hangs two millimetres over the edge. The blade then goes out as the case goes away from it.
      propAct.brings("hooks", BEGIN, [propAct.comes(hook, facing(shifted(onPart("plank", "measureEnd"), { z: PLANK.thickness / 2 - 0.002 })), 0.9, propAct.nearly(5))], 3.5),
      AutoMovieMotionPosture.play({ id: "draws", location: here(), from: at("hooks/brought"), body: "tape", pace: { type: "eased" }, keys: [drawn(0, 0), drawn(1.2, length), drawn(1.35, length), drawn(0.9, 0)] }),
      propAct.presses("locks", at("draws/key1"), onPart("a", "rightThumbPad"), [[onPart("tape", "bladeLockPad"), 0.25, 1]], { clear: 0.01, hold: propAct.nearly(60) }),
      ...propAct.steadies("steadies", "left", at(STAGE_START.id, 0.8), { a: onPart("a", "leftIndexPad"), b: outAt({ x: ends + 0.001, y: workBench.TOP + PLANK.thickness + 0.006, z: 0.5 }, AXES.right, AXES.ahead), hold: tilted(60) }, 0.5, "draws/end"),
      looks("sees the tape", STAGE_START, held, 4.8), propAct.home(at("hooks/end"), "right", 0.7),
      seen.moved(held, "draws/key0", "draws/key1", { least: length - 0.005 }, AXES.right), seen.moved(held, "draws/key1", "draws/key2", { most: 0.005 }), seen.moved(held, "draws/key2", "draws/key3", { least: length - 0.005 }, AXES.left),
    ],
  });
}

/** Metres from the ground to the top of the clay's wall before it is drawn up. */
const TOP: number = 0.53;
