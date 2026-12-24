import { AutoMovieArchetypeFingerRing, AutoMovieArchetypeHat, AutoMovieArchetypeNecktie, AutoMovieArchetypeSpectacles, AutoMovieArchetypeWatch } from "@automovie/archetypes";
import type { IAutoMovieFrameOffset, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieModelDeclaration, IAutoMovieStagingStatement, IAutoMovieStagingValue } from "@automovie/interface";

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
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AXES } from "./AXES";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { gripOf } from "./gripOf";
import { handAt } from "./handAt";
import { handCase } from "./handCase";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { pair } from "../../../internal/expression/pair";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { skinWay } from "./skinWay";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";
import { wornOn } from "./wornOn";

/**
 * Glasses, a hat, a necktie, a ring and a watch that the person wears and puts right.
 *
 * All metres, degrees and seconds are chosen.
 */
export function wornCases(): readonly IStagedCase[] {
  return [...glasses(), ...hats(), ...ties(), ring(), ...watches()];
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);

/** A worn thing that one hand, or both, moves to another place on the body. */
interface IAdjusted {
  readonly thing: () => IPlacedModel;
  readonly id: string;
  readonly from: IAutoMovieFrameReference;
  readonly to: IAutoMovieFrameReference;
  readonly grip: IGrip;

  /** The left hand at the thing meanwhile. */
  readonly second?: IGrip;

  /** Seconds until the hand is there, of the move, and back. */
  readonly pace: readonly [reach: number, move: number, back: number];
  readonly more?: number;
  readonly also?: readonly IAutoMovieStagingStatement[];
}

/** The site of the thing, the way out of it toward the palm, and the fingers. */
type IGrip = readonly [site: string, fingers: gripOf.IHand["fingers"], out?: gripOf.IHand["out"]];

function gripAt(thing: string, [site, fingers, out = AXES.up]: IGrip, side: "left" | "right" = "right"): IAutoMovieMotionJoin {
  return gripOf({ side, on: onPart(thing, site), out, fingers: fingers! });
}

/** The same grip with the thing first, for an end that moves a joint of it. */
function worked(thing: string, grip: IGrip, side?: "left" | "right"): IAutoMovieMotionJoin {
  const { a, b, hold } = gripAt(thing, grip, side);
  return { a: b, b: a, ...(hold === undefined ? {} : { hold }) };
}

function adjusted(name: string, { thing, id, from, to, grip, second, pace: [reach, move, back], more = 0, also = [] }: IAdjusted): IStagedCase {
  return companyCase(name, {
    seconds: 0.3 + reach + 0.15 + move + 0.2 + back + more + 0.4, things: () => [thing()],
    does: () => [
      wornOn.wears(id, from, at("takes/lifts")),
      propAct.takes({ id: "takes", from: BEGIN, thing: id, grip: gripAt(id, grip), lies: null, arrives: reach, holds: at("puts/leaves") }),
      propAct.puts({ id: "puts", from: at("takes/end"), thing: id, on: to, base: "wear", arrives: move, clear: 0.001, returns: { arrives: back } }),
      ...(second === undefined ? [] : [
        propAct.shapes("left pinches", BEGIN, "left", FINGERS.pinched, reach, at("puts/leaves")),
        AutoMovieMotionContact.hold({ ...gripAt(id, second, "left"), id: "left holds", location: here(), from: BEGIN, arrives: reach, lasts: at("puts/leaves"), lead: 0, stance: UNSTATED }),
        propAct.home(at("left holds/end"), "left", back),
      ]),
      ...also,
    ],
  });
}

function placed(declaration: IAutoMovieModelDeclaration, values?: readonly IAutoMovieStagingValue[]): IPlacedModel {
  const { body, ...others } = placeModel({ declaration, at: { x: 0, y: 0, z: 0 } });
  return { ...others, body: { ...body, ...(body.start === undefined || values === undefined ? {} : { start: { ...body.start, values } }) } };
}

function glasses(): readonly IStagedCase[] {
  const thing = () => placed(AutoMovieArchetypeSpectacles.create({ location: here(), id: "glasses", ...AutoMovieArchetypeSpectacles.REFERENCE }, 1));
  const shared = { thing, id: "glasses" } as const;
  // From below, with the bridge between the pads.
  const bridge: IGrip = ["grip", AXES.back];
  const peers: playRows.IShown = { "head.flexion": 10, ...pair({ eyeLookUp: 0.6, browOuterUp: 0.4 }), browInnerUp: 0.3 };
  return [
    adjusted("habit-push-glasses", {
      ...shared, from: wornOn.nose({ up: -0.015, ahead: 0.008 }), to: wornOn.nose(), grip: bridge, pace: [0.5, 0.3, 0.45],
      also: [seen.moved(onPart("glasses", "wear"), "takes/contact", "puts/leaves", { least: 0.01, most: 0.02 }, seen.UP)],
    }),
    adjusted("habit-peer-over-glasses", {
      ...shared, from: wornOn.nose(), to: wornOn.nose({ up: -0.018, ahead: 0.01 }), grip: bridge, pace: [0.5, 0.35, 0.45], more: 1.2,
      also: [
        playRows("peers", 0.95, [[0, still(peers)], [0.35, peers], [1.45, peers], [0.4, still(peers)]]),
        seen.apart(onPart("glasses", "wear"), "noseBridge", ["puts/leaves", "peers/key2"], { least: 0.015, most: 0.026 }),
      ],
    }),
    adjusted("habit-straighten-glasses", {
      ...shared, from: wornOn.nose(), to: wornOn.nose({ up: 0.004 }), grip: ["rightTempleGrip", AXES.ahead], second: ["leftTempleGrip", AXES.back], pace: [0.5, 0.3, 0.45],
    }),
    folds(), chews(),
    handCase("habit-mime-glasses", { strokes: skinWay.through({ sides: ["left"], end: "IndexPad", fingers: FINGERS.one, tilt: 60 }, [{ on: "noseBridge", arrives: 0.4, lasts: 0.3 }]) }),
  ];

  /** They come off ahead and down, and the left hand folds one temple after the other. */
  function folds(): IStagedCase {
    // The bridge looks ahead and stands upright.
    const before = (y: number, z: number): IAutoMovieFrameOffset => shifted(worldAt({ x: 0, y, z }), undefined, turnedBy("x", 90));
    const front = onPart("glasses", "grip");
    const tips = (side: "left" | "right", when: string, within: Parameters<typeof seen.apart>[3]) => seen.apart(onPart("glasses", `${side}TempleTip`), front, when, within);
    return companyCase("habit-fold-glasses", {
      seconds: 5.4, things: () => [thing()],
      does: () => [
        wornOn.wears("glasses", wornOn.nose(), at("takes/lifts")),
        propAct.takes({ id: "takes", from: BEGIN, thing: "glasses", grip: gripAt("glasses", ["rightRimGrip", AXES.left]), lies: null, arrives: 0.5 }),
        propAct.passes("lowers", at("takes/end"), [comesTo(front, before(1.58, 0.32), 0.4), comesTo(front, before(1.25, 0.34), 0.6)]),
        propAct.shapes("pinches", at("takes/end"), "left", FINGERS.pinched, 0.6, at("folds right/end")),
        propAct.drives({ id: "folds left", from: at("lowers/end"), join: worked("glasses", ["leftTempleGrip", AXES.back], "left"), joint: ["glasses", "leftTemple"], arrives: 0.35, values: [[90, 0.35]], lasts: 0.05 }),
        // The left hand presses the far temple in from its outer side.
        propAct.drives({ id: "folds right", from: at("folds left/end"), join: worked("glasses", ["rightTempleGrip", AXES.ahead], "left"), joint: ["glasses", "rightTemple"], arrives: 0.35, values: [[90, 0.35]], lasts: 0.05 }),
        propAct.home(at("folds right/end"), "left", 0.5),
        tips("left", "folds left/value0", { most: 0.1 }), tips("right", "folds left/value0", { least: 0.11 }), tips("right", "folds right/value0", { most: 0.1 }),
      ],
    });
  }

  /** The end of a temple goes to the lips. */
  function chews(): IStagedCase {
    const ponders: playRows.IShown = { ...FACES.thoughtful, "head.flexion": -2, "head.abduction": -5 };
    return companyCase("habit-chew-glasses", {
      seconds: 3.4, things: () => [inHand.placed(thing())],
      does: () => [
        inHand.pinched("glasses", { site: "grip", fingers: AXES.back }), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, null),
        propAct.brings("chews", BEGIN, [propAct.comes(facing(onPart("glasses", "rightTempleTip")), onPart("a", "mouth"), 0.8, tilted(90))], 1.2), propAct.home(at("chews/end"), "right", 0.6),
        playRows("ponders", 0.3, [[0, still(ponders)], [0.8, ponders], [1.2, ponders], [0.6, still(ponders)]]),
      ],
    });
  }
}

/** A brim is held from its edge with the thumb below it. */
function hats(): readonly IStagedCase[] {
  const thing = () => placed(AutoMovieArchetypeHat.create({ location: here(), id: "hat", style: "brimHat", width: 0.32, height: 0.11, depth: 0.176, thickness: 0.003, mass: 0.14 }, 1));
  const front: IGrip = ["frontBrim", AXES.left, AXES.back];
  const side: IGrip = ["grip", AXES.down, AXES.back];
  const hat = (name: string, from: number, to: number, grip: IGrip, within: Parameters<typeof seen.moved>[3], second?: IGrip): IStagedCase => adjusted(`habit-${name}`, {
    thing, id: "hat", from: wornOn.crown({ tips: from }), to: wornOn.crown({ tips: to }), grip, ...(second === undefined ? {} : { second }), pace: [0.6, 0.35, 0.6],
    also: [seen.moved(onPart("hat", "frontBrim"), "takes/contact", "puts/leaves", within, seen.UP)],
  });
  return [
    hat("pull-brim", 0, 12, front, { most: -0.02 }), hat("pull-brim-at-side", 0, 12, side, { most: -0.02 }), hat("tilt-hat-back", 0, -15, front, { least: 0.025 }),
    hat("seat-hat", -15, 0, side, { most: -0.025 }, ["leftBrim", AXES.down, AXES.ahead]),
  ];
}

/** The knot goes along the blade that hangs behind. */
function ties(): readonly IStagedCase[] {
  const { create, REFERENCE } = AutoMovieArchetypeNecktie;
  // The place in the band faces up, and the front of the tie looks ahead.
  const neck: IAutoMovieFrameOffset = shifted(shifted(onPart("a", "nape"), undefined, turnedBy("x", -90)), undefined, turnedBy("y", 180));
  const tie = (way: string, starts: number, values: readonly [propAct.IWorked, ...propAct.IWorked[]], settle: number, wears: playRows.IShown, within: Parameters<typeof seen.moved>[3], steady: boolean = false): IStagedCase => {
    const slides: number = values.reduce((sum, [, when]) => sum + when, 0);
    return companyCase(`habit-tie-${way}`, {
      seconds: 1.9 + slides + settle, things: () => [placed(create({ location: here(), id: "tie", kind: "necktie", ...REFERENCE.necktie }, 1), [{ of: "knotDrop", value: starts }])],
      does: () => [
        wornOn.wears("tie", neck), propAct.shapes("pinches", BEGIN, "right", FINGERS.pinched, 0.6, at("slides/end")),
        propAct.drives({ id: "slides", from: BEGIN, join: worked("tie", ["knot", { x: 0.8, y: 0, z: 0.6 }]), joint: ["tie", "knotDrop"], arrives: 0.6, values, lasts: settle }),
        propAct.home(at("slides/end"), "right", 0.6), playRows("wears", 0.3, [[0, still(wears)], [0.6, wears], [slides + settle, wears], [0.6, still(wears)]]),
        ...(steady ? [
          propAct.shapes("left pinches", BEGIN, "left", FINGERS.pinched, 0.6, at("slides/end")),
          AutoMovieMotionContact.hold({
            ...gripAt("tie", ["narrowBlade", { x: 0.6, y: 0, z: 0.8 }, AXES.down], "left"), id: "steadies", location: here(), from: BEGIN, arrives: 0.6, lasts: at("slides/end"), lead: 0, stance: UNSTATED,
          }),
          propAct.home(at("slides/end"), "left", 0.6),
        ] : []),
        seen.moved(onPart("tie", "knot"), "slides/contact", way === "straighten" ? "slides/value0" : "slides/end", within, seen.UP),
      ],
    });
  };
  return [
    tie("tighten", 0.04, [[0, 0.6]], 0.2, { "head.flexion": -6 }, { least: 0.035 }, true),
    tie("loosen", 0, [[0.02, 0.25], [0.015, 0.2], [0.045, 0.35]], 0.2, { ...FACES.exasperated, "head.flexion": -8, "head.abduction": 6 }, { most: -0.04 }),
    tie("straighten", 0, [[0.006, 0.2], [0, 0.25]], 0.15, { "head.flexion": -4 }, { most: -0.004 }),
  ];
}

/** The left hand before the waist with its back up, until a moment. */
function shows(until: string, reach: number = 0.6): readonly IAutoMovieStagingStatement[] {
  return [
    propAct.brings("shows", BEGIN, [comesTo(onPart("a", "leftPalm"), handAt("left", { out: limbs.arm(0.05), up: limbs.arm(-0.26), ahead: limbs.arm(0.4), fingers: { x: -0.9, y: 0, z: 0.4 }, palm: { x: 0, y: -1, z: -0.1 } }), reach)], at(until)),
    propAct.shapes("eases", BEGIN, "left", FINGERS.eased, reach, at(until)), propAct.home(at("shows/end"), "left", 0.6),
  ];
}

/** The band is turned to and fro on the finger. */
function ring(): IStagedCase {
  const [turns, degrees, pace] = [3, 60, 0.35];
  // On the first bone of the finger, with the hole along it.
  const finger: IAutoMovieFrameOffset = shifted({ type: "aimed", from: onPart("a", "leftRingProximal"), axis: { x: 0, y: -1, z: 0 }, toward: onPart("a", "leftRingIntermediate") }, { y: -0.018 });
  const [first, ...others] = Array.from({ length: turns }).flatMap(() => [[degrees, pace], [0, pace]] as const);
  return companyCase("habit-twist-ring", {
    seconds: 4, things: () => [placed(AutoMovieArchetypeFingerRing.create({ location: here(), id: "ring", circumference: 0.058, wire: 0.002, mass: 0.004 }))],
    does: () => [
      wornOn.wears("ring", finger), ...shows("twists/end"), propAct.shapes("pinches", BEGIN, "right", FINGERS.pinched, 0.6, at("twists/end")),
      propAct.drives({ id: "twists", from: BEGIN, join: worked("ring", ["rightGrip", AXES.down, AXES.ahead]), joint: ["ring", "spin"], arrives: 0.7, values: [first!, ...others], lasts: 0.2 }),
      propAct.home(at("twists/end")), seen.apart(onPart("ring", "wear"), "leftRingPad", ["twists/contact", "twists/end"], { most: 0.08 }),
    ],
  });
}

function watches(): readonly IStagedCase[] {
  const thing = () => placed(AutoMovieArchetypeWatch.create({ location: here(), id: "watch", wristDiameter: 0.062, thickness: 0.002, strapWidth: 0.018, crownDiameter: 0.007, crownSide: "right" }, 1));
  const [turns, degrees, pace] = [4, 40, 0.35];
  const [first, ...others] = Array.from({ length: turns }).flatMap(() => [[degrees, pace / 2], [0, pace / 2]] as const);
  return [
    adjusted("habit-nudge-watch", {
      thing, id: "watch", from: wornOn.wrist(), to: wornOn.wrist(0.012), grip: ["grip", AXES.ahead], pace: [0.7, 0.3, 0.5],
      also: [...shows("puts/leaves"), seen.apart(onPart("watch", "wear"), "leftWrist", ["puts/leaves", "puts/end"], { least: 0.009, most: 0.015 })],
    }),
    companyCase("habit-wind-watch", {
      seconds: 3.4, things: () => [thing()],
      does: () => [
        wornOn.wears("watch", wornOn.wrist()), ...shows("winds/end"), propAct.shapes("pinches", BEGIN, "right", FINGERS.pinched, 0.6, at("winds/end")),
        propAct.drives({ id: "winds", from: BEGIN, join: worked("watch", ["crownPinch", AXES.right]), joint: ["watch", "crown"], arrives: 0.7, values: [first!, ...others], lasts: 0.2 }),
        propAct.home(at("winds/end")),
      ],
    }),
  ];
}
