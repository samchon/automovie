import { AutoMovieArchetypeHairTie, AutoMovieArchetypeHandkerchief, AutoMovieArchetypeScarf } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieInstantReference } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AXES } from "./AXES";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import type { fingerBends } from "./fingerBends";
import { gripOf } from "./gripOf";
import { handAt } from "./handAt";
import { handCase } from "./handCase";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { pair } from "../../../internal/expression/pair";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { pulsed } from "./pulsed";
import { skinWay } from "./skinWay";
import { standingCase } from "./standingCase";
import { still } from "../../../internal/expression/still";
import { tableAt } from "./tableAt";
import { tilted } from "../../../internal/whole-body/tilted";
import { shoulders } from "../../../internal/expression/shoulders";

/**
 * Hands that go to the own hair, clothes and face out of habit.
 *
 * All sizes, degrees and seconds are chosen. The ends of a scarf are cloth. A lock, a tail, a collar and a coat belong to
 * whoever plays the case and are led by the skin below them, so the hands go the way that they have there.
 */
export function habitCases(): readonly IStagedCase[] {
  return [
    ...tucks(), ...flips(), ...brushes(), ...ties(), ...collars(), ...scarves(), necklace(), sleeves(), ...coats(), ...dusts(), ...pockets(), ...wipes(), ...shades(), ...covers(), ...nails(),
  ];
}


/** The index goes from the temple over the ear and down behind it. The head tilts away from one hand. */
function tucks(): readonly IStagedCase[] {
  const tuck = (mood: string, sides: readonly AutoMovieHumanSide[], tilts: number, [sweep, finish, hold]: readonly [number, number, number], face: playRows.IShown): IStagedCase => handCase(`habit-tuck-hair-${mood}`, {
    strokes: skinWay.through({ sides, end: "IndexPad", fingers: SWEEPING }, [
      { on: "Temple", arrives: 0.4 }, { on: "Ear", arrives: sweep, shift: { y: 0.01, z: 0.035 } }, { on: "Neck", arrives: finish, ...(hold === 0 ? {} : { lasts: hold }) },
    ]),
    wears: { "head.abduction": sides.length === 2 ? 0 : sides[0] === "right" ? tilts : -tilts, ...face },
    also: sides.map((side) => seen.past(`${side}IndexPad`, `${side}Ear`, seen.UP, "gesture/stroke1", { least: 0 })),
  });
  return [tuck("practical", ["right"], 6, [0.3, 0.2, 0], {}), tuck("shy", ["left"], 10, [0.45, 0.35, 0.3], FACES.sheepish), tuck("flirtatious", SIDES, 8, [0.6, 0.5, 0.4], FACES.sly)];
}

/** The head dips and is thrown up and round. */
function flips(): readonly IStagedCase[] {
  const flip = (mood: string, sign: number, [dip, turn, tilt, lift]: readonly [number, number, number, number], [down, whip, hold, settle]: readonly [number, number, number, number], face: playRows.IShown): IStagedCase => {
    const [low, thrown] = [{ ...face, "head.flexion": dip, "head.twist": 0, "head.abduction": 0 }, { ...face, "head.flexion": -lift, "head.twist": sign * turn, "head.abduction": -sign * tilt }];
    return standingCase(`habit-hair-flip-${mood}`, 0.6 + down + whip + hold + settle, () => [playRows("flips", 0.3, [[0, still(low)], [down, low], [whip, thrown], [hold, thrown], [settle, still(low)]])]);
  };
  return [flip("confident", 1, [12, 30, 10, 8], [0.25, 0.28, 0.35, 0.5], FACES.sly), flip("impatient", -1, [8, 25, 6, 5], [0.15, 0.28, 0.15, 0.35], FACES.impatient)];
}

/** Bent fingers comb from the brow over the crown to the nape, or two hands beside each other. */
function brushes(): readonly IStagedCase[] {
  const brush = (mood: string, sides: readonly AutoMovieHumanSide[], nod: number, [comb, rest, finish, hold]: readonly [number, number, number, number], face: playRows.IShown): IStagedCase => {
    const one: boolean = sides.length === 1;
    return handCase(`habit-brush-hair-${mood}`, {
      strokes: skinWay.through({ sides, end: "MiddlePad", fingers: COMBING, tilt: 60 }, [
        { on: one ? "forehead" : "Temple", arrives: 0.45 }, { on: one ? "crown" : "Ear", arrives: comb, ...(rest === 0 ? {} : { lasts: rest }), ...(one ? {} : { shift: { z: 0.09, y: -0.02 } }) },
        { on: one ? "nape" : "Neck", arrives: finish, ...(hold === 0 ? {} : { lasts: hold }) },
      ]),
      wears: { "head.flexion": nod, ...face },
    });
  };
  return [brush("casual", ["right"], -6, [0.45, 0, 0.4, 0], {}), brush("stressed", SIDES, 10, [0.4, 0.9, 0.5, 0.6], FACES.aching), brush("grooming", ["left"], -10, [0.7, 0, 0.6, 0], FACES.smile)];
}

/** A tail of hair is gathered, wound about by the other hand and drawn apart. */
function ties(): readonly IStagedCase[] {
  const TAILED = { from: "head", fingers: { x: -0.8, y: 0.5, z: -0.2 }, palm: { x: -0.4, y: -0.2, z: 1 } } as const;
  const roots = { low: { up: 0.03, ahead: -0.21 }, mid: { up: 0.17, ahead: -0.26 }, high: { up: 0.4, ahead: -0.12 } } as const;
  const placed = (height: keyof typeof roots, out: number, up: number = 0, back: number = 0): handAt.IPlace => ({ ...TAILED, out: limbs.arm(out), up: limbs.arm(roots[height].up + up), ahead: limbs.arm(roots[height].ahead + back) });
  const wound = (height: keyof typeof roots, count: number): readonly (readonly [handAt.IPlace, number])[] => Array.from({ length: count }).flatMap(() => [
    [placed(height, 0.09, 0.09), WRAP / 4], [placed(height, -0.02, 0.03, -0.09), WRAP / 4], [placed(height, 0.09, -0.09), WRAP / 4], [placed(height, 0.16), WRAP / 4],
  ] as const);
  const WRAP: number = 0.45;
  const mimed = (height: "low" | "high"): IStagedCase => {
    const holds = { fingers: GATHERING, at: placed(height, 0.09) };
    return handCase(`habit-tie-hair-mimed-${height}`, {
      strokes: [
        { arrives: 0.5, hands: onSides({ fingers: FINGERS.eased, at: { from: "head", out: limbs.arm(0.16), up: limbs.arm(0.17), ahead: limbs.arm(0.05), fingers: { x: -0.1, y: 0.7, z: -0.7 }, palm: { x: -1, y: 0, z: 0 } } }) },
        { arrives: 0.8, lasts: 0.3, hands: onSides(holds) }, ...wound(height, 2).map(([place, arrives]): handCase.IStroke => ({ arrives, hands: { left: holds, right: { fingers: GATHERING, at: place } } })),
        { arrives: 0.25, lasts: 0.2, hands: onSides({ fingers: GATHERING, at: placed(height, 0.23) }) },
      ],
      back: 0.6, also: [seen.moved("leftPalm", "gesture/stroke9", "gesture/stroke10", { least: limbs.arm(0.052) }, seen.LEFT)],
    });
  };
  const { create, REFERENCE } = AutoMovieArchetypeHairTie;
  const lies = { x: -0.2, y: 0.92, z: 0.45 } as const;
  const palm = (side: AutoMovieHumanSide, place: handAt.IPlace, arrives: number) => comesTo(onPart("a", `${side}Palm`), handAt(side, place), arrives);
  const [first, ...others] = wound("mid", 3).map(([place, arrives], index) => palm("right", place, index === 0 ? 0.5 : arrives));
  return [mimed("low"), mimed("high"), companyCase("habit-tie-hair", {
    seconds: 6.3, boxes: [tableAt({ x: -0.2, y: lies.y, z: 0.5 })], things: () => [placeModel({ declaration: create({ location: here(), id: "tie", kind: "scrunchie", ...REFERENCE.scrunchie }), at: lies })],
    does: () => [
      propAct.shapes("gathers", STAGE_START, "left", GATHERING, 0.8, at("draws/end")),
      propAct.brings("holds the tail", at(STAGE_START.id, 0.3), [palm("left", placed("mid", 0.09), 0.8)], at("draws/begin")),
      propAct.takes({
        id: "takes", from: at("holds the tail/brought"), thing: "tie", lies: worldAt(lies), arrives: 0.7, holds: at("winds/end"), grip: gripOf({ on: onPart("tie", "stretchGripRight") }),
      }),
      propAct.passes("winds", at("takes/end"), [first!, ...others]),
      wornOnHead(),
      propAct.passes("draws", at("winds/end"), [palm("left", placed("mid", 0.23), 0.25)]), propAct.home(at("draws/end"), "left", 0.6), propAct.home(at("winds/end"), "right", 0.6),
      seen.apart(onPart("tie", "hairWear"), "headBack", ["winds/end", "right hand goes home/end"], { most: 0.05 }),
    ],
  })];

  /** The band stays about the root of the tail. */
  function wornOnHead() {
    return { ...inHand.holds("tie", { a: onPart("tie", "hairWear"), b: shifted(onPart("a", "headBack"), { y: 0.03 }) }), from: at("winds/end") };
  }
}

function collars(): readonly IStagedCase[] {
  const [pull, tilt, cycle] = [0.025, 8, 0.5];
  const throat = { on: "throat", shift: { y: 0.004 } } as const;
  return [
    // A finger in the collar pulls it off the throat, and the head bends away from the hand.
    handCase("habit-tug-collar", {
      strokes: skinWay.through({ sides: ["right"], end: "IndexPad", fingers: HOOKED }, [{ ...throat, arrives: 0.4 }, ...skinWay.rubs(throat, { on: "throat", shift: { y: pull } }, 2, cycle)]),
      wears: { "head.abduction": tilt, ...FACES.sheepish }, also: [1, 3].map((n) => seen.apart("rightIndexPad", "throat", `gesture/stroke${n}`, { least: pull - 0.01, most: pull + 0.01 })),
    }),
    handCase("habit-adjust-lapels", {
      strokes: [
        { arrives: 0.45, lasts: 0.1, hands: onSides({ fingers: GATHERING, at: { ...LAPEL, up: limbs.arm(0.14) } }) }, { arrives: 0.25, lasts: 0.3, hands: onSides({ fingers: GATHERING, at: { ...LAPEL, out: limbs.arm(0.11), up: limbs.arm(0.09) } }) },
      ],
      wears: { "head.flexion": -6, ...FACES.determined }, also: SIDES.map((side) => seen.moved(`${side}Palm`, "gesture/stroke0", "gesture/stroke1", { most: limbs.arm(-0.035) }, seen.UP)),
    }),
  ];
}

/** An end goes over the other shoulder, and a tight one is drawn down. */
function scarves(): readonly IStagedCase[] {
  const { create, REFERENCE } = AutoMovieArchetypeScarf;
  const [scarf, wear, neck] = [
    () => inHand.loose(create({ ...REFERENCE.singleLoop, location: here(), id: "scarf", sheet: { fabric: { bending: 5e-5, warp: 4000, weft: 3000 }, source: "Chosen for a scarf of woven wool" } })),
    onPart("scarf", "wear"), (y: number, z: number) => shifted(onPart("a", "neck"), limbs.arms({ y, z })),
  ];
  const worn = (until: IAutoMovieInstantReference | null) => propAct.joins("scarf is worn", STAGE_START, { a: wear, b: neck(0.1, 0) }, until);
  const drawn = { out: limbs.arm(0.12), up: limbs.arm(0.3), ahead: limbs.arm(0.3), fingers: { x: -0.6, y: 0.75, z: 0 }, palm: AXES.back } as const;
  return [
    handCase("habit-wrap-scarf", {
      beside: () => [scarf()],
      strokes: [
        { arrives: 0.4, lasts: 0.1, hands: { right: { fingers: GATHERING, at: { ...LAPEL, up: limbs.arm(0.03) } } } }, { arrives: 0.55, lasts: 0.15, hands: { right: { fingers: GATHERING, at: { out: limbs.arm(-0.28), up: limbs.arm(0.43), ahead: limbs.arm(0.3), fingers: { x: -0.9, y: 0.4, z: -0.1 }, palm: AXES.back } } } },
      ],
      wears: { "head.flexion": 6 }, also: [
        worn(null), propAct.joins("hand has the end", at("gesture/stroke0"), { a: onPart("scarf", "rightTail"), b: shifted(onPart("a", "rightPalm"), gripOf.PINCH), hold: propAct.ANYHOW, closes: 0.1 }, at("gesture/stroke1", 0.1)),
        seen.past("rightPalm", "sternum", seen.LEFT, "gesture/stroke1", { least: limbs.arm(0.14) }),
      ],
    }),
    handCase("habit-loosen-scarf", {
      beside: () => [scarf()],
      strokes: [{ arrives: 0.45, lasts: 0.1, hands: onSides({ fingers: GATHERING, at: drawn }) }, { arrives: 0.4, lasts: 0.15, hands: onSides({ fingers: GATHERING, at: { ...drawn, up: limbs.arm(0.16) } }) }],
      wears: { "head.flexion": -6 }, also: [
        // The loop comes down and ahead with the hands and stays there.
        worn(at("gesture/stroke0", 0.1)), propAct.keeps("loosens", at("gesture/stroke0", 0.1), propAct.comes(wear, neck(0.04, 0.05), 0.4, propAct.within(15))),
        seen.moved("rightPalm", "gesture/stroke0", "gesture/stroke1", { least: limbs.arm(-0.17), most: limbs.arm(-0.11) }, seen.UP),
      ],
    }),
  ];
}

/** A pendant slides to and fro on the breastbone. */
function necklace(): IStagedCase {
  const rests = { on: "sternum" } as const;
  return handCase("habit-fidget-necklace", {
    // The +X of a site that looks ahead with its +Z up runs to the left.
    strokes: skinWay.through({ sides: ["right"], end: "IndexPad", fingers: FINGERS.pinched, tilt: 60 }, [{ ...rests, arrives: 0.4 }, ...skinWay.rubs(rests, { on: "sternum", shift: { x: -0.03 } }, 3, 0.8)]),
    wears: { "head.flexion": 6, "head.abduction": 4, ...FACES.thoughtful }, also: [seen.moved("rightIndexPad", "gesture/stroke0", "gesture/stroke1", { most: limbs.arm(-0.035) }, seen.LEFT)],
  });
}

/** Each sleeve is folded twice from the wrist toward the elbow by the other hand. */
function sleeves(): IStagedCase {
  const shown: handAt.IPlace = { out: limbs.arm(0.12), up: limbs.arm(-0.14), ahead: limbs.arm(0.57), fingers: { x: -0.5, y: 0.2, z: 1 }, palm: { x: -0.3, y: 1, z: 0 } };
  const folds = (arm: AutoMovieHumanSide): readonly handCase.IStroke[] => {
    // Arms from the wrist toward the elbow, and the seconds of the way there.
    const on = ([up, arrives]: readonly [number, number]): handCase.IStroke => ({
      arrives, hands: { [arm]: { fingers: FINGERS.eased, at: shown }, [otherOf(arm)]: { fingers: FINGERS.pinched } },
      meets: [[`${otherOf(arm)}IndexPad`, facing(shifted(onPart("a", `${arm}Wrist`), limbs.arms({ y: 0.02, x: arm === "left" ? -up : up }))), tilted(70)]],
    });
    return [on([0.02, 0.5]), on([0.12, 0.5]), on([0.12, 0.3]), on([0.26, 0.5])];
  };
  const [first, ...others] = [...folds("left"), ...folds("right")];
  return handCase("habit-roll-sleeves", {
    strokes: [first!, ...others], wears: { "head.flexion": 14, ...FACES.determined },
    also: [["left", 3], ["right", 7]].map(([arm, n]) => seen.apart(`${otherOf(arm as AutoMovieHumanSide)}IndexPad`, `${arm}Wrist`, `gesture/stroke${n}`, { least: limbs.arm(0.21) })),
  });
}

/** Both edges of a coat pass each other, the right hand over the left one. */
function coats(): readonly IStagedCase[] {
  const grasps = { fingers: { x: -0.8, y: 0.5, z: 0 }, palm: AXES.back } as const;
  const open = onSides({ fingers: GATHERING, at: { ...grasps, out: limbs.arm(0.23), up: limbs.arm(0.03), ahead: limbs.arm(0.3) } });
  const shut = { right: { fingers: GATHERING, at: { ...grasps, out: limbs.arm(-0.09), up: limbs.arm(0.14), ahead: limbs.arm(0.37) } }, left: { fingers: GATHERING, at: { ...grasps, out: limbs.arm(-0.09), up: limbs.arm(-0.03), ahead: limbs.arm(0.28) } } } as const;
  const squint: playRows.IShown = { "chest.flexion": 5, "neck.flexion": -4, ...pair({ eyeSquint: 0.6, browDown: 0.35 }) };
  const crossed = [seen.past("leftPalm", "sternum", seen.LEFT, "gesture/stroke1", { most: 0 }), seen.past("rightPalm", "leftPalm", seen.AHEAD, "gesture/stroke1", { least: 0 })];
  const collar = (up: number) => onSides({ fingers: GATHERING, at: { ...grasps, from: "neck", out: limbs.arm(0.16), up, ahead: limbs.arm(0.09) } });
  return [
    handCase("habit-pull-coat-closed", { back: null, strokes: [{ arrives: 0.45, hands: open }, { arrives: 0.4, lasts: 1.6, hands: shut }], wears: { ...squint, "head.flexion": 10 }, also: crossed }),
    handCase("habit-pop-collar", {
      strokes: [{ arrives: 0.45, hands: collar(0) }, { arrives: 0.3, hands: collar(0.07) }, { arrives: 0.35, hands: open }, { arrives: 0.4, lasts: 1.2, hands: shut }], back: 0.6, wears: { ...squint, "head.flexion": 8 },
      also: SIDES.map((side) => seen.moved(`${side}Palm`, "gesture/stroke0", "gesture/stroke1", { least: limbs.arm(0.069) }, seen.UP)),
    }),
  ];
}

/** Flat strokes over the other shoulder, down the front, the thighs and the seat. */
function dusts(): readonly IStagedCase[] {
  const shoulder = (name: string, cycle: number, wears: playRows.IShown): IStagedCase => {
    const near = { on: "leftShoulderTop", shift: { x: -0.025 } } as const;
    return handCase(`habit-dust-${name}`, {
      strokes: skinWay.through({ sides: ["right"], end: "MiddlePad", fingers: FINGERS.eased, tilt: 60 }, [{ ...near, arrives: 0.45 }, ...skinWay.rubs(near, { on: "leftShoulderTop", shift: { x: 0.035 } }, 2, cycle)]), wears,
      also: [seen.moved("rightMiddlePad", "gesture/stroke0", "gesture/stroke1", { least: limbs.arm(0.069) })],
    });
  };
  /** Both hands go down over a place, so many arms out of it and up from its middle. */
  const down = (on: string, count: number, cycle: number, arrives: number, y: number = 0, z: number = 0): readonly skinWay.IStop[] => {
    const top = { on, shift: limbs.arms({ y, z: z + 0.09 }) } as const;
    return [{ ...top, arrives }, ...skinWay.rubs(top, { on, shift: limbs.arms({ y, z: z - 0.09 }) }, count, cycle)];
  };
  const body = (name: string, lists: readonly (readonly skinWay.IStop[])[], wears: playRows.IShown): IStagedCase => {
    const [first, ...others] = lists.flat();
    return handCase(`habit-dust-${name}`, { strokes: skinWay.through({ sides: SIDES, end: "Palm", fingers: FINGERS.flat, tilt: 60 }, [first!, ...others]), back: 0.4, ...(Object.keys(wears).length === 0 ? {} : { wears }) });
  };
  return [
    shoulder("smugShoulder", 0.5, { "head.flexion": -5, ...FACES.sly }), shoulder("shoulder", 0.4, { "head.flexion": 0 }),
    body("frontAndThighs", [down("Chest", 2, 0.45, 0.45), down("ThighFront", 2, 0.45, 0.35)], { "chest.flexion": 12, "head.flexion": 15 }),
    body("full", [down("Chest", 2, 0.45, 0.45), down("ThighFront", 2, 0.45, 0.4), seat(2, 0.45, 0.4)], { "chest.flexion": 8, "head.flexion": 12 }), body("seat", [seat(3, 0.35, 0.45)], {}),
  ];

  /** Behind the seat, a hand's length below the small of the back. */
  function seat(count: number, cycle: number, arrives: number): readonly skinWay.IStop[] {
    return down("Kidney", count, cycle, arrives, 0.03, -0.35);
  }
}

/** Both hands go over the openings and in. */
function pockets(): readonly IStagedCase[] {
  const downIn = { fingers: { x: -0.15, y: -1, z: 0.15 }, palm: { x: -1, y: 0.1, z: 0 } } as const;
  const across = { fingers: { x: -0.9, y: -0.35, z: -0.1 }, palm: AXES.back } as const;
  const thumbsOut: fingerBends.IFingers = { Thumb: [-10, 0, 0], Index: [10, 10, 5], Middle: [10, 10, 5], Ring: [12, 12, 5], Little: [12, 12, 5] };
  // All of them count from the joint of the chest.
  const places = {
    trouserFront: [{ ...downIn, out: limbs.arm(0.33), up: limbs.arm(-0.42), ahead: limbs.arm(0.16) }, { ...downIn, out: limbs.arm(0.28), up: limbs.arm(-0.63), ahead: limbs.arm(0.16) }],
    trouserBack: [{ out: limbs.arm(0.21), up: limbs.arm(-0.38), ahead: limbs.arm(-0.28), fingers: { x: -0.1, y: -1, z: 0.1 }, palm: AXES.ahead }, { out: limbs.arm(0.17), up: limbs.arm(-0.57), ahead: limbs.arm(-0.23), fingers: { x: -0.1, y: -1, z: 0.1 }, palm: AXES.ahead }],
    coat: [{ ...downIn, out: limbs.arm(0.42), up: limbs.arm(-0.35), ahead: limbs.arm(0.17) }, { ...downIn, out: limbs.arm(0.38), up: limbs.arm(-0.56), ahead: limbs.arm(0.16) }],
    hoodieKangaroo: [{ ...across, out: limbs.arm(0.35), up: limbs.arm(-0.3), ahead: limbs.arm(0.3) }, { ...across, out: limbs.arm(0.17), up: limbs.arm(-0.33), ahead: limbs.arm(0.3) }],
  } as const satisfies Record<string, readonly [handAt.IPlace, handAt.IPlace]>;
  const pocketed = (name: string, kind: keyof typeof places, sides: readonly AutoMovieHumanSide[], inside: readonly Pick<handCase.IStroke, "arrives" | "lasts">[], more: Partial<handCase.IShown> = {}, rummages: handAt.IPlace["up"] | null = null): IStagedCase => {
    const [over, within]: readonly [handAt.IPlace, handAt.IPlace] = places[kind];
    const fingers = kind === "coat" ? thumbsOut : FINGERS.eased;
    return handCase(name, {
      strokes: [{ arrives: 0.4, hands: onSides({ fingers, at: over }, sides) }, ...inside.map((stop, index): handCase.IStroke => ({ ...stop, hands: onSides({ fingers, at: { ...within, up: index % 2 === 1 && rummages !== null ? rummages : within.up } }, sides) })), { arrives: 0.3, hands: onSides({ fingers, at: over }, sides) }],
      back: 0.4, ...more,
    });
  };
  const stays = [{ arrives: 0.3, lasts: 0.8 }] as const;
  return [
    ...(["trouserFront", "trouserBack", "coat", "hoodieKangaroo"] as const).map((kind) => pocketed(`habit-pockets-${kind}`, kind, SIDES, stays, {
      also: SIDES.map((side) => (kind === "hoodieKangaroo" ? seen.moved(`${side}Palm`, "gesture/stroke0", "gesture/stroke1", { least: limbs.arm(0.09) }) : seen.moved(`${side}Palm`, "gesture/stroke0", "gesture/stroke1", { most: limbs.arm(-0.1) }, seen.UP))),
    })),
    pocketed("habit-hands-out-of-pockets", "trouserFront", ["right"], [{ arrives: 0.3, lasts: 0.3 }], { also: [seen.moved("rightPalm", "gesture/stroke1", "gesture/stroke2", { least: limbs.arm(0.1) }, seen.UP)] }),
    pocketed("habit-rummage-pocket", "trouserFront", ["left"], [{ arrives: 0.3 }, ...Array.from({ length: 6 }, () => ({ arrives: 0.2 })), { arrives: 0.2, lasts: 0.4 }], {}, limbs.arm(-0.57)),
  ];
}

/** Sweat, tears and a mouth are wiped with the hand or with a cloth. */
function wipes(): readonly IStagedCase[] {
  const brow = (site: string, arrives: number): skinWay.IStop => ({ on: site, arrives });
  const sweat: playRows.IShown = { "head.flexion": -4, ...FACES.exasperated };
  const wept: playRows.IShown = { "head.flexion": 10, ...pair({ browInnerUp: 0.7, mouthFrown: 0.45, eyeSquint: 0.3 }) };
  const cloth = (name: string, seconds: number, wears: playRows.IShown, stops: readonly [readonly [site: string, off: number, arrives: number], ...(readonly [string, number, number])[]]): IStagedCase => {
    const dab = facing(onPart("cloth", "centerDab"));
    const [first, ...others] = stops.map(([site, off, arrives]) => propAct.comes(dab, shifted(onPart("a", site), { y: off }), arrives, tilted(60)));
    return companyCase(name, {
      seconds: 0.3 + seconds + 0.8, things: () => [inHand.placed(placeModel({ declaration: AutoMovieArchetypeHandkerchief.create({ location: here(), id: "cloth", ...AutoMovieArchetypeHandkerchief.REFERENCE }, 1), at: { x: 0, y: 0, z: 0 } }))],
      does: () => [
        // The face of the cloth that dabs looks away from the palm.
        inHand.pinched("cloth", { site: "grip", out: AXES.down, fingers: AXES.back }), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.3, null),
        propAct.passes("wipes", at(STAGE_START.id, 0.3), [first!, ...others]), propAct.home(at("wipes/end")),
        playRows("wears", 0.3, [[0, still(wears)], [0.5, wears], [Math.max(seconds - 0.5, 0.1), wears], [0.5, still(wears)]]),
      ],
    });
  };
  const back = { sides: ["right"], end: "HandBack", fingers: FINGERS.eased, tilt: 60 } as const;
  return [
    handCase("habit-wipe-sweat", {
      strokes: [
        ...skinWay.through(back, [brow("leftTemple", 0.4), brow("forehead", 0.14), brow("rightTemple", 0.14)]),
        { arrives: 0.2, hands: { right: { fingers: FINGERS.five, at: { out: limbs.arm(0.73), up: limbs.arm(0.43), ahead: limbs.arm(0.35), fingers: { x: 0.8, y: -0.4, z: 0.4 }, palm: { x: -0.3, y: -1, z: 0 } } } } },
      ],
      back: 0.45, wears: sweat, also: [seen.past("rightPalm", "rightShoulderTop", { x: -1, y: 0, z: 0 }, "gesture/stroke3", { least: limbs.arm(0.09) })],
    }),
    cloth("habit-wipe-sweat-cloth", 0.8, sweat, [["leftTemple", 0, 0.5], ["forehead", 0, 0.15], ["rightTemple", 0, 0.15]]),
    handCase("habit-wipe-tears", {
      strokes: skinWay.through({ sides: ["left"], end: "IndexPad", fingers: FINGERS.one, tilt: 60 }, [
        { on: "noseBridge", shift: { x: 0.018, z: -0.012 }, arrives: 0.45 }, { on: "leftCheek", arrives: 0.35 }, { on: "noseBridge", shift: { x: -0.018, z: -0.012 }, arrives: 0.25 }, { on: "rightCheek", arrives: 0.35 },
      ]), wears: wept,
    }),
    handCase("habit-wipe-mouth-rough", {
      strokes: skinWay.through(back, [{ on: "mouth", shift: { x: 0.035 }, arrives: 0.35 }, { on: "mouth", shift: { x: -0.035 }, arrives: 0.25 }]), back: 0.4,
      also: [seen.moved("rightHandBack", "gesture/stroke0", "gesture/stroke1", { most: limbs.arm(-0.1) }, seen.LEFT)],
    }),
    cloth("habit-dab-mouth", 1.1, { "head.flexion": 4 }, [["mouth", 0, 0.5], ["mouth", 0, 0.12], ["mouth", 0.015, 0.15], ["mouth", 0, 0.15], ["mouth", 0, 0.12]]),
  ];
}

/** A hand against the light and two against noise. */
function shades(): readonly IStagedCase[] {
  const wince: playRows.IShown = { ...pair({ eyeBlink: 0.85, eyeSquint: 0.6, browDown: 0.5, mouthStretch: 0.3 }), "head.flexion": 10 };
  const squints = pair({ eyeSquint: 0.6, browDown: 0.35 });
  return [
    handCase("habit-horizon-visor", {
      strokes: [{ arrives: 0.45, lasts: 2.4, hands: { right: { fingers: FINGERS.flat, at: { from: "head", out: limbs.arm(0.09), up: limbs.arm(0.3), ahead: limbs.arm(0.24), fingers: { x: -1, y: 0.05, z: 0.1 }, palm: { x: 0, y: -1, z: -0.15 } } } } }], wears: squints,
      // To the left and then to the right.
      also: [playRows("scans", 0.75, [[0, { "neck.twist": 0 }], [0.6, { "neck.twist": 20 }], [1.2, { "neck.twist": -20 }], [0.6, { "neck.twist": 0 }]]), seen.past("rightHandBack", "rightPalm", seen.UP, "gesture/stroke0", { least: 0 })],
    }),
    handCase("habit-blinded", {
      strokes: [{ arrives: 0.3, lasts: 0.9, hands: { right: { fingers: FINGERS.five, at: { from: "head", out: limbs.arm(0.1), up: limbs.arm(0.23), ahead: limbs.arm(0.63), fingers: { x: -0.4, y: 1, z: 0 }, palm: { x: 0, y: 0.1, z: 1 } } } } }], wears: { ...wince, "neck.twist": 25 },
      also: [seen.past("rightPalm", "forehead", seen.AHEAD, "gesture/stroke0", { least: limbs.arm(0.26) })],
    }),
    handCase("habit-cover-ears", { strokes: skinWay.through({ sides: SIDES, end: "Palm", fingers: FINGERS.flat, tilt: 40 }, [{ on: "Ear", arrives: 0.3, lasts: 1.2 }]), back: 0.6, wears: { ...wince, "head.flexion": 12, "chest.flexion": 10, ...shoulders({ up: 8 }) } }),
  ];
}

/** Fingers on the nose, and hands before a mouth that gasps, giggles or is disgusted. */
function covers(): readonly IStagedCase[] {
  const disgusted: playRows.IShown = pair({ noseSneer: 0.7, mouthUpperUp: 0.4, browDown: 0.5, eyeSquint: 0.4 });
  const shocked: playRows.IShown = { ...pair({ eyeWide: 0.7, browOuterUp: 0.6 }), browInnerUp: 0.6, jawOpen: 0.4 };
  const mouth = (name: string, [arrives, lasts, back]: readonly [number, number, number], wears: playRows.IShown, more: { readonly both?: boolean; readonly also?: handCase.IShown["also"] } = {}): IStagedCase => {
    const [stroke] = skinWay.through({ sides: ["right"], end: "MiddlePad", fingers: FINGERS.eased, tilt: 50 }, [{ on: "mouth", arrives, lasts }]);
    return handCase(`habit-cover-mouth-${name}`, {
      strokes: [more.both ? { ...stroke, hands: { ...stroke.hands, left: { fingers: FINGERS.eased } }, meets: [...stroke.meets!, ["leftPalm", facing(onPart("a", "rightHandBack")), tilted(40)]] } : stroke], back, wears, ...(more.also === undefined ? {} : { also: more.also }),
    });
  };
  const wafted = (out: number): handAt.IPlace => ({ out, up: limbs.arm(0.3), ahead: limbs.arm(0.47), fingers: { x: 0.1, y: 1, z: 0.1 }, palm: { x: 1, y: 0.1, z: 0 } });
  // The nose is between the pads of the index and the thumb.
  const pinched: NonNullable<handCase.IStroke["meets"]> = [["rightIndexPad", facing(shifted(onPart("a", "nose"), { x: 0.013, y: -0.01, z: -0.005 })), tilted(90)], ["rightThumbPad", facing(shifted(onPart("a", "nose"), { x: -0.013, y: -0.01, z: -0.005 })), tilted(90)]];
  const [count, cycle] = [3, 0.45];
  return [
    handCase("habit-pinch-nose", {
      strokes: [
        { arrives: 0.4, hands: { right: {}, left: { fingers: FINGERS.flat, at: wafted(0.05) } }, meets: pinched },
        ...Array.from({ length: count }).flatMap((): readonly handCase.IStroke[] => [0.27, 0.05].map((out) => ({ arrives: cycle / 2, hands: { right: {}, left: { fingers: FINGERS.flat, at: wafted(out) } }, meets: pinched }))),
        { arrives: 0.1, lasts: 0.4, hands: { right: {}, left: { fingers: FINGERS.flat, at: wafted(0.05) } }, meets: pinched },
      ],
      wears: { ...disgusted, "head.flexion": -8, "chest.flexion": -4 }, also: [seen.moved("leftPalm", "gesture/stroke0", "gesture/stroke1", { least: limbs.arm(0.21) }, seen.LEFT)],
    }),
    mouth("shock", [0.35, 1.4, 0.7], { ...shocked, "chest.flexion": -5, ...shoulders({ up: 10 }) }, { both: true }), mouth("horror", [0.3, 1.8, 0.8], { ...shocked, "chest.flexion": -8, "head.flexion": 8, ...shoulders({ up: 14, ahead: 4 }) }),
    mouth("giggle", [0.35, 1.2, 0.5], { ...FACES.grin, "head.flexion": 8 }, { also: [playRows("giggles", 0.65, pulsed({ "chest.flexion": 0, ...shoulders({}) }, [{ "chest.flexion": 3, ...shoulders({ up: 5 }) }], { count: 5, seconds: 0.24 }))] }),
    mouth("disgust", [0.35, 1, 0.6], { ...disgusted, "chest.flexion": -5, "head.twist": 20, ...shoulders({ up: 6 }) }),
  ];
}

/** Bent fingers show their nails to the eyes, and are buffed on the breast. */
function nails(): readonly IStagedCase[] {
  const shown: handCase.IHand = { fingers: NAILED, at: { out: limbs.arm(0.12), up: limbs.arm(0.21), ahead: limbs.arm(0.56), fingers: { x: -0.4, y: 0.9, z: 0.2 }, palm: { x: 0, y: 0.2, z: -1 } } };
  const bored: playRows.IShown = { ...pair({ eyeDroop: 0.45, browOuterUp: 0.15, mouthFrown: 0.2 }), "head.flexion": 14 };
  const buffed = { on: "leftChest", shift: { x: -0.02 } } as const;
  return [
    handCase("habit-inspect-nails", { strokes: [{ arrives: 0.5, lasts: 1.8, hands: { right: shown } }], wears: bored, also: [seen.past("rightHandBack", "rightPalm", seen.AHEAD, "gesture/stroke0", { least: 0 })] }),
    handCase("habit-buff-nails", {
      strokes: [
        { arrives: 0.5, lasts: 0.6, hands: { right: shown } }, ...skinWay.through({ sides: ["right"], end: "IndexTip", fingers: NAILED, tilt: 90 }, [{ ...buffed, arrives: 0.35 }, ...skinWay.rubs(buffed, { on: "leftChest", shift: { x: 0.02 } }, 3, 0.3)]),
        { arrives: 0.35, lasts: 0.8, hands: { right: shown } },
      ],
      wears: { "head.flexion": 14 }, also: [playRows("blows", 0.5, [[0, still(FACES.blowing)], [0.3, FACES.blowing], [0.6, FACES.blowing], [0.2, still(FACES.blowing)]])],
    }),
  ];
}

/** The hand at an edge of cloth before the breast. */
const LAPEL = { out: limbs.arm(0.14), up: limbs.arm(0.09), ahead: limbs.arm(0.31), fingers: { x: -0.5, y: 0.8, z: 0 }, palm: AXES.back } as const satisfies handAt.IPlace;

/** The first two fingers out to draw a lock along. */
const SWEEPING: fingerBends.IFingers = { Thumb: [10, 15, 10], Index: [15, 20, 10], Middle: [20, 25, 10], Ring: [45, 50, 25], Little: [50, 55, 30] };

/** Bent like the teeth of a comb. */
const COMBING: fingerBends.IFingers = { Thumb: [5, 10, 10], Index: [25, 30, 15], Middle: [25, 30, 15], Ring: [25, 30, 15], Little: [25, 30, 15] };

/** Round a tail of hair or an edge of cloth. */
const GATHERING: fingerBends.IFingers = { Thumb: [25, 25, 20], Index: [55, 60, 35], Middle: [60, 65, 40], Ring: [60, 65, 40], Little: [60, 65, 40] };

/** The index hooked and the others in. */
const HOOKED: fingerBends.IFingers = { Thumb: [15, 25, 20], Index: [20, 75, 35], Middle: [80, 85, 50], Ring: [80, 90, 55], Little: [80, 90, 55] };

/** Half a fist that shows its nails. */
const NAILED: fingerBends.IFingers = { Thumb: [10, 20, 15], Index: [40, 85, 45], Middle: [40, 85, 45], Ring: [42, 85, 45], Little: [45, 85, 45] };
