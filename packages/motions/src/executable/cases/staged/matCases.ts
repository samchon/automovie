import { AutoMovieArchetypeBench } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference } from "@automovie/interface";

import { outOf } from "../../../internal/whole-body/outOf";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { ZERO } from "../../../internal/statement/ZERO";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { FEET } from "../../../internal/whole-body/FEET";
import { AXES } from "./AXES";
import { BACK_PARTS } from "./BACK_PARTS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { handAt } from "./handAt";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Exercises on a mat. The person goes down from standing, does each of them twice and stays down.
 *
 * All lengths, degrees and seconds are chosen.
 */
export function matCases(): readonly IStagedCase[] {
  return [
    pushUp("standard", { low: { hips: limbs.legs({ y: -0.731, z: 0.075 }), chest: limbs.legs({ z: 0.403 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.323))] } }),
    pushUp("wide", {
      way: { palms: (side, span) => floorWay.palm(side, limbs.legs({ x: 0.387, z: 0.538 }), span) },
      low: { hips: limbs.legs({ y: -0.753, z: 0.075 }), chest: limbs.legs({ z: 0.403 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.301))] }, spread: 0.6,
    }),
    // The hips stay high, and the head goes down between the hands.
    pushUp("pike", {
      way: { back: -0.45, passes: { hips: limbs.legs({ y: -0.194, z: -0.108 }), chest: limbs.legs({ z: 0.097 }) }, pose: { hips: limbs.legs({ z: -0.075 }), chest: limbs.legs({ z: 0.097 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.71))] } },
      low: { hips: limbs.legs({ y: -0.14, z: 0.14 }), chest: limbs.legs({ z: 0.247 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.559))] },
    }),
    pushUp("incline", {
      way: {
        folds: { hips: limbs.legs({ y: -0.129, z: 0 }), chest: limbs.legs({ z: 0.269 }) }, back: -0.32, passes: { hips: limbs.legs({ y: -0.194, z: 0.269 }), chest: limbs.legs({ z: 0.538 }) }, palms: (side, span) => floorWay.palm(side, { x: 0, z: 0 }, span, onBench(side, 0.22)),
        pose: { hips: limbs.legs({ y: -0.269, z: 0.409 }), chest: limbs.legs({ z: 0.645 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.957))] },
      },
      low: { hips: limbs.legs({ y: -0.43, z: 0.538 }), chest: limbs.legs({ z: 0.828 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.731))] }, bench: 0.75,
    }),
    pushUp("decline", {
      way: {
        lift: 0.55, passes: { hips: limbs.legs({ y: -0.43, z: -0.022 }), chest: limbs.legs({ z: 0.301 }) }, toes: (side, span) => ({ a: onBench(side, 0.09), b: onPart("a", `${side}ToePads`), hold: TIPPED, ...span }),
        pose: { hips: limbs.legs({ y: -0.376, z: -0.011 }), chest: limbs.legs({ z: 0.323 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.624))] },
      },
      low: { hips: limbs.legs({ y: -0.548, z: -0.022 }), chest: limbs.legs({ z: 0.306 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.398))] }, bench: -0.82,
    }),
    ...SIDES.map(sidePlank), sunSalutation(), plank(), mountainClimber(), crunch(), sitUp(), bicycleCrunch(), lyingLegRaise(), gluteBridge(), russianTwist(), birdDog(),
  ];
}

/** The elbows bend until they are square, and press the body up again. */
function pushUp(variant: string, { way = {}, low, spread, bench }: {
  readonly way?: floorWay.IPlank;
  readonly low: setCase.IPose;

  /** Metres that lie at least between both palms. */
  readonly spread?: number;

  /** Metres ahead to the middle of a bench that lies across. */
  readonly bench?: number;
}): IStagedCase {
  const down: floorWay.IWay = floorWay.plank(way);
  const top: setCase.IPose = way.pose ?? floorWay.front();
  return onFloor(`mat-push-up-${variant}`, down, BEARS, setCase.TWICE.flatMap((n) => [{ ...low, name: `bottom${n}`, arrives: 0.7 }, { ...top, name: `top${n}`, arrives: 0.7 }]), {
    beside: bench === undefined ? undefined : () => [placeModel({
      declaration: AutoMovieArchetypeBench.create({ location: here(), id: "bench", length: 1.25, height: BENCH, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3 }, 1),
      at: { x: 0, y: 0, z: bench }, facing: 90, fixed: true,
    })],
    also: [
      ...setCase.TWICE.flatMap((n) => SIDES.flatMap((side) => [seen.bent(`${side}LowerArm`, `set/bottom${n}`, 70, 115), seen.bent(`${side}LowerArm`, `set/top${n}`, -2, 25)])),
      seen.apart("leftPalm", "rightPalm", "set/bottom1", spread === undefined ? { most: limbs.metre(0.55) } : { least: limbs.metre(spread) }),
    ],
  });
}

/** From the front support the body turns over one hand, the other hand points up, and it stays so for two seconds. */
function sidePlank(side: AutoMovieBodySide): IStagedCase {
  const [out, other]: readonly [number, AutoMovieBodySide] = side === "left" ? [1, "right"] : [-1, "left"];
  const down: floorWay.IWay = floorWay.plank();
  const pose: setCase.IPose = {
    hips: null, chest: limbs.legs({ x: 0.215 * out, z: 0.333 }), arms: HANGING,
    hands: { [side]: {}, [other]: { fingers: FINGERS.flat, at: { ...limbs.reach(1.31, 0.345, 0), fingers: { x: 1, y: 0, z: 0 }, palm: AXES.ahead } } },
    feet: [floorWay.raised("hips", limbs.legs({ x: 0.183 * out, y: 0.538, z: 0.011 })), floorWay.chestUp(limbs.leg(0.71)), floorWay.raised(`${side}UpperArm`, limbs.legs({ y: 0.591 })), floorWay.raised(`${other}UpperArm`, limbs.legs({ y: 1 }))],
  };
  return setCase(`mat-side-plank-${side}`, {
    positions: [...down.positions, { ...pose, name: "sided", arrives: 0.7 }, { ...pose, name: "held", arrives: 2 }],
    contacts: [
      ...down.contacts, down.on(`${side}Palm`, null), down.on(`${other}Palm`, "plank"), down.on(`${other}ToePads`, "plank"), down.on(`${side}ToePads`, "plank"),
      // The lower foot rolls onto its edge.
      { ...floorWay.tucked(side, limbs.leg(BACK), { from: "plank", to: null, sets: null }), hold: TIPPED },
    ],
    balanced: [...down.balanced, { bodies: ["a"], from: "sided", to: null }],
    also: [
      seen.past(`${other}UpperArm`, `${side}UpperArm`, AXES.up, HELD, { least: limbs.leg(0.323) }), seen.past(`${other}Palm`, `${other}UpperArm`, AXES.up, HELD, { least: limbs.arm(0.69) }),
      ...SIDES.map((leg) => seen.bent(`${leg}LowerLeg`, HELD, -2, 20)), seen.leans("neck", "hips", AXES.up, HELD, { least: 90, most: 125 }),
    ],
  });
}

/** Hands up, fold, front support, down, chest up, hips up, feet back to the hands, and up again. */
function sunSalutation(): IStagedCase {
  const down: floorWay.IWay = floorWay.plank();
  const reach: setCase.IPose = { hips: limbs.legs({ z: -0.022 }), arms: [170, 5], hands: onSides({ fingers: FINGERS.flat }) };
  const folded: setCase.IPose = { hips: limbs.legs({ y: -0.194, z: -0.129 }), chest: limbs.legs({ z: 0.022 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.516))] };
  const between: setCase.IPose = { hips: limbs.legs({ y: -0.387, z: -0.161 }), chest: limbs.legs({ z: 0.129 }), arms: HANGING, hands: onSides.FREE };
  return setCase("mat-sun-salutation", {
    positions: [
      { ...reach, name: "raised", arrives: 0.6 }, ...down.positions,
      { hips: limbs.legs({ y: -0.731, z: 0.075 }), chest: limbs.legs({ z: 0.403 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.323))], name: "lowered", arrives: 0.6 },
      { hips: limbs.legs({ y: -0.785, z: 0.129 }), chest: limbs.legs({ z: 0.376 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.495))], name: "upward", arrives: 0.6 },
      { hips: limbs.legs({ y: -0.14, z: -0.258 }), chest: limbs.legs({ z: -0.022 }), arms: HANGING, hands: onSides.FREE, feet: [floorWay.chestUp(limbs.leg(0.613))], name: "downward", arrives: 0.8 },
      { ...between, name: "rightIn", arrives: 0.3, feet: [footRaised("right", limbs.legs({ y: 0.108, z: BACK / 2 }))] }, { ...between, name: "rightBy", arrives: 0.3 },
      { ...between, name: "leftIn", arrives: 0.3, feet: [footRaised("left", limbs.legs({ y: 0.108, z: BACK / 2 }))] }, { ...folded, name: "folded", arrives: 0.4 },
      { ...reach, name: "reached", arrives: 0.8 }, { name: "rest", arrives: 0.6, hips: {}, arms: HANGING },
    ],
    contacts: [
      ...down.contacts, ...SIDES.map((side) => down.on(`${side}Palm`, "folded")), down.on("rightToePads", "downward"), down.on("leftToePads", "rightBy"),
      footing("rightToePads", {}, { from: "rightBy", to: null, sets: null }), footing("rightHeel", {}, { from: "folded", to: null, sets: "rightBy" }),
      footing("leftToePads", {}, { from: "folded", to: null, sets: null }), footing("leftHeel", {}, { from: "folded", to: null, sets: null }),
    ],
    balanced: [...down.balanced, { bodies: ["a"], from: "folded", to: null }],
    also: [
      ...SIDES.flatMap((side) => ["set/raised", "set/reached"].map((when) => seen.past(`${side}Palm`, "head", AXES.up, when, { least: limbs.arm(0.173) }))),
      seen.past("neck", "hips", AXES.up, "set/upward", { least: limbs.leg(0.216) }), seen.past("hips", "neck", AXES.up, "set/downward", { least: limbs.leg(0.216) }), seen.past("hips", "neck", AXES.up, "set/folded", { least: limbs.leg(0.108) }),
    ],
  });
}

/** One line from the head to the heels, which stays for two seconds. */
function plank(): IStagedCase {
  return onFloor("mat-plank", floorWay.plank(), BEARS, [{ ...floorWay.front(), name: "held", arrives: 2 }], {
    also: [
      ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, ["set/plank", "set/held"], -2, 15)),
      seen.leans("neck", "hips", AXES.ahead, ["set/plank", "set/held"], { least: 145 }), seen.leans("hips", "leftFoot", AXES.ahead, ["set/plank", "set/held"], { least: 145 }),
    ],
  });
}

/** In the front support one knee after the other is drawn toward the chest. */
function mountainClimber(): IStagedCase {
  const down: floorWay.IWay = floorWay.plank();
  const top: setCase.IPose = floorWay.front();
  const drawn = (side: AutoMovieBodySide): setCase.IPose => ({ ...top, feet: [floorWay.chestUp(limbs.leg(0.559)), footRaised(side, limbs.legs({ y: 0.194, z: -0.323 }))] });
  const legs = setCase.TWICE.flatMap((n) => SIDES.map((side) => ({ side, in: `${side}${n}`, back: `${side}Back${n}` })));
  return setCase("mat-mountainClimber", {
    positions: [...down.positions, ...legs.flatMap(({ side, in: ahead, back }) => [{ ...drawn(side), name: ahead, arrives: 0.5 }, { ...top, name: back, arrives: 0.5 }])],
    contacts: [
      ...down.contacts, ...SIDES.map((side) => down.on(`${side}Palm`, null)),
      ...SIDES.flatMap((side): readonly IContact[] => {
        const [first, second] = legs.flatMap((leg, index) => leg.side === side ? [{ leaves: index === 0 ? "plank" : legs[index - 1]!.back, back: leg.back }] : []);
        return [
          // The left foot leaves again as soon as it has come back.
          ...(side === "left" ? [] : [down.on(`${side}ToePads`, first!.leaves)]), floorWay.tucked(side, limbs.leg(BACK), { from: first!.back, to: second!.leaves, sets: null }),
          floorWay.tucked(side, limbs.leg(BACK), { from: second!.back, to: null, sets: null }),
        ];
      }),
    ],
    balanced: down.balanced,
    also: legs.map(({ side, in: ahead, back }) => seen.moved(`${side}LowerLeg`, `set/${ahead}`, `set/${back}`, { least: limbs.leg(0.216) })),
  });
}

/** The shoulders curl off the ground while the lower back stays. */
function crunch(): IStagedCase {
  const curled: setCase.IPose = { hips: limbs.legs({ y: -0.892, z: -0.538 }), chest: limbs.legs({ z: -0.828 }), arms: [70, 5], feet: [floorWay.chestUp(limbs.leg(0.183))] };
  return risen("mat-crunch", ["curl", "lower"], curled, 0.6, ["upperBack", "headBack"], setCase.TWICE.flatMap((n) => [
    seen.moved("neck", "set/supine", `set/curl${n}`, { least: limbs.leg(0.054) }, AXES.up), seen.moved(onPart("a"), `set/curl${n}`, `set/lower${n}`, { most: limbs.leg(0.032) }),
  ]));
}

/** The trunk comes up toward the knees. */
function sitUp(): IStagedCase {
  const up: setCase.IPose = { hips: limbs.legs({ y: -0.882, z: -0.538 }), chest: limbs.legs({ z: -0.538 }), arms: [70, 5], feet: [floorWay.chestUp(limbs.leg(0.441))] };
  return risen("mat-sitUp", ["up", "down"], up, 1, ["lowerBack", "upperBack", "headBack"], setCase.TWICE.flatMap((n) => [
    seen.moved("neck", "set/supine", `set/up${n}`, { least: limbs.leg(0.269) }, AXES.up), seen.leans(onPart("a"), "neck", AXES.up, `set/up${n}`, { most: 35 }),
  ]));
}

/** The shoulders to the knee of the other side while the other leg goes out, with both feet in the air. */
function bicycleCrunch(): IStagedCase {
  const down: floorWay.IWay = floorWay.supine();
  const turned = (side: AutoMovieBodySide): setCase.IPose => {
    const other: AutoMovieBodySide = otherOf(side);
    return {
      hips: limbs.legs({ y: -0.882, z: -0.538 }), chest: limbs.legs({ z: -0.828 }), arms: HANGING, hands: onSides({ fingers: FINGERS.eased, at: BEHIND_HEAD }),
      feet: [
        floorWay.raised(`${other}UpperArm`, limbs.legs({ y: 0.409 })), floorWay.raised(`${side}UpperArm`, limbs.legs({ y: 0.215 })), floorWay.raised(`${side}LowerLeg`, limbs.legs({ y: 0.548, z: -0.376 })), floorWay.raised(`${side}Foot`, limbs.legs({ y: 0.538 })),
        floorWay.raised(`${other}Foot`, limbs.legs({ y: 0.323, z: 0.355 })),
      ],
    };
  };
  const turns = setCase.TWICE.flatMap((n) => SIDES.map((side) => ({ side, name: `${side}${n}` })));
  return setCase("mat-bicycleCrunch", {
    positions: [...down.positions, ...turns.map(({ side, name }, index) => ({ ...turned(side), name, arrives: index === 0 ? 0.8 : 0.6 }))],
    contacts: [...down.contacts, ...["seat", "lowerBack"].map((part) => down.on(part, null)), ...["upperBack", "headBack", ...FEET].map((part) => down.on(part, "supine")).filter(({ from, to }) => from !== to)],
    balanced: down.balanced,
    also: turns.flatMap(({ side, name }) => {
      const other: AutoMovieBodySide = otherOf(side);
      return [
        seen.past(`${other}UpperArm`, `${side}UpperArm`, AXES.up, `set/${name}`, { least: limbs.leg(0.108) }), seen.past(`${other}LowerLeg`, `${side}LowerLeg`, AXES.ahead, `set/${name}`, { least: limbs.leg(0.108) }),
        ...SIDES.map((leg) => seen.past(`${leg}Foot`, GROUND_TOP, AXES.up, `set/${name}`, { least: limbs.leg(0.13) })),
      ];
    }),
  });
}

/** Both straight legs go up until they stand square to the ground, and come down to a hand over it. */
function lyingLegRaise(): IStagedCase {
  const down: floorWay.IWay = floorWay.supine();
  const legs = (y: number, z: number): setCase.IPose => ({ ...floorWay.lying(), feet: [floorWay.chestUp(limbs.leg(0.118)), ...SIDES.map((side) => floorWay.raised(`${side}Foot`, limbs.legs({ y, z })))] });
  return setCase("mat-lyingLegRaise", {
    positions: [
      ...down.positions, { ...legs(0.129, 0.376), name: "straight", arrives: 0.8 },
      ...setCase.TWICE.flatMap((n) => [{ ...legs(1.032, -0.516), name: `raise${n}`, arrives: 1 }, { ...legs(1.032, -0.516), name: `held${n}`, arrives: 0.3 }, { ...legs(0.129, 0.376), name: `lower${n}`, arrives: 1.2 }]),
    ],
    contacts: [...down.contacts, ...BACK_PARTS.map((part) => down.on(part, null)), ...FEET.map((part) => down.on(part, "supine"))],
    balanced: down.balanced,
    also: setCase.TWICE.flatMap((n) => SIDES.flatMap((side) => [
      seen.moved(`${side}Foot`, `set/lower${n}`, `set/raise${n}`, { least: limbs.leg(0.538) }), seen.leans(`${side}UpperLeg`, `${side}Foot`, AXES.up, `set/raise${n}`, { most: 12 }), seen.bent(`${side}LowerLeg`, `set/raise${n}`, -2, 15),
    ])),
  });
}

/** The hips go up into one line with the thighs over feet and shoulders that stay. */
function gluteBridge(): IStagedCase {
  const bridged: setCase.IPose = { hips: limbs.legs({ y: -0.645, z: -0.57 }), chest: limbs.legs({ z: -0.839 }), arms: HANGING, feet: [floorWay.chestUp(limbs.leg(0.258))] };
  return risen("mat-gluteBridge", ["bridge", "lower"], bridged, 0.7, ["seat", "lowerBack"], setCase.TWICE.flatMap((n) => [
    seen.moved(onPart("a"), "set/supine", `set/bridge${n}`, { least: limbs.leg(0.108) }, AXES.up),
    ...SIDES.map((side) => seen.leans("neck", `${side}LowerLeg`, AXES.ahead, `set/bridge${n}`, { most: 40 })),
  ]));
}

/** The trunk leans back on the seat and turns to one side and the other over still hips. */
function russianTwist(): IStagedCase {
  const down: floorWay.IWay = floorWay.seated();
  const turned = (side: AutoMovieBodySide): setCase.IPose => {
    const other: AutoMovieBodySide = otherOf(side);
    return {
      hips: limbs.legs({ y: -0.882, z: -0.538 }), chest: limbs.legs({ z: -0.699 }), arms: HANGING, hands: onSides({ fingers: FINGERS.eased, at: { ...limbs.reach(0.069, 0, 0.603), fingers: AXES.ahead, palm: handAt.INWARD } }),
      feet: [floorWay.raised(`${other}UpperArm`, limbs.legs({ z: -0.656 })), floorWay.raised(`${side}UpperArm`, limbs.legs({ z: -0.925 }))],
    };
  };
  const turns = setCase.TWICE.flatMap((n) => SIDES.map((side) => ({ side, name: `${side}${n}` })));
  return onFloor("mat-russianTwist", down, ["seat", ...FEET], turns.map(({ side, name }) => ({ ...turned(side), name, arrives: 0.7 })), {
    also: [
      ...turns.map(({ side, name }) => seen.past(`${otherOf(side)}UpperArm`, `${side}UpperArm`, AXES.ahead, `set/${name}`, { least: limbs.leg(0.108) })),
      ...setCase.TWICE.map((n) => seen.moved(onPart("a"), `set/left${n}`, `set/right${n}`, { most: limbs.leg(0.032) })),
    ],
  });
}

/** On hands and knees one hand reaches ahead while the foot of the other side reaches back. */
function birdDog(): IStagedCase {
  const down: floorWay.IWay = floorWay.fours();
  const rests: setCase.IPose = floorWay.allFours();
  const reaches = setCase.TWICE.flatMap((n) => (["right", "left"] as const).map((hand) => ({ hand, foot: otherOf(hand), out: `${hand}Out${n}`, held: `${hand}Held${n}`, back: `${hand}Back${n}` })));
  // Which part is off the ground from which position to which one.
  const away = (part: string): readonly (readonly [string, string])[] => reaches.flatMap(({ hand, foot, back }, index) =>
    part === `${hand}Palm` || part.startsWith(foot) && !part.endsWith("Palm") ? [[index === 0 ? "fours" : reaches[index - 1]!.back, back] as const] : []);
  const placed = (part: string, span: Pick<IContact, "from" | "to" | "sets">): IContact => {
    const side: AutoMovieBodySide = part.startsWith("left") ? "left" : "right";
    return part.endsWith("Palm") ? floorWay.palm(side, limbs.legs({ x: 0.194, z: 0.538 }), span) : part.endsWith("Knee") ? floorWay.knee(side, limbs.leg(0.022), span) : floorWay.tucked(side, limbs.leg(-0.527), span);
  };
  return setCase("mat-birdDog", {
    positions: [
      ...down.positions,
      ...reaches.flatMap(({ hand, foot, out, held, back }): readonly setCase.IPosition[] => {
        const pose: setCase.IPose = {
          ...rests, hands: { left: {}, right: {}, [hand]: { fingers: FINGERS.flat, at: handAt.OVERHEAD } }, feet: [floorWay.raised(`${foot}Foot`, limbs.legs({ y: 0.538, z: -0.86 }))],
        };
        return [{ ...pose, name: out, arrives: 0.8 }, { ...pose, name: held, arrives: 0.4 }, { ...rests, name: back, arrives: 0.8 }];
      }),
    ],
    contacts: [
      ...down.contacts,
      ...SIDES.flatMap((side) => ["Palm", "Knee", "ToePads"].map((end) => `${side}${end}`)).flatMap((part) => {
        const ways = away(part);
        return [down.on(part, ways[0]![0]), ...ways.map(([, back], index) => placed(part, { from: back, to: ways[index + 1]?.[0] ?? null, sets: null }))]
          // What leaves at the moment at which it comes never bore.
          .filter(({ from, to }) => from !== to);
      }),
    ],
    balanced: [...down.balanced, { bodies: ["a"], from: "fours", to: null }],
    also: reaches.flatMap(({ hand, foot, out, back }) => [
      seen.moved(`${hand}Palm`, `set/${out}`, `set/${back}`, { least: limbs.arm(0.432) }), seen.moved(`${foot}Foot`, `set/${out}`, `set/${back}`, { least: limbs.leg(0.216) }),
      seen.past(`${hand}Palm`, "head", AXES.ahead, `set/${out}`, { least: limbs.arm(0.173) }), seen.bent(`${foot}LowerLeg`, `set/${out}`, -2, 20),
    ]),
  });
}

/** On the back with bent knees, some regions leave the ground for a pose and come back, twice. */
function risen(name: string, [up, low]: readonly [string, string], pose: setCase.IPose, seconds: number, leaves: readonly string[], also: setCase.ISet["also"]): IStagedCase {
  const down: floorWay.IWay = floorWay.supine();
  return setCase(name, {
    positions: [
      ...down.positions, ...setCase.TWICE.flatMap((n) => [{ ...pose, name: `${up}${n}`, arrives: seconds }, { ...pose, name: `held${n}`, arrives: 0.25 }, { ...floorWay.lying(), name: `${low}${n}`, arrives: seconds }, { ...floorWay.lying(), name: `rest${n}`, arrives: 0.25 }]),
    ],
    contacts: [
      ...down.contacts, ...[...BACK_PARTS, ...FEET].filter((part) => !leaves.includes(part)).map((part) => down.on(part, null)),
      // The first repetition begins as soon as the last region lies.
      ...leaves.flatMap((part) => [
        ...[down.on(part, "supine")].filter(({ from, to }) => from !== to), floorWay.lain(part, { from: `${low}1`, to: "rest1", sets: "held1" }), floorWay.lain(part, { from: `${low}2`, to: null, sets: "held2" }),
      ]),
    ],
    balanced: down.balanced, also,
  });
}

/** A way down whose bearings stay to the end. */
function onFloor(name: string, down: floorWay.IWay, bears: readonly string[], positions: readonly setCase.IPosition[], { beside, also }: Pick<setCase.ISet, "also"> & { readonly beside?: (() => readonly IPlacedModel[]) | undefined }): IStagedCase {
  return setCase(name, {
    positions: [...down.positions, ...positions], contacts: [...down.contacts, ...bears.map((part) => down.on(part, null))], balanced: down.balanced, ...(beside === undefined ? {} : { beside }), ...(also === undefined ? {} : { also }),
  });
}

/** A place on the bench that lies across, some metres to one side, with its axes ahead. */
function onBench(side: AutoMovieBodySide, x: number): IAutoMovieFrameReference {
  return shifted(onPart("bench", "top"), { z: x * outOf(side) }, turnedBy("y", -90));
}

const HELD = ["set/sided", "set/held"] as const;
const BEARS: readonly string[] = ["leftPalm", "rightPalm", "leftToePads", "rightToePads"];
const GROUND_TOP: IAutoMovieFrameReference = onPart("ground", "top");

/** Legs by which the feet go back into the front support, and metres from the ground to the top of the bench. */
const BACK: number = -0.925;
const BENCH: number = 0.43;

/** The ball of the foot stays, however the foot stands over it. */
const TIPPED: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, ...OPEN_TURNS };

/** A hand that holds the head from behind. */
const BEHIND_HEAD: handAt.IPlace = { from: "head", ...limbs.reach(0.138, 0.138, -0.172), fingers: { x: -0.8, y: 0.6, z: 0 }, palm: AXES.ahead };
