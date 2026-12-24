import { AutoMovieArchetypeCandle, AutoMovieArchetypeLighter, AutoMovieArchetypeRitualProps, AutoMovieArchetypeTabletopSocialProps } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieModelDeclaration, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { asPerson } from "./asPerson";
import { beat } from "../../../internal/whole-body/beat";
import { bendCase } from "./bendCase";
import { bodySeen as seen } from "./bodySeen";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import type { goesOn } from "./goesOn";
import { handAt } from "./handAt";
import { handCase } from "./handCase";
import { inHand } from "./inHand";
import { joinedPalms } from "./joinedPalms";
import { knelt } from "./knelt";
import { legSeen } from "./legSeen";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { seated } from "./seated";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { still } from "../../../internal/expression/still";
import { tableAt } from "./tableAt";
import { tilted } from "../../../internal/whole-body/tilted";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPose = Omit<setCase.IPosition, "name" | "arrives">;

/**
 * Poses that are held on a seat, on the feet and on the knees, bows and prayers, and a flame and
 * incense on a table.
 *
 * All sizes, degrees and seconds are chosen.
 */
export function ritualCases(): readonly IStagedCase[] {
  return [
    ...meditations(), warrior("one", "left"), warrior("two", "right"), asPerson(tree("thigh"), "f-small"), asPerson(tree("thigh"), "m-tall"), tree("shank"),
    folds("childs-pose"), folds("prostration-mat"), twist(), ...bows(), prayer("sternum"), prayer("claspedChin"), match(), lighter(), incense(),
  ];
}

const LOOSE = [0, 5] as const;
const FREE = { left: {}, right: {} } as const;
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);

/** A calm face with the lids down and the crown long. */
const STILLNESS: playRows.IShown = { ...FACES.serene, "head.flexion": 4 };

/** The body on its seat on the ground with the shanks crossed before it and the knees out. */
const CROSSED: IPose = {
  hips: limbs.legs({ y: -0.9, z: -0.55 }), chest: limbs.legs({ z: -0.57 }), arms: LOOSE, hands: FREE,
  feet: [
    floorWay.raised("leftLowerLeg", limbs.legs({ x: 0.36, y: 0.2, z: -0.3 })), floorWay.raised("rightLowerLeg", limbs.legs({ x: -0.36, y: 0.2, z: -0.3 })), floorWay.raised("leftFoot", limbs.legs({ x: -0.13, y: 0.09, z: -0.22 })), floorWay.raised("rightFoot", limbs.legs({ x: 0.13, y: 0.09, z: -0.11 })),
  ],
};

/** Down onto the seat, and one shank before the other. The position `crossed` ends it. */
function crossed(name: string, positions: readonly setCase.IPosition[], also: readonly IAutoMovieStagingStatement[], contacts: readonly IContact[] = []): IStagedCase {
  const down: floorWay.IWay = floorWay.seated();
  return setCase(name, {
    positions: [...down.positions, { ...CROSSED, name: "crossed", arrives: 1 }, ...positions],
    contacts: [
      ...down.contacts, down.on("seat", null), ...SIDES.flatMap((side) => FOOT_PARTS.map((part) => down.on(`${side}${part}`, "seated"))).filter(({ from, to }) => from !== to),
      // The outer edge of each foot lies on the ground.
      ...SIDES.map((side): IContact => ({ a: onPart("ground", "top"), b: onPart("a", `${side}Heel`), hold: { x: OPEN, y: ZERO, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN }, from: "crossed", to: null, sets: "seated" })), ...contacts,
    ],
    balanced: down.balanced, also,
  });
}

/** Seconds until the shanks are crossed, counted from the begin. */
const SAT: number = setCase.BEGIN + floorWay.seated().positions.reduce((sum, { arrives }) => sum + arrives, 0) + 1;

function meditations(): readonly IStagedCase[] {
  const [settles, holds, releases] = [1.2, 4, 1];
  const onKnees = (end: "HandBack" | "Palm"): NonNullable<setCase.IPosition["meets"]> => SIDES.map((side) => [`${side}${end}`, facing(onPart("a", `${side}Knee`)), tilted(60)] as const);
  const rings: NonNullable<setCase.IPosition["meets"]> = SIDES.map((side) => [`${side}ThumbTip`, facing(onPart("a", `${side}IndexTip`)), tilted(90)] as const);
  const onFloor = (name: string, hands: NonNullable<setCase.IPosition["hands"]>, meets: NonNullable<setCase.IPosition["meets"]>, also: readonly IAutoMovieStagingStatement[]): IStagedCase => {
    const posed: IPose = { ...CROSSED, hands, meets };
    return crossed(name, [{ ...posed, name: "posed", arrives: settles }, { ...posed, name: "kept", arrives: holds }, { ...CROSSED, name: "released", arrives: releases }], [
      playRows("calms", SAT, [[0, still(STILLNESS)], [settles, STILLNESS], [holds, STILLNESS], [releases, still(STILLNESS)]]), ...also,
    ]);
  };
  const onChair = (name: string, end: "HandBack" | "Palm"): IStagedCase => seated(handCase(name, { strokes: [{ arrives: settles, lasts: holds, hands: onSides({ fingers: FINGERS.eased }), meets: onKnees(end) }], back: releases, wears: STILLNESS }));
  return [
    onFloor("ritual-meditate-jnana", onSides({ fingers: { ...FINGERS.ring, Index: [30, 45, 30] } }), [...onKnees("HandBack"), ...rings], [
      // Six breaths a minute.
      AutoMovieMotionPosture.layOver({
        id: "breathes", location: here(), from: STAGE_START, lasts: null, ramp: 1, law: { type: "wave", period: 10, sines: [{ amplitude: 1.5, phase: 0 }] }, on: [{ type: "coordinate", coordinate: { body: "a", of: "chest", axis: "flexion" }, factor: 1 }],
      }),
      ...SIDES.map((side) => seen.past(`${side}Palm`, `${side}HandBack`, seen.UP, ["set/posed", "set/kept"], { least: 0 })),
    ]),
    onChair("ritual-meditate-chair", "HandBack"),
    // The back of one hand lies in the other palm.
    onFloor("ritual-meditate-lap", { left: { fingers: FINGERS.eased, at: { out: 0, up: limbs.arm(-0.43), ahead: limbs.arm(0.35), fingers: { x: -1, y: 0, z: 0 }, palm: AXES.up } }, right: { fingers: FINGERS.eased } }, [["rightHandBack", facing(onPart("a", "leftPalm")), tilted(30)]], [
      seen.past("rightPalm", "leftPalm", seen.UP, ["set/posed", "set/kept"], { least: 0 }), seen.past("leftPalm", "abdomen", seen.AHEAD, "set/posed", { least: 0 }),
    ]),
    onChair("ritual-meditate-own-hands", "Palm"),
  ];
}

/** A long stance over one bent knee, with the arms overhead or level, and back again. */
function warrior(kind: "one" | "two", front: AutoMovieHumanSide): IStagedCase {
  const rear: AutoMovieHumanSide = otherOf(front);
  const out: number = outOf(front);
  const [stride, turn] = kind === "one" ? [0.99, 45] : [1.04, 80];
  // Over a front knee of 85 degrees and a straight rear leg.
  const sunk = kind === "one" ? { y: -0.313, z: 0.681 } : { y: -0.335, z: 0.698 };
  const between: IPose = { hips: limbs.legs({ y: -0.13, z: stride / 2 }), arms: LOOSE };
  const way: stanceWay.IWay = stanceWay.into({ by: limbs.legOf("a"), [rear]: { turn: -out * turn }, [front]: { z: stride }, first: rear, pose: between });
  const turned: number = -out * 45;
  const hips: IAutoMovieMotionPlacing = { frame: onPart("a"), in: held(onPart("a"), STAGE_START), place: limbs.legs({ ...sunk, x: 0 }), facing: turned, spread: { distance: 0.04, angle: 12 } };
  const posed: IPose = kind === "one"
    ? { hips: limbs.legs(sunk), arms: LOOSE, hands: onSides({ fingers: FINGERS.flat, at: { out: limbs.arm(0.26), up: limbs.arm(1.32), ahead: limbs.arm(0.09), fingers: AXES.up, palm: { x: -1, y: 0, z: 0 } } }) }
    // The trunk turns to the side, so that one arm lies over the front leg and the other one behind.
    : { hips: null, arms: LOOSE, feet: [hips, floorWay.raised("chest", limbs.legs({ x: 0, z: sunk.z }))], hands: onSides({ fingers: FINGERS.flat, at: { out: limbs.arm(1.29), up: limbs.arm(0.35), ahead: 0, fingers: { x: 1, y: 0, z: 0 }, palm: AXES.down } }) };
  const back = (side: AutoMovieHumanSide, z: number): readonly setCase.IPosition[] => {
    const over: number = side === "left" ? -0.08 : 0.08;
    return [
      { name: `${side}Loads`, arrives: 0.35, hips: limbs.legs({ x: over }), arms: LOOSE }, { name: `${side}Lifts`, arrives: 0.3, hips: limbs.legs({ x: over, y: -0.02 }), arms: LOOSE, feet: [footRaised(side, limbs.legs({ y: 0.05, z: z / 2 }))] }, { name: `${side}Home`, arrives: 0.3, hips: limbs.legs({ x: over / 2 }), arms: LOOSE },
    ];
  };
  const home = (side: AutoMovieHumanSide): readonly IContact[] => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: `${side}Home`, to: null, sets: null }));
  const spent: number = setCase.BEGIN + way.positions.reduce((sum, { arrives }) => sum + arrives, 0);
  const HELD = ["set/posed", "set/kept"] as const;
  return setCase(`ritual-warrior-${kind}`, {
    positions: [...way.positions, { ...posed, name: "posed", arrives: 1.2 }, { ...posed, name: "kept", arrives: 2 }, { ...between, name: "rises", arrives: 1.2 }, ...back(front, stride), ...back(rear, 0), { name: "closed", arrives: 0.4, hips: {}, arms: LOOSE }],
    contacts: [...way.contacts, ...way.on(`${front}Loads`, [front]), ...way.on(`${rear}Loads`, [rear]), ...SIDES.flatMap(home)],
    balanced: [...way.balanced, { bodies: ["a"], from: "posed", to: "kept" }, { bodies: ["a"], from: `${rear}Home`, to: null }],
    also: [
      legSeen.bent(front, "set/posed", 75, 95), legSeen.bent(rear, "set/posed", -2, 20), seen.moved(`${front}Sole`, "set/begin", "set/stance", { least: limbs.leg(0.66) }, seen.AHEAD),
      ...(kind === "one" ? SIDES.map((side) => seen.past(`${side}Palm`, "crown", seen.UP, HELD, { least: limbs.arm(0.17) })) : [
        playRows("turns", spent, [[0, { "chest.twist": 0, "head.twist": 0 }], [1.2, { "chest.twist": -out * 35, "head.twist": out * 75 }], [2, { "chest.twist": -out * 35, "head.twist": out * 75 }], [1.2, { "chest.twist": 0, "head.twist": 0 }]]),
        seen.past(`${front}Palm`, `${front}ShoulderTop`, seen.AHEAD, HELD, { least: limbs.arm(0.7) }), seen.past(`${rear}Palm`, `${rear}ShoulderTop`, seen.AHEAD, HELD, { most: limbs.arm(-0.7) }),
      ]),
    ],
  });
}

/** One sole lies on the inside of the standing leg, over the knee or below it, and the palms meet over the head. */
function tree(on: "thigh" | "shank"): IStagedCase {
  const over = { hips: limbs.legs({ x: -0.09 }), arms: LOOSE } as const;
  const opens: IAutoMovieMotionPlacing = { frame: onPart("a", "leftLowerLeg"), in: held(onPart("a", "leftUpperLeg"), STAGE_START), place: limbs.legs({ x: on === "thigh" ? 0.35 : 0.22 }), spread: { distance: 0.06, angle: 20 } };
  const braced: IPose = { ...over, feet: [opens] };
  const posed: IPose = { ...braced, ...joinedPalms(FINGERS.flat, { out: 0, up: limbs.arm(1.29), ahead: limbs.arm(0.05), fingers: AXES.up, palm: { x: -1, y: 0, z: 0 } }) };
  const HELD = ["set/posed", "set/kept"] as const;
  return setCase(`ritual-tree-${on}`, {
    positions: [
      { ...over, name: "loads", arrives: 0.5 }, { ...over, name: "lifts", arrives: 0.35, feet: [footRaised("left", limbs.legs({ y: on === "thigh" ? 0.44 : 0.16 }))] }, { ...braced, name: "braced", arrives: 0.35 }, { ...posed, name: "posed", arrives: 1.2 }, { ...posed, name: "kept", arrives: 3 },
      { ...braced, name: "lowered", arrives: 1 }, { ...over, name: "drops", arrives: 0.3, feet: [footRaised("left", limbs.legs({ y: 0.11 }))] }, { ...over, name: "landed", arrives: 0.3 }, { name: "rests", arrives: 0.4, hips: {}, arms: LOOSE },
    ],
    contacts: [
      ...FOOT_PARTS.flatMap((part) => [footing(`right${part}`, {}, { from: "begin", to: null, sets: null }), footing(`left${part}`, {}, { from: "begin", to: "loads", sets: null }), footing(`left${part}`, {}, { from: "landed", to: null, sets: null })]),
      { a: shifted(onPart("a", "rightThighInner"), limbs.legs({ z: on === "thigh" ? 0 : -0.4 })), b: onPart("a", "leftSole"), hold: { x: SOME, y: ZERO, z: SOME, ...tilted(50) }, from: "braced", to: "lowered", sets: "lifts" },
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: null }],
    also: [
      seen.past("leftSole", "rightKnee", seen.UP, HELD, on === "thigh" ? { least: 0.05 } : { most: -0.05 }), seen.past("leftKnee", "leftSole", seen.LEFT, HELD, { least: limbs.leg(0.16) }), seen.past("leftPalm", "crown", seen.UP, HELD, { least: 0 }), legSeen.bent("right", "set/posed", -2, 15),
    ],
  });
}

/** On both knees the palms go ahead to the ground, the seat back to the heels and the brow down, and up again. */
function folds(kind: "childs-pose" | "prostration-mat"): IStagedCase {
  const mat: boolean = kind === "prostration-mat";
  const { prayerMat } = AutoMovieArchetypeRitualProps.REFERENCE;
  const FLOOR: IAutoMovieFrameReference = mat ? onPart("mat", "top") : onPart("ground", "top");
  const pose = (y: number, z: number, chest: { readonly y: number; readonly z: number }) => ({ root: setCase.hipsAt(limbs.legs({ y, z })), named: [floorWay.raised("chest", limbs.legs(chest))] });
  const [propped, folded] = mat ? [pose(-0.55, -0.55, { y: 0.6, z: -0.3 }), pose(-0.66, -0.75, { y: 0.37, z: -0.42 })] : [pose(-0.55, -0.57, { y: 0.57, z: -0.3 }), pose(-0.73, -0.84, { y: 0.34, z: -0.51 })];
  const palm = (side: AutoMovieHumanSide): IContact => ({ ...floorWay.palm(side, limbs.legs({ x: 0.2, z: mat ? 0.13 : 0.2 }), { from: "palms", to: "propped", sets: "begin" }, onPart("ground", "top")), ...(mat ? { a: shifted(FLOOR, undefined), hold: { x: OPEN, y: ZERO, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN } } : {}) });
  const does = (from: IAutoMovieInstantReference): readonly IAutoMovieStagingStatement[] => [
    AutoMovieMotionPassage.course({
      id: "folds", location: here(), from, balanced: [],
      beats: [beat("palms", 0.9, propped), beat("posed", 0.9, folded), beat("kept", 1.5, folded), beat("propped", 0.9, propped), beat("risen", 0.9, pose(-0.49, -0.52, { y: 0.88, z: -0.46 }))],
      contacts: [
        ...SIDES.map(palm),
        // Wherever the brow comes down. On a mat, in its place there.
        { a: mat ? onPart("mat", "foreheadZone") : FLOOR, b: onPart("a", "forehead"), hold: mat ? { x: SOME, y: ZERO, z: SOME, turnX: OPEN, turnY: OPEN, turnZ: OPEN } : { x: OPEN, y: ZERO, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN }, from: "posed", to: "kept", sets: "palms" },
      ],
    }),
    ...SIDES.map((side) => propAct.shapes(`${side} spreads`, from, side, FINGERS.flat, 0.8, at("folds/propped"))),
    seen.moved("forehead", "folds/begin", "folds/posed", { most: limbs.leg(-0.66) }, seen.UP), seen.moved("forehead", "folds/kept", "folds/risen", { least: limbs.leg(0.66) }, seen.UP),
  ];
  return knelt(`ritual-${kind}`, "both", {
    seconds: 5.4, does,
    // Its top is level with the ground, so that the person kneels down on both alike.
    ...(mat ? { things: () => [placeModel({ declaration: AutoMovieArchetypeRitualProps.create({ location: here(), id: "mat", kind: "prayerMat", ...prayerMat }), at: { x: 0, y: -prayerMat.thickness, z: -0.21 }, fixed: true })] } : {}),
  });
}

/** With crossed legs the trunk turns to the left, one hand on that knee and one on the ground behind. */
function twist(): IStagedCase {
  const posed: IPose = { ...CROSSED, hands: { left: { fingers: FINGERS.eased }, right: { fingers: FINGERS.eased } }, meets: [["rightPalm", facing(onPart("a", "leftKnee")), tilted(60)]] };
  const turns: playRows.IShown = { "chest.twist": 40, "head.twist": 20 };
  return crossed("ritual-seated-twist", [{ ...posed, name: "posed", arrives: 1.2 }, { ...posed, name: "kept", arrives: 2 }, { ...CROSSED, name: "released", arrives: 1 }], [
    playRows("turns", SAT, [[0, still(turns)], [1.2, turns], [2, turns], [1, still(turns)]]), seen.past("leftPalm", "leftHip", seen.AHEAD, ["set/posed", "set/kept"], { most: limbs.arm(-0.17) }), seen.past("rightShoulderTop", "leftShoulderTop", seen.AHEAD, ["set/posed", "set/kept"], { least: limbs.leg(0.16) }),
  ], [
    // The fingers point away from the body.
    { a: shifted(onPart("ground", "top"), limbs.legs({ x: 0.18, z: -0.84 }), turnedBy("y", 180)), b: onPart("a", "leftPalm"), hold: tilted(35), from: "posed", to: "kept", sets: "crossed" },
  ]);
}

/** The trunk bends over straight legs, and the hips go back for it. */
function bows(): readonly IStagedCase[] {
  const bow = (name: string, degrees: number, back: number, [lowers, stays, rises]: readonly [number, number, number], hands: Pick<IPose, "hands" | "meets">): IStagedCase => {
    const lean: number = (degrees * Math.PI) / 180;
    const sinks: number = 0.33 * (1 - Math.cos(lean));
    return bendCase(`ritual-bow-${name}`, { stands: 0.5, lowers, stays, rises, low: { hips: limbs.legs({ z: -back }), chest: limbs.legs({ z: 0.31 * Math.sin(lean) - back }), arms: LOOSE, ...hands } }, {
      does: () => [
        playRows("nods", setCase.BEGIN + 0.5, [[0, { "head.flexion": 0 }], [lowers, { "head.flexion": degrees / 3 }], [stays, { "head.flexion": degrees / 3 }], [rises, { "head.flexion": 0 }]]),
        seen.moved("sternum", "set/stood", "set/low", { most: limbs.leg(-sinks) }, seen.UP), seen.moved("sternum", "set/kept", "set/risen", { least: limbs.leg(sinks) }, seen.UP),
      ],
    });
  };
  return [
    bow("casual15", 15, 0.033, [0.45, 0.3, 0.6], { hands: onSides({ fingers: FINGERS.eased }), meets: SIDES.map((side) => [`${side}Palm`, facing(onPart("a", `${side}ThighOuter`)), tilted(40)] as const) }),
    bow("respectful30", 30, 0.055, [0.7, 0.6, 0.9], {
      hands: { left: { fingers: FINGERS.eased, at: { out: 0, up: limbs.arm(-0.56), ahead: limbs.arm(0.28), fingers: { x: -0.5, y: -0.85, z: 0 }, palm: AXES.back } }, right: { fingers: FINGERS.eased } }, meets: [["rightPalm", facing(onPart("a", "leftHandBack")), tilted(30)]],
    }),
    bow("deep45", 45, 0.093, [0.9, 1, 1.2], joinedPalms(FINGERS.flat, { out: 0, up: limbs.arm(0.14), ahead: limbs.arm(0.35), fingers: AXES.up, palm: { x: -1, y: 0, z: 0 } })),
  ];
}

/** On both knees the palms join before the breast, or the hands clasp at the chin, and the head bows. */
function prayer(hands: "sternum" | "claspedChin"): IStagedCase {
  const [joins, holds, parts] = [1, 2, 0.9];
  const clasps: boolean = hands === "claspedChin";
  const fingers = clasps ? FINGERS.clasped : FINGERS.flat;
  const place: handAt.IPlace = clasps ? { from: "head", out: 0, up: limbs.arm(-0.17), ahead: limbs.arm(0.26), fingers: { x: 0, y: 0.9, z: 0.4 }, palm: { x: -1, y: 0, z: 0 } } : { out: 0, up: limbs.arm(0.14), ahead: limbs.arm(0.35), fingers: AXES.up, palm: { x: -1, y: 0, z: 0 } };
  const does: goesOn.IMore["does"] = (from) => [
    propAct.brings("joins", from, [comesTo(onPart("a", "leftPalm"), handAt("left", place), joins), propAct.comes(onPart("a", "rightPalm"), facing(onPart("a", "leftPalm")), joins, tilted(15))], holds),
    ...SIDES.flatMap((side) => [
      propAct.shapes(`${side} fingers`, from, side, fingers, joins, at("joins/end")), propAct.passes(`${side} hand lies down`, at("joins/end"), [propAct.comes(onPart("a", `${side}Palm`), facing(shifted(onPart("a", `${side}ThighFront`), limbs.legs({ z: 0.11 }))), parts, tilted(45))]),
    ]),
    AutoMovieMotionPosture.show({ id: "nods", location: here(), from, arrives: joins, lasts: holds, bends: [{ coordinate: { body: "a", of: "head", axis: "flexion" }, value: 20 }] }), seen.bent("head", "nods/arrival", 18, 22), seen.past("leftPalm", "chin", seen.UP, ["joins/brought", "joins/end"], { most: 0 }),
  ];
  return knelt(`ritual-kneeling-prayer-${hands}`, "both", { seconds: joins + holds + parts + 0.3, does });
}

/** What stands on the table before the person. */
const STAND = { x: -0.1, y: 0.9, z: 0.5 } as const;

/** A thing in the hand from the first second on. */
function carried(declaration: IAutoMovieModelDeclaration) {
  return inHand.placed(placeModel({ declaration, at: { x: 0, y: 0, z: 0 } }));
}

/** A burning place goes to the wick of a candle, stays there and leaves it. */
function kindles(name: string, thing: "match" | "lighter", site: string, declaration: () => IAutoMovieModelDeclaration, hold: Parameters<typeof inHand.pinched>[1], shake: number): IStagedCase {
  const [fire, wick] = [onPart(thing, site), onPart("candle", "light")];
  return companyCase(name, {
    seconds: 2.7 + (shake === 0 ? 0 : shake + 0.4), boxes: [tableAt(STAND)],
    things: () => [carried(declaration()), placeModel({ declaration: AutoMovieArchetypeCandle.create({ location: here(), id: "candle", length: 0.15, diameter: 0.022, mass: 0.05 }), at: STAND, fixed: true })],
    does: () => [
      inHand.pinched(thing, hold), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, null),
      // A centimetre over the wick.
      propAct.brings("catches", BEGIN, [propAct.comes(fire, shifted(wick, { y: 0.01 }), 0.8, tilted(80))], 0.8),
      ...(shake === 0 ? [propAct.home(at("catches/end"), "right", 0.6)] : [
        propAct.brings("clears", at("catches/end"), [comesTo(onPart("a", "rightPalm"), handAt("right", { out: limbs.arm(0.26), up: 0, ahead: limbs.arm(0.43), fingers: { x: -0.2, y: 0.4, z: 0.9 }, palm: { x: -1, y: 0, z: 0 } }), 0.4)], shake), propAct.home(at("clears/end"), "right", 0.6),
        AutoMovieMotionPosture.layOver({
          id: "shakes", location: here(), from: at("clears/brought"), lasts: shake, ramp: 0.1, on: [{ type: "coordinate", coordinate: { body: "a", of: "rightHand", axis: "abduction" }, factor: 1 }], law: { type: "wave", period: 0.25, sines: [{ amplitude: 12, phase: 0 }] },
        }),
      ]),
      seen.apart(fire, wick, ["catches/brought", "catches/end"], { most: 0.012 }), seen.apart(fire, wick, "right hand goes home/end", { least: 0.15 }),
    ],
  });
}

function match(): IStagedCase {
  const { create, REFERENCE } = AutoMovieArchetypeTabletopSocialProps;
  return kindles("ritual-light-match", "match", "head", () => create({ location: here(), id: "match", kind: "matchStick", ...REFERENCE.matchStick }), { site: "grip", fingers: AXES.left }, 0.5);
}

function lighter(): IStagedCase {
  return kindles("ritual-light-lighter", "lighter", "flame", () => AutoMovieArchetypeLighter.create({ location: here(), id: "lighter", model: "J26" }), { site: "grip", fingers: AXES.ahead, before: { y: 0.02, z: 0.04 } }, 0);
}

/** The bare end of a stick goes two centimetres into the ash and stays upright. */
function incense(): IStagedCase {
  const { create, REFERENCE } = AutoMovieArchetypeRitualProps;
  const [ash, tip] = [onPart("burner", "ashSocket"), onPart("incense", "tip")];
  return companyCase("ritual-plant-incense", {
    seconds: 3.1, boxes: [tableAt(STAND)],
    things: () => [carried(create({ location: here(), id: "incense", kind: "incenseStick", ...REFERENCE.incenseStick })), placeModel({ declaration: create({ location: here(), id: "burner", kind: "incenseBurner", ...REFERENCE.incenseBurner }), at: STAND, fixed: true })],
    does: () => [
      inHand.pinched("incense", { site: "grip", at: { x: 0.04, y: 0, z: 0 }, fingers: AXES.ahead }, at("plants/leaves")), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, at("plants/leaves")),
      propAct.puts({ id: "plants", from: BEGIN, thing: "incense", on: shifted(ash, { y: -0.02 }), arrives: 0.5, returns: { arrives: 0.7 }, clear: 0.02, through: [propAct.comes(onPart("incense"), shifted(ash, { y: 0.08 }), 0.9, tilted(10))] }),
      seen.past(tip, ash, seen.UP, "plants/contact", { least: 0.19 }), seen.moved(tip, "plants/leaves", "plants/end", { most: 0.005 }),
    ],
  });
}

const SOME = bounded(0.06) satisfies IAutoMovieDirections["x"];
