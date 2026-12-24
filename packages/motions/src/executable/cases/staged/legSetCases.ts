import { AutoMovieArchetypeWall } from "@automovie/archetypes";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { tilted } from "../../../internal/whole-body/tilted";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPose = Omit<setCase.IPosition, "name" | "arrives">;
type ISeen = NonNullable<setCase.ISet["also"]>;

/**
 * Exercises without a weight in which the legs step, jump or lower the body, and quiet stands.
 *
 * All metres, degrees and seconds are chosen for the grown person of the cases.
 */
export function legSetCases(): readonly IStagedCase[] {
  return [
    squat("quarter", { y: -0.1, z: -0.1 }, -0.02, [0.03, 0.2]), squat("half", { y: -0.23, z: -0.2 }, -0.05, [0.08, 0.35]), squat("parallel", { y: -0.47, z: -0.31 }, -0.12, [0.25, 0.6]),
    ...SIDES.map((side) => lunge(`exercise-lunge-${side}`, [side, side, side])), lunge("exercise-lunge-alternate", ["right", "left", "right"]), lunge("exercise-lunge-twist", ["right", "left", "right"], true), splitSquat(),
    ...SIDES.flatMap((side) => [
      marching(`exercise-high-knees-${side}`, side, { y: 0.5, z: 0.36 }, (raised, when) => [seen.past(`${raised}LowerLeg`, `${raised}UpperLeg`, seen.UP, when, { least: -0.1, most: 0.1 })]),
      marching(`exercise-butt-kicks-${side}`, side, { y: 0.62, z: -0.33 }, (raised, when) => [seen.bent(`${raised}LowerLeg`, when, 100, 140), seen.past(`${raised}Knee`, `${raised}Heel`, seen.AHEAD, when, { least: 0.15 })]),
    ]),
    jumpingJack(), wallSit(), mountainPose("exercise-mountain-pose", 1.5, true), mountainPose("exercise-mountain-pose-quiet", 0.5, false),
  ];
}

/** Both feet stay, the hips go down and back, and level arms go ahead against them. */
function squat(depth: string, hips: footing.IShift, chest: number, [least, most]: readonly [number, number]): IStagedCase {
  const low: IPose = { hips, chest: { z: chest }, arms: [90, 3] };
  return setCase(`exercise-squat-${depth}`, {
    positions: [{ hips: {}, arms: HANGS, name: "ready", arrives: 0.4 }, ...THRICE.flatMap((n) => [{ ...low, name: `bottom${n}`, arrives: 1.5 }, { ...low, name: `held${n}`, arrives: 0.2 }, { hips: {}, arms: HANGS, name: `top${n}`, arrives: 1.2 }, ...(n === 3 ? [] : [{ hips: {}, arms: HANGS, name: `rest${n}`, arrives: 0.3 }])])],
    contacts: SIDES.flatMap((side) => stood(side, "begin", null)), balanced: [{ bodies: ["a"], from: "begin", to: null }],
    also: THRICE.flatMap((n) => [
      seen.moved("hips", `set/held${n}`, `set/top${n}`, { least, most }, seen.UP),
      ...(depth === "parallel" ? SIDES.flatMap((side) => levelled(side, `set/bottom${n}`)) : []), ...SIDES.map((side) => seen.past(`${side}Palm`, `${side}UpperArm`, seen.AHEAD, `set/bottom${n}`, { least: 0.35 })),
    ]),
  });
}

/** One foot steps far ahead, both knees bend, and the front leg pushes the body back up to the stand. */
function lunge(name: string, sides: readonly AutoMovieHumanSide[], twists: boolean = false): IStagedCase {
  return setCase(name, {
    positions: [
      ...sides.flatMap((side, index): readonly setCase.IPosition[] => {
        const [n, o] = [index + 1, out(side)];
        const over = { x: -0.07 * o, y: -0.01 } as const;
        const swing: IPose = { hips: { ...over, y: -0.03, z: 0.05 }, arms: HANGS, feet: [footRaised(side, { y: 0.06, z: STRIDE / 2 })] };
        const low: IPose = {
          hips: { y: -0.4, z: 0.38 }, chest: { z: 0.4 }, arms: twists ? [70, 10] : [5, 10],
          ...(twists ? { feet: [{ frame: onPart("a", "chest"), in: held(onPart("a", "chest"), STAGE_START), facing: 40 * o, spread: { distance: 0.04, angle: 8 } }] } : {}),
        };
        return [
          { hips: over, arms: HANGS, name: `load${n}`, arrives: n === 1 ? 0.35 : 0.3 }, { ...swing, name: `out${n}`, arrives: 0.3 }, { hips: { y: -0.13, z: 0.32 }, arms: HANGS, name: `down${n}`, arrives: 0.3 },
          { ...low, name: `bottom${n}`, arrives: 0.9 }, { ...low, name: `held${n}`, arrives: 0.2 }, { hips: { y: -0.13, z: 0.3 }, arms: HANGS, name: `pushed${n}`, arrives: 0.6 }, { ...swing, name: `in${n}`, arrives: 0.3 }, { hips: over, arms: HANGS, name: `top${n}`, arrives: 0.3 },
        ];
      }),
      { hips: {}, arms: HANGS, name: "stood", arrives: 0.4 },
    ],
    contacts: SIDES.flatMap((foot): readonly IContact[] => {
      const [parts, since]: [IContact[], { heel: string; toes: string }] = [[], { heel: "begin", toes: "begin" }];
      const ends = (part: string, from: string, to: string | null): IContact => footing(`${foot}${part}`, {}, { from, to, sets: null });
      sides.forEach((side, index) => {
        const n: number = index + 1;
        if (foot === side) {
          parts.push(ends("Heel", since.heel, `load${n}`), ends("ToePads", since.toes, `load${n}`), ...PARTS.map((part) => footing(`${foot}${part}`, { z: STRIDE }, { from: `down${n}`, to: `pushed${n}`, sets: null })));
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
      ...lunged(side, `set/bottom${index + 1}`), seen.moved("hips", `set/held${index + 1}`, `set/top${index + 1}`, { least: 0.2 }, seen.UP),
      ...(twists ? [seen.turned("chest", "hips", `set/bottom${index + 1}`, side === "left" ? { least: 25, most: 50 } : { least: -50, most: -25 })] : []),
    ]),
  });
}

/** One step ahead, and then the hips go down and up between feet that stay. */
function splitSquat(): IStagedCase {
  const side: AutoMovieHumanSide = "left";
  const over = { x: -0.07, y: -0.01 } as const;
  const [low, high]: readonly [IPose, IPose] = [{ hips: { y: -0.4, z: 0.38 }, chest: { z: 0.4 }, arms: [5, 10] }, { hips: { y: -0.13, z: 0.34 }, arms: HANGS }];
  const swing: IPose = { hips: { ...over, z: 0.05 }, arms: HANGS, feet: [footRaised(side, { y: 0.06, z: STRIDE / 2 })] };
  return setCase("exercise-split-squat", {
    positions: [
      { hips: over, arms: HANGS, name: "load", arrives: 0.35 }, { ...swing, name: "out", arrives: 0.3 }, { ...high, name: "apart", arrives: 0.3 },
      ...THRICE.flatMap((n) => [{ ...low, name: `bottom${n}`, arrives: 1.5 }, { ...low, name: `held${n}`, arrives: 0.2 }, { ...high, name: `top${n}`, arrives: 1.2 }, { ...high, name: `rest${n}`, arrives: 0.3 }]),
      { ...swing, name: "in", arrives: 0.3 }, { hips: over, arms: HANGS, name: "home", arrives: 0.3 }, { hips: {}, arms: HANGS, name: "stood", arrives: 0.4 },
    ],
    contacts: [
      ...stood("left", "begin", "load"), ...PARTS.map((part) => footing(`left${part}`, { z: STRIDE }, { from: "apart", to: "rest3", sets: null })), ...stood("left", "home", null),
      footing("rightHeel", {}, { from: "begin", to: "out", sets: null }), footing("rightHeel", {}, { from: "in", to: null, sets: null }), footing("rightToePads", {}, { from: "begin", to: null, sets: null }),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "load" }, { bodies: ["a"], from: "apart", to: "rest3" }, { bodies: ["a"], from: "home", to: null }],
    also: THRICE.flatMap((n) => lunged(side, `set/bottom${n}`)),
  });
}

/** The legs come up in turn, `side` first, and the arm of the other side goes ahead with each. */
function marching(name: string, side: AutoMovieHumanSide, foot: { readonly y: number; readonly z: number }, shows: (raised: AutoMovieHumanSide, when: string) => ISeen): IStagedCase {
  const raised = (n: number): AutoMovieHumanSide => ((n % 2 === 1) === (side === "left") ? "left" : "right");
  const over = (n: number): footing.IShift => ({ x: -0.06 * out(raised(n)), y: -0.01 });
  return setCase(name, {
    positions: [
      { hips: over(1), arms: HANGS, name: "load", arrives: 0.4 },
      ...THRICE.flatMap((n): readonly setCase.IPosition[] => {
        const leg: AutoMovieHumanSide = raised(n);
        return [
          { hips: over(n), arms: HANGS, feet: [floorWay.raised(`${leg}Foot`, foot)], hands: { [other(leg)]: { at: armAt(35, 85) }, [leg]: { at: armAt(-25, 75) } }, name: `top${n}`, arrives: 0.35 }, { hips: n === 3 ? {} : { y: -0.01 }, arms: [0, 60], name: `bottom${n}`, arrives: 0.35 },
          ...(n === 3 ? [] : [{ hips: over(n + 1), arms: [0, 60] as const, name: `rest${n}`, arrives: 0.1 }]),
        ];
      }),
      { hips: {}, arms: HANGS, name: "stood", arrives: 0.5 },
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
    also: THRICE.flatMap((n) => [...shows(raised(n), `set/top${n}`), seen.past(`${raised(n)}Foot`, onPart("ground", "top"), seen.UP, `set/top${n}`, { least: 0.15 }), seen.past(`${other(raised(n))}Palm`, `${raised(n)}Palm`, seen.AHEAD, `set/top${n}`, { least: 0.2 })]),
  });
}

/** Three jumps with the feet apart and the arms over the head, and three back. */
function jumpingJack(): IStagedCase {
  const overhead = onSides({ fingers: FINGERS.flat, at: { out: 0.28, up: 0.73, ahead: 0.02, fingers: { x: -0.2, y: 1, z: 0 }, palm: { x: -1, y: -0.2, z: 0 } } });
  const wide = onSides({ fingers: FINGERS.flat, at: { out: 0.76, up: 0.2, ahead: 0.02, fingers: { x: 1, y: 0, z: 0 }, palm: { x: 0, y: -1, z: 0 } } });
  const feet = (x: number, y: number) => SIDES.map((side) => footRaised(side, { x: x * out(side), y }));
  return setCase("exercise-jumping-jack", {
    positions: [
      ...THRICE.flatMap((n): readonly setCase.IPosition[] => [
        { hips: { y: -0.07 }, arms: HANGS, name: `dips${n}`, arrives: 0.3 }, { hips: { y: 0.05 }, arms: HANGS, hands: wide, name: `takeoffOut${n}`, arrives: 0.12 },
        { hips: null, arms: HANGS, hands: wide, feet: feet(0.13, 0.07), name: `flyOut${n}`, arrives: 0.09 }, { hips: null, arms: HANGS, hands: overhead, name: `landOut${n}`, arrives: 0.09, }, { hips: { y: -0.08 }, arms: HANGS, hands: overhead, sets: `landOut${n}`, name: `open${n}`, arrives: 0.2 },
        { hips: { y: 0.01 }, arms: HANGS, hands: wide, name: `takeoffIn${n}`, arrives: 0.14 }, { hips: null, arms: HANGS, hands: wide, feet: feet(0.13, 0.07), name: `flyIn${n}`, arrives: 0.09 }, { hips: null, arms: [0, 5], name: `landIn${n}`, arrives: 0.09 },
        { hips: { y: -0.05 }, arms: HANGS, sets: `landIn${n}`, name: `closed${n}`, arrives: 0.2 }, { hips: {}, arms: HANGS, name: `top${n}`, arrives: 0.25 },
      ]),
    ],
    contacts: SIDES.flatMap((side) => PARTS.flatMap((part) => [
      ...THRICE.flatMap((n) => [
        footing(`${side}${part}`, {}, { from: n === 1 ? "begin" : `landIn${n - 1}`, to: `takeoffOut${n}`, sets: null }), footing(`${side}${part}`, { x: 0.24 * out(side) }, { from: `landOut${n}`, to: `takeoffIn${n}`, sets: null }),
      ]),
      footing(`${side}${part}`, {}, { from: "landIn3", to: null, sets: null }),
    ])),
    balanced: [{ bodies: ["a"], from: "top3", to: null }],
    also: THRICE.flatMap((n) => [
      seen.apart("leftSole", "rightSole", `set/open${n}`, { least: 0.4 }), seen.apart("leftSole", "rightSole", `set/top${n}`, { most: 0.35 }),
      ...SIDES.flatMap((side) => [
        seen.past(`${side}Palm`, "crown", seen.UP, `set/open${n}`, { least: 0 }), seen.past(`${side}UpperArm`, `${side}Palm`, seen.UP, `set/top${n}`, { least: 0.2 }), ...["flyOut", "flyIn"].map((fly) => seen.past(`${side}ToePads`, onPart("ground", "top"), seen.UP, `set/${fly}${n}`, { least: 0.005 })),
      ]),
    ]),
  });
}

/** The back comes to a wall as the thighs come level, and stays on it. */
function wallSit(): IStagedCase {
  const low: IPose = { hips: { y: -0.43, z: -0.43 }, chest: { z: -0.43 }, arms: [15, 20] };
  return setCase("exercise-wall-sit", {
    positions: [{ ...low, name: "seated", arrives: 1.2 }, { ...low, name: "release", arrives: 2 }, { hips: { y: -0.2, z: -0.25 }, chest: { z: -0.05 }, arms: [40, 10], name: "leaves", arrives: 0.6 }, { hips: {}, arms: HANGS, name: "stood", arrives: 0.6 }],
    contacts: [
      ...SIDES.flatMap((side) => stood(side, "begin", null)),
      // The wall faces ahead, as the back does behind the person.
      ...["lowerBack", "upperBack"].map((part): IContact => ({ a: onPart("wall", "face"), b: onPart("a", part), hold: { ...tilted(30), x: KEPT, y: { type: "held", value: 0 }, z: KEPT }, from: "seated", to: "release", sets: "still" })),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "still" }, { bodies: ["a"], from: "stood", to: null }],
    beside: () => [placeModel({ declaration: AutoMovieArchetypeWall.create({ location: here(), id: "wall", kind: "full", height: 2.4, length: 1.6, thickness: 0.12, mass: 200 }), at: { x: 0, y: 0, z: -0.62 }, fixed: true })],
    also: [
      seen.moved("hips", "set/still", "set/seated", { most: -0.25 }, seen.UP), seen.moved("hips", "set/release", "set/stood", { least: 0.25 }, seen.UP),
      ...SIDES.flatMap((side) => [...levelled(side, ["set/seated", "set/release"]), seen.bent(`${side}LowerLeg`, "set/seated", 78, 102)]), seen.past("upperBack", onPart("wall", "face"), seen.AHEAD, ["set/seated", "set/release"], { least: -0.03, most: 0.04 }),
    ],
  });
}

/** A tall stand for ten seconds, with the palms ahead beside the thighs or as the arms hang. */
function mountainPose(name: string, enters: number, opened: boolean): IStagedCase {
  const tall: IPose = { hips: {}, arms: HANGS, ...(opened ? { hands: onSides({ fingers: FINGERS.flat, at: { out: 0.24, up: -0.37, ahead: 0.02, fingers: { x: 0, y: -1, z: 0 }, palm: { x: 0, y: 0, z: 1 } } }) } : {}) };
  return setCase(name, {
    positions: [{ ...tall, name: "settled", arrives: enters }, { ...tall, name: "held", arrives: 10 }], contacts: SIDES.flatMap((side) => stood(side, "begin", null)), balanced: [{ bodies: ["a"], from: "begin", to: null }],
    also: [
      seen.moved("crown", "set/settled", ["set/settled", "set/held"], { most: 0.03 }), seen.leans("hips", "crown", seen.UP, ["set/settled", "set/held"], { most: 8 }), ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, "set/settled", -5, 10)),
      ...(opened ? SIDES.map((side) => seen.past(`${side}UpperLeg`, `${side}Palm`, seen.UP, "set/settled", { least: 0.02 })) : []),
    ],
  });
}

function stood(side: AutoMovieHumanSide, from: string, to: string | null): readonly IContact[] {
  return PARTS.map((part) => footing(`${side}${part}`, {}, { from, to, sets: null }));
}

function levelled(side: AutoMovieHumanSide, when: seen.IWhen): ISeen {
  return [seen.past(`${side}UpperLeg`, `${side}LowerLeg`, seen.UP, when, { least: -0.12, most: 0.1 })];
}

/** The front thigh is level, both knees are bent, and the feet are far apart. */
function lunged(lead: AutoMovieHumanSide, when: string): ISeen {
  return [...levelled(lead, when), seen.bent(`${lead}LowerLeg`, when, 70, 108), seen.bent(`${other(lead)}LowerLeg`, when, 70, 115), seen.past(`${lead}Sole`, `${other(lead)}Sole`, seen.AHEAD, when, { least: 0.4 })];
}

function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

function out(side: AutoMovieHumanSide): number {
  return side === "left" ? 1 : -1;
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const PARTS = ["Heel", "ToePads"] as const;
const THRICE: readonly number[] = [1, 2, 3];
const HANGS = [0, 5] as const;
const KEPT = { type: "kept", at: at("set/seated") } as const;

/** Metres of a step into a lunge. */
const STRIDE: number = 0.8;
