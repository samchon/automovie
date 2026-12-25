import { AutoMovieArchetypeClimbingRope, AutoMovieArchetypeDoubleScull, AutoMovieArchetypePlyoBox, AutoMovieArchetypePullUpBar } from "@automovie/archetypes";
import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { ZERO } from "../../../internal/statement/ZERO";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { beat } from "../../../internal/whole-body/beat";
import { standsOn } from "../../../internal/whole-body/standsOn";
import { tilted } from "../../../internal/whole-body/tilted";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionGrip } from "../../../templates/interaction/handling/AutoMovieMotionGrip";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { outOf } from "../../../internal/whole-body/outOf";
import { GROUND_TOP } from "./GROUND_TOP";
import { withJoints } from "./withJoints";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { handAt } from "./handAt";
import { jointKept } from "./jointKept";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { placeSitter } from "./placeSitter";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { softThing } from "./softThing";
import { thingMoves } from "./thingMoves";
import { tumbleWay } from "./tumbleWay";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Bodies on what gives, swings or slides under them: jumps on a trampoline, a swing on a rope, a
 * way hand over hand along a bar, and two rowers in a double scull.
 *
 * All lengths, degrees and seconds are chosen.
 */
export function apparatusCases(): readonly IStagedCase[] {
  return [trampoline(), ropeSwing(), handOverHand(), doubleScull()];
}

/** Two jumps on a small trampoline, the second one higher. The bed goes down and back up by stated metres, and the soles with it. */
function trampoline(): IStagedCase {
  const [height, half, edge] = [0.4, 0.6, 0.04] as const;
  const [low, high] = [0.35, 0.6] as const;
  const flies = (apex: number): number => 2 * Math.sqrt((2 * apex) / STAGE_GRAVITY);
  const feet = (y: number): readonly IAutoMovieMotionPlacing[] => SIDES.map((side) => footRaised(side, { y }));
  /** Metres by which the bed is down at a beat. It is level at all others. */
  const depths = { sunk1: 0.12, sunk2: 0.2, sunk3: 0.2 } as const;
  /** Both soles with the bed so far down, and the hips lower by what the knees give. */
  const sunk = (bed: number, knees: number, sets: string) => ({ root: setCase.hipsAt({ y: -bed - knees, z: -0.6 * knees }), named: [setCase.chestAt({ z: 0.04 }), ...feet(-bed)], sets });
  const level = { named: feet(0) } as const;
  const onBed = (from: string, to: string | null): readonly IContact[] => SIDES.map((side) =>
    ({ a: onPart("bed", `${side}Foot`), b: onPart("a", `${side}Sole`), lead: 1, hold: { ...tilted(25), x: ZERO, y: ZERO, z: ZERO }, from, to, sets: null }));
  const board = (id: string, x: number, z: number) =>
    placeBox({ id, half: { x: x === 0 ? half + 2 * edge : edge, y: height / 2, z: z === 0 ? half : edge }, mass: null, at: { x, y: height / 2, z } });
  const beats = [
    beat("still", 0.3), beat("sunk1", 0.5, sunk(depths.sunk1, 0.16, "still")), beat("leaves1", 0.25, level), beat("lands1", flies(low), level),
    beat("sunk2", 0.22, sunk(depths.sunk2, 0.12, "lands1")), beat("leaves2", 0.22, level), beat("lands2", flies(high), level),
    beat("sunk3", 0.22, sunk(depths.sunk3, 0.16, "lands2")), beat("risen", 0.35, { root: setCase.hipsAt({}), named: feet(0) }), beat("stood", 0.4, { root: setCase.hipsAt({}), named: feet(0) }),
  ] as const;
  const goesDown = (when: keyof typeof depths): readonly [string, number] => [when, depths[when]];
  const bed: readonly (readonly [moment: string, down: number])[] = [
    ["still", 0], goesDown("sunk1"), ["leaves1", 0], ["lands1", 0], goesDown("sunk2"), ["leaves2", 0], ["lands2", 0], goesDown("sunk3"), ["risen", 0],
  ];
  const rises = (jump: 1 | 2, apex: number) => seen.moved(MASS, `jumps/leaves${jump}`, middle(`jumps/leaves${jump}`, `jumps/lands${jump}`), { least: apex - 0.05, most: apex + 0.05 }, AXES.up);
  // Behind in a dip, and up with each push.
  const [back, up, down] = [armAt(-35, 10), armAt(150, 10), armAt(40, 15)];
  return companyCase("trampoline-two-jumps", {
    seconds: 4, persons: [{ id: "a", at: { x: 0, y: height, z: 0 }, moves: true }],
    boxes: [
      board("left board", half + edge, 0), board("right board", -half - edge, 0), board("front board", 0, half + edge), board("rear board", 0, -half - edge),
      softThing.rimmed({ id: "bed", width: 2 * half, length: 2 * half, matter: "springBed", at: { x: 0, y: height, z: 0 }, sites: { leftFoot: 0.15, rightFoot: -0.15 } }),
    ],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "jumps", location: here(), from: STAGE_START, beats, contacts: [...onBed("begin", "leaves1"), ...onBed("lands1", "leaves2"), ...onBed("lands2", null)],
        balanced: [{ bodies: ["a"], from: "begin", to: "still" }, { bodies: ["a"], from: "risen", to: null }],
      }),
      AutoMovieMotionPosture.play({
        id: "bed gives", location: here(), from: STAGE_START, body: "bed", pace: { type: "eased" },
        keys: [{ when: 0, values: [{ of: "sunk", value: 0 }] }, ...bed.map(([moment, value]): AutoMovieMotionPosture.IPlay.IKey => ({ when: at(`jumps/${moment}`), values: [{ of: "sunk", value }] }))],
      }),
      jointKept("bed", "sunk", 0, { from: at("bed gives/end") }),
      ...SIDES.map((side) => {
        const swings = (place: handAt.IPlace, arrives: number) => propAct.comes(onPart("a", `${side}Palm`), handAt(side, place), arrives, propAct.nearly(35));
        return propAct.passes(`${side} arm swings`, at("jumps/still"), [
          swings(back, 0.5), swings(up, 0.25), swings(down, flies(low)), swings(back, 0.22), swings(up, 0.22), swings(down, flies(high)), swings(back, 0.22), swings(armAt(0, 5), 0.6),
        ]);
      }),
      rises(1, low), rises(2, high),
      ...([1, 2, 3] as const).flatMap((n) => SIDES.map((side) => seen.past(onPart("bed", `${side}Foot`), GROUND_TOP, AXES.up, `jumps/sunk${n}`, { least: 0.1, most: height - 0.05 }))),
      seen.moved("hips", "jumps/still", "jumps/stood", { most: limbs.leg(0.053) }), seen.leans("hips", "neck", AXES.up, "jumps/stood", { most: 15 }),
    ],
  });
}

/** Off a platform on a rope, down through the middle and up on the other side, where both hands let go and the body lands ahead. */
function ropeSwing(): IStagedCase {
  const rope = { anchor: 4.9, length: 2.9 } as const;
  const [high, stands] = [1.1, -1.9] as const;
  const [first, last] = [35, -25] as const;
  /** Metres from the anchor to the hands and to the hips, and from the rope back to the hips. */
  const [hands, hips, behind] = [{ left: 2.42, right: 2.6 }, 3.6, 0.2] as const;
  const line = onPart("rope", "line");
  // Positive degrees are those on the side of the platform.
  const hangs = (degrees: number, along: number, back: number): { readonly y: number; readonly z: number } => {
    const [sine, cosine] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
    return { y: rope.anchor - along * cosine + back * sine, z: -along * sine - back * cosine };
  };
  /** The body on the rope, with both legs ahead. */
  const hung = (degrees: number) => {
    const [root, foot] = [hangs(degrees, hips, behind), hangs(degrees, hips + 0.62, behind - 0.55)];
    return { root: tumbleWay.rootAt({ x: 0, z: root.z }, root.y, 0.1), named: SIDES.map((side) => tumbleWay.foot(side, { x: 0.08 * outOf(side), z: foot.z }, foot.y)) };
  };
  const lands: number = 2.6;
  const there = (y: number, z: number, sets: string | null = null) => ({ root: setCase.hipsAt({ y: y - high, z: lands - stands + z }), named: [setCase.chestAt({ z: lands - stands + 0.04 })], sets });
  const placed = (): IPlacedModel => withJoints(placeModel({
    declaration: AutoMovieArchetypeClimbingRope.create({ location: here(), id: "rope", ...rope, diameter: 0.038, mass: 3.2 }), at: ORIGIN, fixed: true,
  }), [{ of: "swing", value: first }]);
  return companyCase("rope-swing-and-land", {
    seconds: 4.4, persons: [{ id: "a", at: { x: 0, y: high, z: stands }, moves: true }],
    things: () => [placed(), placeModel({ declaration: AutoMovieArchetypePlyoBox.create({ location: here(), id: "platform", height: high, width: 1.2, depth: 1, mass: 90 }), at: { x: 0, y: 0, z: stands - 0.3 }, fixed: true })],
    does: () => [
      // A pendulum that long takes about a second from its turn to its middle.
      ...thingMoves({ thing: placed(), marks: [{ at: 0 }], lasts: 4.4, keys: { swing: [[0, first], [1.1, first], [2.05, 0], [2.53, last], [3, first * -0.95], [3.95, 0], [4.4, 24]] } }),
      AutoMovieMotionPassage.course({
        id: "swings", location: here(), from: STAGE_START,
        beats: [
          beat("still", 0.3), beat("grips", 0.6, { root: setCase.hipsAt({ y: -0.02, z: 0.04 }), named: [setCase.chestAt({ z: 0.12 })], sets: "still" }), beat("leaves", 0.2),
          beat("middle", 0.95, hung(0)), beat("releases", 0.48, hung(last)), beat("lands", 0.52), beat("absorbed", 0.25, there(-0.24, -0.1, "lands")), beat("stood", 0.6, there(0, 0)),
        ],
        contacts: [
          ...SIDES.flatMap((side) => [footing(`${side}Heel`, {}, { from: "begin", to: "grips", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: "leaves", sets: null })]),
          // Both thumbs lie up the rope.
          ...SIDES.map((side) => barGrip.touch(side, { on: line, radius: 0.019, x: rope.length / 2 - hands[side], turn: side === "left" ? 180 : 0 }, { from: "grips", to: "releases", sets: "still" })),
          ...SIDES.map((side) => tumbleWay.sole(side, { x: 0.1 * outOf(side), z: lands }, 0, { from: "lands", to: null, sets: "releases" })),
        ],
        balanced: [{ bodies: ["a"], from: "begin", to: "still" }, { bodies: ["a"], from: "stood", to: null }],
      }),
      ...SIDES.flatMap((side) => [
        propAct.shapes(`${side} closes`, at("swings/still"), side, FINGERS.gripped, 0.6, at("swings/releases")), propAct.shapes(`${side} opens`, at("swings/releases"), side, FINGERS.eased, 0.15, 0.4),
        seen.past(`${side}Sole`, GROUND_TOP, AXES.up, ["swings/leaves", "swings/releases"], { least: limbs.leg(0.108) }),
      ]),
      seen.moved("hips", "swings/leaves", "swings/middle", { least: limbs.leg(0.538) }, AXES.down), seen.moved("hips", "swings/middle", "swings/releases", { least: limbs.leg(0.162) }, AXES.up),
      seen.moved("hips", "swings/releases", "swings/lands", { least: limbs.leg(0.753) }, AXES.ahead), seen.leans("hips", "neck", AXES.up, "swings/stood", { most: 15 }),
    ],
  });
}

/** Along a bar overhead that runs ahead. Each hand passes the other one, and the body swings on under the hand that holds. */
function handOverHand(): IStagedCase {
  const [high, radius, middleOf, hangs, apart] = [2.07, 0.0155, 1, 0.05, 0.25] as const;
  const bar = onPart("rim", "bar");
  /** The hand that takes each place in turn. */
  const takes = [0, 1, 2, 3, 4].map((index) => ({ side: index % 2 === 0 ? "right" as const : "left" as const, z: index * apart }));
  const hung = (z: number): setCase.IPose => ({ hips: { y: hangs, z }, arms: setCase.REACHED, hands: onSides.GRIPPED, feet: SIDES.map((side) => footRaised(side, { y: hangs, z })) });
  const reached: setCase.IPose = { hips: limbs.metres({ y: 0.05, z: 0.08 }), arms: setCase.REACHED };
  const steps: readonly setCase.IPosition[] = [2, 3, 4].flatMap((index) => {
    const holds: number = (index - 1) * apart;
    return [{ ...hung(holds - 0.06), name: `frees${index}`, arrives: 0.3 }, { ...hung(holds + 0.08), name: `takes${index}`, arrives: 0.45 }];
  });
  const ends: number = 3.5 * apart;
  return setCase("climb-bar-hand-over-hand", {
    beside: () => [placeModel({
      declaration: AutoMovieArchetypePullUpBar.create({ location: here(), id: "rim", kind: "gym", height: high, length: 2.8, diameter: 2 * radius, upright: 0.03, mass: 41 }), at: { x: 0, y: 0, z: middleOf }, facing: -90, fixed: true,
    })],
    balanced: [{ bodies: ["a"], from: "begin", to: "reaches" }],
    positions: [
      { ...reached, name: "reaches", arrives: 0.8, hands: onSides.EASED }, { ...reached, name: "grips", arrives: 0.3, hands: onSides.GRIPPED }, { ...hung(apart / 2), name: "hang", arrives: 0.5 },
      ...steps, { ...hung(ends), name: "held", arrives: 0.5 },
    ],
    contacts: [
      ...SIDES.flatMap((side) => [footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: "grips", sets: null })]),
      ...takes.map(({ side, z }, index) => barGrip.touch(side, { on: bar, radius, x: z - middleOf, turn: side === "left" ? 0 : 180 }, {
        from: index < 2 ? "reaches" : `takes${index}`, to: index + 2 < takes.length ? `frees${index + 2}` : null, sets: index < 2 ? "still" : `frees${index}`,
      })),
    ],
    also: [
      seen.moved("hips", "set/hang", "set/held", { least: limbs.leg(0.699), most: limbs.leg(0.913) }, AXES.ahead), seen.past("rightPalm", "leftPalm", AXES.ahead, "set/takes2", { least: limbs.arm(0.259) }), seen.past("leftPalm", "rightPalm", AXES.ahead, "set/takes3", { least: limbs.arm(0.259) }), seen.past("rightPalm", "leftPalm", AXES.ahead, "set/takes4", { least: limbs.arm(0.259) }),
      ...SIDES.map((side) => seen.past(`${side}ToePads`, GROUND_TOP, AXES.up, ["set/hang", "set/held"], { least: limbs.leg(0.011) })),
    ],
  });
}

/** Two strokes of both rowers together, who sit with their backs to the bow. Legs, trunk and arms pull one after the other. */
function doubleScull(): IStagedCase {
  const water: number = 0.3;
  const [catches, drives, returns] = [1, 0.8, 1.4] as const;
  const stroke: number = drives + returns;
  const strokes = [0, 1] as const;
  /** Seconds from a catch and values, repeated for each stroke, with the first value before and after them. */
  const each = (rows: readonly (readonly [second: number, value: number])[]): readonly (readonly [number, number])[] =>
    [[0, rows[0]![1]], ...strokes.flatMap((n) => rows.map(([second, value]) => [catches + n * stroke + second, value] as const)), [catches + 2 * stroke, rows[0]![1]]];
  const oar = (station: string): readonly (readonly [string, readonly (readonly [number, number])[]])[] => [
    [`${station}Slide`, each([[0, 0], [0.5, 0.42], [drives, 0.46], [drives + 0.35, 0.46]])],
    ...(["Left", "Right"] as const).flatMap((side) => {
      // The left handle crosses above the right one.
      const [under, over] = side === "Left" ? [-9, -2] : [-11, -4];
      return [
        [`${station}${side}Sweep`, each([[0, 55], [drives, -30], [drives + 0.15, -30]])] as const,
        [`${station}${side}Dip`, each([[0, over], [0.1, under], [drives - 0.05, under], [drives + 0.1, over]])] as const,
        [`${station}${side}Feather`, each([[0, 0], [drives + 0.1, 0], [drives + 0.3, 90], [stroke - 0.4, 90], [stroke - 0.1, 0]])] as const,
      ];
    }),
  ];
  const keys = Object.fromEntries(STATIONS.flatMap(({ id }) => oar(id)));
  const boat = (): IPlacedModel => withJoints(placeModel({ declaration: AutoMovieArchetypeDoubleScull.create({ location: here(), id: "boat" }), at: { x: 0, y: water, z: 0 } }), Object.entries(keys).map(([of, rows]) => ({ of, value: rows[0]![1] })));
  const tip = (station: string) => onPart("boat", `${station}LeftBladeTip`);
  return companyCase("rowing-double-scull", {
    seconds: catches + 2 * stroke + 0.3, persons: [],
    things: (person) => [boat(), ...STATIONS.map(({ id, z }) => placeSitter({ id, person, on: { x: 0, y: water + 0.16, z }, facing: 180, sole: water }))],
    does: () => [
      ...thingMoves({ thing: boat(), marks: [{ at: 0 }], lasts: catches + 2 * stroke + 0.3, keys }),
      ...STATIONS.flatMap(({ id }) => [
        rows(id, { catches, drives, returns }),
        ...SIDES.map((side) => AutoMovieMotionPosture.show({ id: `${id} ${side} closes`, location: here(), from: at(`${id} rows/still`), bends: AutoMovieMotionGrip.shape({ body: id, side }, "gripped"), arrives: catches - 0.3, lasts: null })),
        seen.moved(tip(id), `${id} rows/catch1`, `${id} rows/finish1`, { least: 1.5 }, AXES.back), seen.moved(tip(id), `${id} rows/finish1`, `${id} rows/catch2`, { least: 1.5 }, AXES.ahead),
        seen.moved(onPart(id), `${id} rows/catch1`, `${id} rows/finish1`, { least: 0.4, most: 0.52 }, AXES.ahead),
      ]),
    ],
  });
}

/** The two stations, and metres from the middle of the boat to each seat at the catch. */
const STATIONS = [{ id: "bow", z: 0.83 }, { id: "stroke", z: -0.96 }] as const;

/** A rower on a seat that slides. The seat carries the hips, the footplates bear the soles, and the hands stay on both handles. */
function rows(id: string, { catches, drives, returns }: { readonly catches: number; readonly drives: number; readonly returns: number }): IAutoMovieStagingGroup {
  const stood = standsOn({ body: id, stood: STAGE_START });
  /** The seat goes back from the plates by some metres, and the chest is ahead of the hips by others. */
  const sat = (slides: number, leans: number) => ({ named: [stood.chestAt({ z: leans - slides })] });
  return AutoMovieMotionPassage.course({
    id: `${id} rows`, location: here(), from: STAGE_START, balanced: [],
    beats: [
      beat("still", 0.3), beat("catch1", catches - 0.3, sat(0, 0.22)),
      ...([1, 2] as const).flatMap((n) => [
        beat(`legsEnd${n}`, 0.5, sat(0.42, 0.06)), beat(`finish${n}`, drives - 0.5, sat(0.46, -0.16)), beat(`handsAway${n}`, 0.35, sat(0.46, 0.08)), beat(`catch${n + 1}`, returns - 0.35, sat(0, 0.22)),
      ]),
    ],
    contacts: [
      { a: onPart("boat", `${id}Seat`), b: onPart(id, "seat"), hold: { ...tilted(50), x: ZERO, y: ZERO, z: ZERO }, from: "begin", to: null, sets: null },
      ...SIDES.flatMap((side): readonly IContact[] => {
        const own = (part: string): IAutoMovieFrameReference => onPart("boat", `${id}${side === "left" ? "Left" : "Right"}${part}`);
        // The thumbs lie at the inner ends of the handles.
        return [{ a: own("Foot"), b: onPart(id, `${side}Sole`), from: "begin", to: null, sets: null }, barGrip.touch(side, { person: id, on: own("Handle"), radius: 0.017, turn: side === "left" ? 0 : 180 }, { from: "catch1", to: null, sets: "still" })];
      }),
    ],
  });
}

/** Half way between two moments. */
function middle(from: string, to: string): IAutoMovieInstantReference {
  return { type: "between", from: at(from), to: at(to), share: 0.5 };
}

const MASS = { type: "mass", bodies: ["a"] } as const;
