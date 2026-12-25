import { AutoMovieArchetypeWall } from "@automovie/archetypes";
import type { AutoMovieBodySide } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { tilted } from "../../../internal/whole-body/tilted";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPose = Omit<setCase.IPosition, "name" | "arrives">;
type ISeen = NonNullable<setCase.ISet["also"]>;

/**
 * Exercises without a weight in which the legs step, jump or lower the body, and quiet stands.
 *
 * All lengths, degrees and seconds are chosen.
 */
export function legSetCases(): readonly IStagedCase[] {
  return [
    squat("quarter", limbs.legs({ y: -0.108, z: -0.108 }), -0.022, [0.033, 0.215]), squat("half", limbs.legs({ y: -0.247, z: -0.215 }), -0.054, [0.087, 0.376]), squat("parallel", limbs.legs({ y: -0.505, z: -0.333 }), -0.129, [0.269, 0.645]),
    ...SIDES.map((side) => lunge(`exercise-lunge-${side}`, [side, side, side])), lunge("exercise-lunge-alternate", ["right", "left", "right"]), lunge("exercise-lunge-twist", ["right", "left", "right"], true), splitSquat(),
    ...SIDES.flatMap((side) => [
      marching(`exercise-high-knees-${side}`, side, limbs.legs({ y: 0.538, z: 0.387 }), (raised, when) => [seen.past(`${raised}LowerLeg`, `${raised}UpperLeg`, AXES.up, when, { least: limbs.leg(-0.107), most: limbs.leg(0.107) })]),
      marching(`exercise-butt-kicks-${side}`, side, limbs.legs({ y: 0.667, z: -0.355 }), (raised, when) => [seen.bent(`${raised}LowerLeg`, when, 100, 140), seen.past(`${raised}Knee`, `${raised}Heel`, AXES.ahead, when, { least: limbs.leg(0.162) })]),
    ]),
    jumpingJack(), wallSit(), mountainPose("exercise-mountain-pose", 1.5, true), mountainPose("exercise-mountain-pose-quiet", 0.5, false),
  ];
}

/** Both feet stay, the hips go down and back, and level arms go ahead against them. */
function squat(depth: string, hips: footing.IShift, chest: number, [least, most]: readonly [number, number]): IStagedCase {
  const low: IPose = { hips, chest: limbs.legs({ z: chest }), arms: [90, 3] };
  return setCase(`exercise-squat-${depth}`, {
    positions: [{ hips: {}, arms: HANGING, name: "ready", arrives: 0.4 }, ...THRICE.flatMap((n) => [{ ...low, name: `bottom${n}`, arrives: 1.5 }, { ...low, name: `held${n}`, arrives: 0.2 }, { hips: {}, arms: HANGING, name: `top${n}`, arrives: 1.2 }, ...(n === 3 ? [] : [{ hips: {}, arms: HANGING, name: `rest${n}`, arrives: 0.3 }])])],
    contacts: SIDES.flatMap((side) => stood(side, "begin", null)), balanced: [{ bodies: ["a"], from: "begin", to: null }],
    also: THRICE.flatMap((n) => [
      seen.moved("hips", `set/held${n}`, `set/top${n}`, { least: limbs.leg(least), most: limbs.leg(most) }, AXES.up),
      ...(depth === "parallel" ? SIDES.flatMap((side) => levelled(side, `set/bottom${n}`)) : []), ...SIDES.map((side) => seen.past(`${side}Palm`, `${side}UpperArm`, AXES.ahead, `set/bottom${n}`, { least: limbs.arm(0.604) })),
    ]),
  });
}

/** One foot steps far ahead, both knees bend, and the front leg pushes the body back up to the stand. */
function lunge(name: string, sides: readonly AutoMovieBodySide[], twists: boolean = false): IStagedCase {
  return setCase(name, {
    positions: [
      ...sides.flatMap((side, index): readonly setCase.IPosition[] => {
        const [n, o] = [index + 1, outOf(side)];
        const over = limbs.legs({ x: -0.075 * o, y: -0.011 });
        const swing: IPose = { hips: { ...over, ...limbs.legs({ y: -0.032, z: 0.054 }) }, arms: HANGING, feet: [footRaised(side, limbs.legs({ y: 0.065, z: STRIDE / 2 }))] };
        const low: IPose = {
          hips: limbs.legs({ y: -0.43, z: 0.409 }), chest: limbs.legs({ z: 0.43 }), arms: twists ? [70, 10] : [5, 10],
          ...(twists ? { feet: [{ frame: onPart("a", "chest"), in: held(onPart("a", "chest"), STAGE_START), facing: 40 * o, spread: { distance: 0.04, angle: 8 } }] } : {}),
        };
        return [
          { hips: over, arms: HANGING, name: `load${n}`, arrives: n === 1 ? 0.35 : 0.3 }, { ...swing, name: `out${n}`, arrives: 0.3 }, { hips: limbs.legs({ y: -0.14, z: 0.344 }), arms: HANGING, name: `down${n}`, arrives: 0.3 },
          { ...low, name: `bottom${n}`, arrives: 0.9 }, { ...low, name: `held${n}`, arrives: 0.2 }, { hips: limbs.legs({ y: -0.14, z: 0.323 }), arms: HANGING, name: `pushed${n}`, arrives: 0.6 }, { ...swing, name: `in${n}`, arrives: 0.3 }, { hips: over, arms: HANGING, name: `top${n}`, arrives: 0.3 },
        ];
      }),
      { hips: {}, arms: HANGING, name: "stood", arrives: 0.4 },
    ],
    contacts: SIDES.flatMap((foot): readonly IContact[] => {
      const [parts, since]: [IContact[], { heel: string; toes: string }] = [[], { heel: "begin", toes: "begin" }];
      const ends = (part: string, from: string, to: string | null): IContact => footing(`${foot}${part}`, {}, { from, to, sets: null });
      sides.forEach((side, index) => {
        const n: number = index + 1;
        if (foot === side) {
          parts.push(ends("Heel", since.heel, `load${n}`), ends("ToePads", since.toes, `load${n}`), ...FOOT_PARTS.map((part) => footing(`${foot}${part}`, limbs.legs({ z: STRIDE }), { from: `down${n}`, to: `pushed${n}`, sets: null })));
          [since.heel, since.toes] = [`top${n}`, `top${n}`];
        } else {
          // The rear foot stays on its ball while its heel is up.
          parts.push(ends("Heel", since.heel, `out${n}`));
          since.heel = `in${n}`;
        }
      });
      return [...parts, ends("Heel", since.heel, null), ends("ToePads", since.toes, null)];
    }),
    balanced: [...sides.flatMap((_, index) => [{ bodies: ["a"] as const, from: index === 0 ? "begin" : `top${index}`, to: `load${index + 1}` }, { bodies: ["a"] as const, from: `down${index + 1}`, to: `pushed${index + 1}` }]), { bodies: ["a"], from: `top${sides.length}`, to: null }],
    also: sides.flatMap((side, index) => [
      ...lunged(side, `set/bottom${index + 1}`), seen.moved("hips", `set/held${index + 1}`, `set/top${index + 1}`, { least: limbs.leg(0.216) }, AXES.up),
      ...(twists ? [seen.turned("chest", "hips", `set/bottom${index + 1}`, side === "left" ? { least: 25, most: 50 } : { least: -50, most: -25 })] : []),
    ]),
  });
}

/** One step ahead, and then the hips go down and up between feet that stay. */
function splitSquat(): IStagedCase {
  const side: AutoMovieBodySide = "left";
  const over = limbs.legs({ x: -0.075, y: -0.011 });
  const [low, high]: readonly [IPose, IPose] = [{ hips: limbs.legs({ y: -0.43, z: 0.409 }), chest: limbs.legs({ z: 0.43 }), arms: [5, 10] }, { hips: limbs.legs({ y: -0.14, z: 0.366 }), arms: HANGING }];
  const swing: IPose = { hips: { ...over, ...limbs.legs({ z: 0.054 }) }, arms: HANGING, feet: [footRaised(side, limbs.legs({ y: 0.065, z: STRIDE / 2 }))] };
  return setCase("exercise-split-squat", {
    positions: [
      { hips: over, arms: HANGING, name: "load", arrives: 0.35 }, { ...swing, name: "out", arrives: 0.3 }, { ...high, name: "apart", arrives: 0.3 },
      ...THRICE.flatMap((n) => [{ ...low, name: `bottom${n}`, arrives: 1.5 }, { ...low, name: `held${n}`, arrives: 0.2 }, { ...high, name: `top${n}`, arrives: 1.2 }, { ...high, name: `rest${n}`, arrives: 0.3 }]),
      { ...swing, name: "in", arrives: 0.3 }, { hips: over, arms: HANGING, name: "home", arrives: 0.3 }, { hips: {}, arms: HANGING, name: "stood", arrives: 0.4 },
    ],
    contacts: [
      ...stood("left", "begin", "load"), ...FOOT_PARTS.map((part) => footing(`left${part}`, limbs.legs({ z: STRIDE }), { from: "apart", to: "rest3", sets: null })), ...stood("left", "home", null),
      footing("rightHeel", {}, { from: "begin", to: "out", sets: null }), footing("rightHeel", {}, { from: "in", to: null, sets: null }), footing("rightToePads", {}, { from: "begin", to: null, sets: null }),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "load" }, { bodies: ["a"], from: "apart", to: "rest3" }, { bodies: ["a"], from: "home", to: null }],
    also: THRICE.flatMap((n) => lunged(side, `set/bottom${n}`)),
  });
}

/** The legs come up in turn, `side` first, and the arm of the other side goes ahead with each. */
function marching(name: string, side: AutoMovieBodySide, foot: footing.IShift, shows: (raised: AutoMovieBodySide, when: string) => ISeen): IStagedCase {
  const raised = (n: number): AutoMovieBodySide => ((n % 2 === 1) === (side === "left") ? "left" : "right");
  const over = (n: number): footing.IShift => limbs.legs({ x: -0.065 * outOf(raised(n)), y: -0.011 });
  return setCase(name, {
    positions: [
      { hips: over(1), arms: HANGING, name: "load", arrives: 0.4 },
      ...THRICE.flatMap((n): readonly setCase.IPosition[] => {
        const leg: AutoMovieBodySide = raised(n);
        return [
          { hips: over(n), arms: HANGING, feet: [floorWay.raised(`${leg}Foot`, foot)], hands: { [otherOf(leg)]: { at: armAt(35, 85) }, [leg]: { at: armAt(-25, 75) } }, name: `top${n}`, arrives: 0.35 }, { hips: n === 3 ? {} : limbs.legs({ y: -0.011 }), arms: [0, 60], name: `bottom${n}`, arrives: 0.35 },
          ...(n === 3 ? [] : [{ hips: over(n + 1), arms: [0, 60] as const, name: `rest${n}`, arrives: 0.1 }]),
        ];
      }),
      { hips: {}, arms: HANGING, name: "stood", arrives: 0.5 },
    ],
    contacts: SIDES.flatMap((leg): readonly IContact[] => {
      let since: string = "begin";
      const parts: IContact[] = [];
      for (const n of THRICE.filter((index) => raised(index) === leg)) {
        parts.push(...stood(leg, since, n === 1 ? "load" : `rest${n - 1}`));
        since = `bottom${n}`;
      }
      return [...parts, ...stood(leg, since, null)];
    }),
    balanced: [{ bodies: ["a"], from: "begin", to: "load" }, { bodies: ["a"], from: "bottom3", to: null }],
    also: THRICE.flatMap((n) => [...shows(raised(n), `set/top${n}`), seen.past(`${raised(n)}Foot`, onPart("ground", "top"), AXES.up, `set/top${n}`, { least: limbs.leg(0.162) }), seen.past(`${otherOf(raised(n))}Palm`, `${raised(n)}Palm`, AXES.ahead, `set/top${n}`, { least: limbs.arm(0.345) })]),
  });
}

/** Three jumps with the feet apart and the arms over the head, and three back. */
function jumpingJack(): IStagedCase {
  const overhead = onSides({ fingers: FINGERS.flat, at: { ...limbs.reach(0.483, 1.259, 0.034), fingers: { x: -0.2, y: 1, z: 0 }, palm: { x: -1, y: -0.2, z: 0 } } });
  const wide = onSides({ fingers: FINGERS.flat, at: { ...limbs.reach(1.31, 0.345, 0.034), fingers: { x: 1, y: 0, z: 0 }, palm: AXES.down } });
  const feet = (x: number, y: number) => SIDES.map((side) => footRaised(side, limbs.legs({ x: x * outOf(side), y })));
  return setCase("exercise-jumping-jack", {
    positions: [
      ...THRICE.flatMap((n): readonly setCase.IPosition[] => [
        { hips: limbs.legs({ y: -0.075 }), arms: HANGING, name: `dips${n}`, arrives: 0.3 }, { hips: limbs.legs({ y: 0.054 }), arms: HANGING, hands: wide, name: `takeoffOut${n}`, arrives: 0.12 },
        { hips: null, arms: HANGING, hands: wide, feet: feet(0.14, 0.075), name: `flyOut${n}`, arrives: 0.09 }, { hips: null, arms: HANGING, hands: overhead, name: `landOut${n}`, arrives: 0.09, }, { hips: limbs.legs({ y: -0.086 }), arms: HANGING, hands: overhead, sets: `landOut${n}`, name: `open${n}`, arrives: 0.2 },
        { hips: limbs.legs({ y: 0.011 }), arms: HANGING, hands: wide, name: `takeoffIn${n}`, arrives: 0.14 }, { hips: null, arms: HANGING, hands: wide, feet: feet(0.14, 0.075), name: `flyIn${n}`, arrives: 0.09 }, { hips: null, arms: HANGING, name: `landIn${n}`, arrives: 0.09 },
        { hips: limbs.legs({ y: -0.054 }), arms: HANGING, sets: `landIn${n}`, name: `closed${n}`, arrives: 0.2 }, { hips: {}, arms: HANGING, name: `top${n}`, arrives: 0.25 },
      ]),
    ],
    contacts: SIDES.flatMap((side) => FOOT_PARTS.flatMap((part) => [
      ...THRICE.flatMap((n) => [
        footing(`${side}${part}`, {}, { from: n === 1 ? "begin" : `landIn${n - 1}`, to: `takeoffOut${n}`, sets: null }), footing(`${side}${part}`, limbs.legs({ x: 0.258 * outOf(side) }), { from: `landOut${n}`, to: `takeoffIn${n}`, sets: null }),
      ]),
      footing(`${side}${part}`, {}, { from: "landIn3", to: null, sets: null }),
    ])),
    balanced: [{ bodies: ["a"], from: "top3", to: null }],
    also: THRICE.flatMap((n) => [
      seen.apart("leftSole", "rightSole", `set/open${n}`, { least: limbs.leg(0.431) }), seen.apart("leftSole", "rightSole", `set/top${n}`, { most: limbs.leg(0.376) }),
      ...SIDES.flatMap((side) => [
        seen.past(`${side}Palm`, "crown", AXES.up, `set/open${n}`, { least: 0 }), seen.past(`${side}UpperArm`, `${side}Palm`, AXES.up, `set/top${n}`, { least: limbs.arm(0.345) }), ...["flyOut", "flyIn"].map((fly) => seen.past(`${side}ToePads`, onPart("ground", "top"), AXES.up, `set/${fly}${n}`, { least: limbs.leg(0.006) })),
      ]),
    ]),
  });
}

/** The back comes to a wall as the thighs come level, and stays on it. */
function wallSit(): IStagedCase {
  const low: IPose = { hips: limbs.legs({ y: -0.462, z: -0.462 }), chest: limbs.legs({ z: -0.462 }), arms: [15, 20] };
  return setCase("exercise-wall-sit", {
    positions: [{ ...low, name: "seated", arrives: 1.2 }, { ...low, name: "release", arrives: 2 }, { hips: limbs.legs({ y: -0.215, z: -0.269 }), chest: limbs.legs({ z: -0.054 }), arms: [40, 10], name: "leaves", arrives: 0.6 }, { hips: {}, arms: HANGING, name: "stood", arrives: 0.6 }],
    contacts: [
      ...SIDES.flatMap((side) => stood(side, "begin", null)),
      // The wall faces ahead, as the back does behind the person.
      ...["lowerBack", "upperBack"].map((part): IContact => ({ a: onPart("wall", "face"), b: onPart("a", part), hold: { ...tilted(30), x: KEPT, y: ZERO, z: KEPT }, from: "seated", to: "release", sets: "still" })),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "still" }, { bodies: ["a"], from: "stood", to: null }],
    beside: () => [placeModel({ declaration: AutoMovieArchetypeWall.create({ location: here(), id: "wall", kind: "full", height: 2.4, length: 1.6, thickness: 0.12, mass: 200 }), at: { x: 0, y: 0, z: -0.62 }, fixed: true })],
    also: [
      seen.moved("hips", "set/still", "set/seated", { most: limbs.leg(-0.269) }, AXES.up), seen.moved("hips", "set/release", "set/stood", { least: limbs.leg(0.269) }, AXES.up),
      ...SIDES.flatMap((side) => [...levelled(side, ["set/seated", "set/release"]), seen.bent(`${side}LowerLeg`, "set/seated", 78, 102)]), seen.past("upperBack", onPart("wall", "face"), AXES.ahead, ["set/seated", "set/release"], { least: -0.03, most: 0.04 }),
    ],
  });
}

/** A tall stand for ten seconds, with the palms ahead beside the thighs or as the arms hang. */
function mountainPose(name: string, enters: number, opened: boolean): IStagedCase {
  const tall: IPose = { hips: {}, arms: HANGING, ...(opened ? { hands: onSides({ fingers: FINGERS.flat, at: { ...limbs.reach(0.414, -0.638, 0.034), fingers: AXES.down, palm: AXES.ahead } }) } : {}) };
  return setCase(name, {
    positions: [{ ...tall, name: "settled", arrives: enters }, { ...tall, name: "held", arrives: 10 }], contacts: SIDES.flatMap((side) => stood(side, "begin", null)), balanced: [{ bodies: ["a"], from: "begin", to: null }],
    also: [
      seen.moved("crown", "set/settled", ["set/settled", "set/held"], { most: limbs.leg(0.032) }), seen.leans("hips", "crown", AXES.up, ["set/settled", "set/held"], { most: 8 }), ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, "set/settled", -5, 10)),
      ...(opened ? SIDES.map((side) => seen.past(`${side}UpperLeg`, `${side}Palm`, AXES.up, "set/settled", { least: limbs.arm(0.035) })) : []),
    ],
  });
}

function stood(side: AutoMovieBodySide, from: string, to: string | null): readonly IContact[] {
  return FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from, to, sets: null }));
}

function levelled(side: AutoMovieBodySide, when: seen.IWhen): ISeen {
  return [seen.past(`${side}UpperLeg`, `${side}LowerLeg`, AXES.up, when, { least: limbs.leg(-0.129), most: limbs.leg(0.107) })];
}

/** The front thigh is level, both knees are bent, and the feet are far apart. */
function lunged(lead: AutoMovieBodySide, when: string): ISeen {
  return [...levelled(lead, when), seen.bent(`${lead}LowerLeg`, when, 70, 108), seen.bent(`${otherOf(lead)}LowerLeg`, when, 70, 115), seen.past(`${lead}Sole`, `${otherOf(lead)}Sole`, AXES.ahead, when, { least: limbs.leg(0.431) })];
}

const THRICE: readonly number[] = [1, 2, 3];
const KEPT = { type: "kept", at: at("set/seated") } as const;

/** Legs of a step into a lunge. */
const STRIDE: number = 0.86;
