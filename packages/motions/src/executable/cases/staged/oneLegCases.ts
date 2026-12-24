import { AutoMovieArchetypeBench, AutoMovieArchetypeDumbbell, AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieStagingStatement } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "./FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { legSeen } from "./legSeen";
import { promised } from "./promised";
import { setCase } from "./setCase";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IBalance = AutoMovieMotionPassage.ICourse.IBalance;

/**
 * Exercises in which one leg carries most of the body. Position `low<n>` is the lowest one of
 * repetition `n`, counted from 1, `held<n>` the end of the rest there and `high<n>` the highest.
 *
 * All metres, degrees and seconds are chosen for the grown person of the cases. The ankle bends up
 * by 13 degrees alone, so with a flat foot the hips go back about as far as a thigh is long.
 */
export function oneLegCases(): readonly IStagedCase[] {
  return [
    ...SIDES.flatMap((side) => [
      reverseLunge(`reverse-lunge-${side}`, [side, side]), lateralLunge(side), walkingLunge(`walking-lunge-${side}`, side, { rest: 0.4, pause: 0.3 }),
      splitSquat(side), stepUp(`step-up-${side}`, [side, side]), pistolSquat(side), deadlift(side),
    ]),
    // The author says how deep it goes, and the exercise does not.
    reverseLunge("reverse-lunge-shallow", ["right", "right"], { sinks: 0.17, knee: [35, 75] }),
    reverseLunge("reverse-lunge-alternate", ["right", "left"]),
    stepUp("step-up-alternate", ["right", "left"]),
    // Nothing holds the body at the bottom or at the top.
    walkingLunge("walking-lunge-unbroken", "left", { rest: 0, pause: 0 }),
  ];
}

/** The other foot steps back, its knee goes down toward the ground, and the front foot drives the body up again. */
function reverseLunge(name: string, sides: readonly AutoMovieHumanSide[], { sinks = 0.38, knee = [75, 105] }: { readonly sinks?: number; readonly knee?: readonly [number, number] } = {}): IStagedCase {
  const apart: footing.IShift = { y: -0.12, z: -0.36 };
  return setCase(`one-leg-${name}`, {
    positions: [
      ...sides.flatMap((side, index): readonly setCase.IPosition[] => {
        const [n, over] = [index + 1, { x: 0.07 * outward(side) }];
        const low = { hips: { y: -sinks, z: -0.38 }, chest: { z: -0.33 }, arms: [10, 5] } as const;
        const swing = { hips: { ...over, y: -0.03, z: -0.05 }, arms: HANGING, feet: [footRaised(otherOf(side), { y: 0.06, z: -STRIDE / 2 })] } as const;
        return [
          { name: `load${n}`, arrives: n === 1 ? LOAD : REST, hips: over, arms: HANGING }, { ...swing, name: `out${n}`, arrives: STEP / 2 }, { name: `apart${n}`, arrives: STEP / 2, hips: apart, arms: HANGING },
          { ...low, name: `low${n}`, arrives: DOWN }, { ...low, name: `held${n}`, arrives: PAUSE }, { name: `high${n}`, arrives: UP, hips: apart, arms: HANGING },
          { ...swing, name: `back${n}`, arrives: STEP / 2 }, { name: `home${n}`, arrives: STEP / 2, hips: over, arms: HANGING },
        ];
      }),
      RESTS,
    ],
    contacts: SIDES.flatMap((foot) => stepping(foot, sides.flatMap((side, index) => {
      const n: number = index + 1;
      return foot === side ? [] : [{ leaves: `load${n}`, comes: `home${n}`, between: [footing(`${foot}ToePads`, { z: -STRIDE }, { from: `apart${n}`, to: `high${n}`, sets: null })] }];
    }))),
    balanced: [...sides.map((_, index): IBalance => ({ bodies: ["a"], from: index === 0 ? "begin" : `home${index}`, to: `load${index + 1}` })), ...sides.map((_, index): IBalance => apartSpan(index + 1)), { bodies: ["a"], from: `home${sides.length}`, to: null }],
    also: sides.flatMap((side, index) => [
      legSeen.bent(side, `set/low${index + 1}`, ...knee), ...(sinks < 0.3 ? [] : lunged(side, `set/low${index + 1}`)),
    ]),
  });
}

/** One foot steps out to its side and bends there, while the other leg stays straight and rolls onto the inner edge of its foot. */
function lateralLunge(side: AutoMovieHumanSide): IStagedCase {
  const [out, wide] = [outward(side), 0.6];
  const other: AutoMovieHumanSide = otherOf(side);
  const over: footing.IShift = { x: -0.07 * out };
  const apart: footing.IShift = { x: 0.3 * out, y: -0.08 };
  const low = { hips: { x: 0.525 * out, y: -0.24, z: -0.27 }, chest: { x: 0.525 * out, z: -0.11 }, arms: [80, 30] } as const;
  const swing = { hips: { y: -0.02 }, arms: HANGING, feet: [footRaised(side, { x: (wide / 2) * out, y: 0.06 })] } as const;
  return setCase(`one-leg-lateral-lunge-${side}`, {
    positions: [
      ...TWICE.flatMap((n): readonly setCase.IPosition[] => [
        { name: `load${n}`, arrives: n === 1 ? LOAD : REST, hips: over, arms: HANGING }, { ...swing, name: `out${n}`, arrives: STEP / 2 }, { name: `apart${n}`, arrives: STEP / 2, hips: apart, arms: HANGING },
        { ...low, name: `low${n}`, arrives: DOWN }, { ...low, name: `held${n}`, arrives: PAUSE }, { name: `high${n}`, arrives: UP, hips: apart, arms: HANGING },
        { ...swing, name: `back${n}`, arrives: STEP / 2 }, { name: `home${n}`, arrives: STEP / 2, hips: over, arms: HANGING },
      ]),
      RESTS,
    ],
    contacts: [
      ...stepping(side, TWICE.map((n) => ({ leaves: `load${n}`, comes: `home${n}`, between: stood(side, { x: wide * out }, { from: `apart${n}`, to: `high${n}`, sets: null }) }))),
      ...stepping(other, TWICE.map((n) => ({
        leaves: `apart${n}`, comes: `high${n}`, lowers: `held${n}`, between: [{ ...footing(`${other}ToePads`, {}, { from: `apart${n}`, to: `high${n}`, sets: null }), hold: EDGE }],
      }))),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "load1" }, ...TWICE.map(apartSpan), { bodies: ["a"], from: "home2", to: null }],
    also: TWICE.flatMap((n) => [
      legSeen.bent(side, `set/low${n}`, 60, 105), legSeen.bent(other, `set/low${n}`, -2, 25),
      promised(`both soles are far apart at ${n}`, here(), at(`set/low${n}`), { type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a", `${side}Sole`), along: { x: out, y: 0, z: 0 } }, { least: 0.5 }),
    ]),
  });
}

/** Lunge ahead, bring the rear foot up beside the front one, and lunge with the other leg. */
function walkingLunge(name: string, first: AutoMovieHumanSide, { rest, pause }: { readonly rest: number; readonly pause: number }): IStagedCase {
  const worked = (n: number): AutoMovieHumanSide => (n % 2 === 1 ? first : otherOf(first));
  return setCase(`one-leg-${name}`, {
    positions: [
      ...TWICE.flatMap((n): readonly setCase.IPosition[] => {
        const [lead, base] = [worked(n), (n - 1) * STRIDE];
        const out: number = outward(lead);
        const apart: setCase.IPosition["hips"] = { y: -0.13, z: base + 0.43 };
        const low = { hips: { y: -0.38, z: base + 0.48 }, chest: { z: base + 0.53 }, arms: [10, 5] } as const;
        return [
          ...(n > 1 && rest === 0 ? [] : [{ name: `load${n}`, arrives: n === 1 ? LOAD : rest, hips: { x: -0.07 * out, z: base }, arms: HANGING }]),
          { name: `out${n}`, arrives: STEP / 2, hips: { x: -0.06 * out, y: -0.03, z: base + 0.15 }, arms: HANGING, feet: [footRaised(lead, { y: 0.06, z: base + STRIDE / 2 })] },
          { name: `apart${n}`, arrives: STEP / 2, hips: apart, arms: HANGING }, { ...low, name: `low${n}`, arrives: DOWN }, ...(pause === 0 ? [] : [{ ...low, name: `held${n}`, arrives: pause }]),
          { name: `high${n}`, arrives: UP, hips: apart, arms: HANGING },
          { name: `up${n}`, arrives: STEP / 2, hips: { x: 0.06 * out, y: -0.03, z: base + 0.76 }, arms: HANGING, feet: [footRaised(otherOf(lead), { y: 0.06, z: base + STRIDE / 2 })] },
          { name: `home${n}`, arrives: STEP / 2, hips: { x: 0.07 * out, z: base + STRIDE }, arms: HANGING },
        ];
      }),
      { ...RESTS, hips: { z: TWICE.length * STRIDE } },
    ],
    contacts: SIDES.flatMap((foot) => {
      let [since, z] = ["begin", 0];
      return [
        ...TWICE.flatMap((n): readonly IContact[] => {
          const leads: boolean = worked(n) === foot;
          const loaded: string = n > 1 && rest === 0 ? `home${n - 1}` : `load${n}`;
          const place: footing.IShift = { z };
          const left: readonly IContact[] = leads ? stood(foot, place, { from: since, to: loaded, sets: null })
            // The heel comes up as the hips go ahead, and the ball bears on.
            : [footing(`${foot}Heel`, place, { from: since, to: `out${n}`, sets: null }), footing(`${foot}ToePads`, place, { from: since, to: `high${n}`, sets: null })];
          [since, z] = [leads ? `apart${n}` : `home${n}`, n * STRIDE];
          return left.filter(({ from, to }) => from !== to);
        }),
        ...stood(foot, { z }, { from: since, to: null, sets: null }),
      ];
    }),
    balanced: [{ bodies: ["a"], from: "begin", to: "load1" }, ...TWICE.map(apartSpan), { bodies: ["a"], from: "home2", to: null }],
    also: TWICE.flatMap((n) => [legSeen.bent(worked(n), `set/low${n}`, 75, 105), ...lunged(worked(n), `set/low${n}`)]),
  });
}

/** The ball of the rear foot is on a bench behind, and the front leg lowers and lifts the body. */
function splitSquat(side: AutoMovieHumanSide): IStagedCase {
  const rear: AutoMovieHumanSide = otherOf(side);
  const over: footing.IShift = { x: 0.07 * outward(side), z: -0.05 };
  const lifted = { hips: over, arms: HANGING, feet: [footRaised(rear, { y: BENCH + 0.12, z: -0.55 })] } as const;
  const high = { hips: { x: 0.02 * outward(side), y: -0.04, z: -0.2 }, arms: HANGING } as const;
  const low = { hips: { x: 0.02 * outward(side), y: -0.38, z: -0.38 }, chest: { z: -0.26 }, arms: [25, 5] } as const;
  return setCase(`one-leg-bulgarian-split-squat-${side}`, {
    positions: [
      { name: "load", arrives: 0.4, hips: over, arms: HANGING }, { ...lifted, name: "lifts", arrives: 0.4 }, { ...high, name: "on", arrives: 0.4 },
      ...TWICE.flatMap((n): readonly setCase.IPosition[] => [
        { ...low, name: `low${n}`, arrives: DOWN }, { ...low, name: `held${n}`, arrives: PAUSE }, { ...high, name: `high${n}`, arrives: UP }, { ...high, name: `rest${n}`, arrives: REST },
      ]),
      { ...lifted, name: "off", arrives: 0.4 }, { name: "home", arrives: 0.4, hips: over, arms: HANGING }, RESTS,
    ],
    contacts: [
      ...stood(side, {}, { from: "begin", to: null, sets: null }),
      ...stepping(rear, [{ leaves: "load", comes: "home", between: [{ a: onPart("bench", "surface"), b: onPart("a", `${rear}ToePads`), hold: ON_BENCH, from: "on", to: "rest2", sets: null }] }]),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "load" }, { bodies: ["a"], from: "on", to: "rest2" }, { bodies: ["a"], from: "home", to: null }],
    beside: () => [placeModel({
      declaration: AutoMovieArchetypeBench.create({ location: here(), id: "bench", kind: "flat", length: 1.25, height: BENCH, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3 }, 1),
      // It lies across the way.
      at: { x: 0, y: 0, z: -0.85 }, facing: 90, fixed: true,
    })],
    also: TWICE.flatMap((n) => [legSeen.bent(side, `set/low${n}`, 75, 105), legSeen.levelThigh(side, `set/low${n}`, 20)]),
  });
}

/** One foot goes on a box and lifts the body there, and the other foot goes down first. */
function stepUp(name: string, sides: readonly AutoMovieHumanSide[]): IStagedCase {
  const landed: footing.IShift = { y: -0.04, z: 0.18 };
  return setCase(`one-leg-${name}`, {
    positions: [
      ...sides.flatMap((lead, index): readonly setCase.IPosition[] => {
        const [n, out, trail] = [index + 1, outward(lead), otherOf(lead)];
        const clears = (foot: AutoMovieHumanSide, z: number) => [footRaised(foot, { y: BOX + 0.1, z })];
        return [
          { name: `load${n}`, arrives: n === 1 ? LOAD : PAUSE, hips: { x: -0.07 * out }, arms: HANGING },
          { name: `lift${n}`, arrives: STEP / 2, hips: { x: -0.06 * out, z: 0.05 }, arms: HANGING, feet: clears(lead, 0.2) },
          { name: `on${n}`, arrives: STEP / 2, hips: landed, arms: HANGING },
          { name: `drives${n}`, arrives: 0.3 * UP, hips: { x: 0.04 * out, y: 0.06, z: 0.33 }, arms: HANGING },
          { name: `follows${n}`, arrives: 0.35 * UP, hips: { x: 0.06 * out, y: 0.22, z: 0.42 }, arms: HANGING, feet: clears(trail, 0.28) },
          { name: `high${n}`, arrives: 0.35 * UP, hips: { y: BOX, z: ON }, arms: HANGING },
          { name: `turns${n}`, arrives: REST, hips: { x: 0.07 * out, y: BOX, z: ON }, arms: HANGING },
          { name: `lowers${n}`, arrives: 0.4 * DOWN, hips: { x: 0.06 * out, y: 0.24, z: 0.36 }, arms: HANGING, feet: clears(trail, 0.22) },
          { name: `down${n}`, arrives: 0.6 * DOWN, hips: landed, arms: HANGING },
          { name: `leaves${n}`, arrives: STEP / 2, hips: { x: -0.05 * out, z: 0.06 }, arms: HANGING, feet: clears(lead, 0.2) },
          { name: `home${n}`, arrives: STEP / 2, hips: {}, arms: HANGING },
        ];
      }),
      RESTS,
    ],
    contacts: SIDES.flatMap((foot) => {
      let [heel, toes] = ["begin", "begin"];
      return [
        ...sides.flatMap((lead, index): readonly IContact[] => {
          const n: number = index + 1;
          const left: readonly IContact[] = lead === foot
            ? [...stoodSince(foot, heel, toes, [`load${n}`, `load${n}`]), onBox(foot, { from: `on${n}`, to: `down${n}`, sets: null })]
            : [...stoodSince(foot, heel, toes, [`lift${n}`, `drives${n}`]), onBox(foot, { from: `high${n}`, to: `turns${n}`, sets: null })];
          // The toes reach the ground first behind the body.
          [heel, toes] = lead === foot ? [`home${n}`, `home${n}`] : [`leaves${n}`, `down${n}`];
          return left;
        }),
        ...stoodSince(foot, heel, toes, [null, null]),
      ];
    }),
    balanced: [{ bodies: ["a"], from: "begin", to: "load1" }, ...sides.map((_, index): IBalance => ({ bodies: ["a"], from: `high${index + 1}`, to: `turns${index + 1}` })), { bodies: ["a"], from: `home${sides.length}`, to: null }],
    beside: () => [placeModel({
      declaration: AutoMovieArchetypePlyoBox.create({ location: here(), id: "box", kind: "wood", height: BOX, width: 0.7, depth: 0.5, mass: 19 }), at: { x: 0, y: 0, z: 0.5 }, fixed: true,
    })],
    also: sides.flatMap((lead, index) => [
      legSeen.bent(lead, `set/on${index + 1}`, 50, 110), legSeen.bent(lead, `set/high${index + 1}`, -2, 25),
      // The other leg gives no push on the way.
      promised(`the other foot hangs at ${index + 1}`, here(), at(`set/follows${index + 1}`), { type: "distance", from: onPart("box", "surface"), to: onPart("a", `${otherOf(lead)}ToePads`), along: UPWARD }, { least: 0.02 }),
    ]),
  });
}

/** A squat on one leg while the other one stays straight ahead, with the arms ahead too. */
function pistolSquat(side: AutoMovieHumanSide): IStagedCase {
  const [over, lean] = [0.09 * outward(side), 50];
  const other: AutoMovieHumanSide = otherOf(side);
  const high = { hips: { x: over, z: -0.02 }, arms: [90, 0], feet: [footRaised(other, { y: 0.16, z: 0.46 })] } as const;
  const low = { hips: { x: over, y: -0.5, z: -0.32 }, chest: { x: over, z: -0.1 }, arms: [90 + lean, 0], feet: [footRaised(other, { y: 0.42, z: 0.53 })] } as const;
  return standing(`one-leg-pistol-squat-${side}`, side, high, low, {
    also: TWICE.flatMap((n) => [
      legSeen.bent(side, `set/low${n}`, 100, 130), legSeen.bent(other, `set/low${n}`, -2, 35),
      // At least as low as a level thigh.
      promised(`the hips are as low as the knee at ${n}`, here(), at(`set/low${n}`), { type: "angle", a: { type: "world" }, axisA: UPWARD, b: { type: "aimed", from: onPart("a", `${side}UpperLeg`), axis: AHEAD, toward: onPart("a", `${side}LowerLeg`) }, axisB: AHEAD }, { most: 100 }),
    ]),
  });
}

/** The trunk tips ahead over one leg until it makes one level line with the other leg. A dumbbell hangs from each hand. */
function deadlift(side: AutoMovieHumanSide): IStagedCase {
  const [over, lean] = [0.09 * outward(side), 80];
  const other: AutoMovieHumanSide = otherOf(side);
  const high = { hips: { x: over }, arms: HANGING, feet: [footRaised(other, { y: 0.05, z: -0.05 })] } as const;
  const low = { hips: { x: over, y: -0.04, z: -0.14 }, chest: { x: over, z: 0.14 }, arms: [lean, 0], feet: [footRaised(other, { y: 0.73, z: -1.12 })] } as const;
  return standing(`one-leg-single-leg-deadlift-${side}`, side, high, low, {
    fingers: FINGERS.gripped, bodies: ["a", "left", "right"],
    beside: () => SIDES.map((hand): IPlacedModel => {
      const { body: { id, location, rig }, ...placed } = placeModel({
        declaration: AutoMovieArchetypeDumbbell.create({ location: here(), id: hand, kind: "fixed", handle: 0.13, diameter: 0.034, squat: 0.9, mass: 8 }, 1), at: { x: 0, y: 0, z: 0 },
      });
      // The hand that holds it places it.
      return { ...placed, body: { id, location, rig } };
    }),
    also: [
      ...SIDES.map((hand) => AutoMovieMotionContact.rest({
        // The handle lies across the palm.
        id: `${hand} holds`, location: here(), from: STAGE_START, lasts: null, a: onPart("a", `${hand}Palm`), b: onPart(hand, "grip"), hold: ACROSS, lead: 1, stance: UNSTATED,
      })),
      ...TWICE.flatMap((n) => [
        legSeen.bent(side, `set/low${n}`, 0, 30),
        promised(`the free leg is level at ${n}`, here(), at(`set/low${n}`), { type: "angle", a: { type: "world" }, axisA: UPWARD, b: { type: "aimed", from: onPart("a", `${other}UpperLeg`), axis: AHEAD, toward: onPart("a", `${other}Foot`) }, axisB: AHEAD }, { least: 75, most: 105 }),
        ...SIDES.map((hand) => promised(`the ${hand} weight goes down at ${n}`, here(), at(`set/low${n}`), { type: "distance", from: held(onPart("a", `${hand}Palm`), STAGE_START), to: onPart("a", `${hand}Palm`) }, { least: 0.25 })),
      ]),
    ],
  });
}

/** Two repetitions over one foot that never leaves its place. The other one goes up before them and comes down after them. */
function standing(
  name: string, side: AutoMovieHumanSide, high: Omit<setCase.IPosition, "name" | "arrives">, low: Omit<setCase.IPosition, "name" | "arrives">,
  { bodies = ["a"], ...more }: { readonly bodies?: readonly [string, ...string[]] } & Pick<setCase.ISet, "fingers" | "beside" | "also">,
): IStagedCase {
  const over = { hips: { x: 0.08 * outward(side) }, arms: HANGING } as const;
  return setCase(name, {
    ...more,
    positions: [
      { ...over, name: "load", arrives: 0.4 }, { ...high, name: "ready", arrives: 0.5 },
      ...TWICE.flatMap((n): readonly setCase.IPosition[] => [
        { ...low, name: `low${n}`, arrives: DOWN }, { ...low, name: `held${n}`, arrives: PAUSE }, { ...high, name: `high${n}`, arrives: UP }, { ...high, name: `rest${n}`, arrives: REST },
      ]),
      { ...over, name: "home", arrives: 0.6 }, RESTS,
    ],
    contacts: [...stood(side, {}, { from: "begin", to: null, sets: null }), ...stepping(otherOf(side), [{ leaves: "load", comes: "home", between: [] }])],
    balanced: [{ bodies, from: "begin", to: null }],
  });
}

/** Both ends of one foot at a place. */
function stood(side: AutoMovieHumanSide, place: footing.IShift, span: Pick<IContact, "from" | "to" | "sets">): readonly IContact[] {
  return PARTS.map((part) => footing(`${side}${part}`, place, span));
}

/** One foot where it stood at the begin, whose heel and toes come and go at moments of their own. */
function stoodSince(side: AutoMovieHumanSide, heel: string, toes: string, [heelTo, toesTo]: readonly [string | null, string | null]): readonly IContact[] {
  return [
    // A heel that comes later than its toes goes down over them.
    footing(`${side}Heel`, {}, { from: heel, to: heelTo, sets: heel === toes ? null : toes }), footing(`${side}ToePads`, {}, { from: toes, to: toesTo, sets: null }),
  ];
}

/** One foot that stands where it stood at the begin, except on some ways. */
function stepping(side: AutoMovieHumanSide, ways: readonly IWay[]): readonly IContact[] {
  const back = (way: IWay | undefined, to: string | null): readonly IContact[] => {
    const span = { from: way?.comes ?? "begin", to };
    return [footing(`${side}Heel`, {}, { ...span, sets: way?.lowers ?? null }), footing(`${side}ToePads`, {}, { ...span, sets: null })];
  };
  return [...ways.flatMap((way, index) => [...back(ways[index - 1], way.leaves), ...way.between]), ...back(ways.at(-1), null)];
}

/** A time in which a foot is not where it stood at the begin. */
interface IWay {
  /** Position at which it goes, and at which it is back. */
  readonly leaves: string;
  readonly comes: string;

  /** Position from which the heel goes down again over toes that stay. Absent, the foot comes through the air. */
  readonly lowers?: string;

  /** What it touches meanwhile. */
  readonly between: readonly IContact[];
}

/** A sole on the middle of the box. */
function onBox(side: AutoMovieHumanSide, span: Pick<IContact, "from" | "to" | "sets">): IContact {
  const a: IAutoMovieFrameOffset = shifted(onPart("box", "surface"), { x: 0.09 * outward(side) });
  return { a, b: onPart("a", `${side}Sole`), ...span };
}

/** Both feet bear from the step to the way back. */
function apartSpan(n: number): IBalance {
  return { bodies: ["a"], from: `low${n}`, to: `held${n}` };
}

/** The front thigh is level, and the rear knee is close to the ground without touching it. */
function lunged(front: AutoMovieHumanSide, moment: string): readonly IAutoMovieStagingStatement[] {
  const rear: AutoMovieHumanSide = otherOf(front);
  return [
    legSeen.levelThigh(front, moment, 20),
    promised(`the ${rear} knee is low at ${moment.split("/").at(-1)}`, here(), at(moment), { type: "distance", from: onPart("ground", "top"), to: onPart("a", `${rear}LowerLeg`), along: UPWARD }, { least: 0.05, most: 0.25 }),
  ];
}

function otherOf(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

function outward(side: AutoMovieHumanSide): number {
  return side === "left" ? 1 : -1;
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const TWICE: readonly number[] = [1, 2];
const PARTS = ["Heel", "ToePads"] as const;
const UPWARD = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };
const HANGING = [0, 5] as const;

/** Seconds of the first shift of the weight, of a step, of the way down, at the bottom, of the way up and at the top. */
const LOAD: number = 0.35;
const STEP: number = 0.6;
const DOWN: number = 1.4;
const PAUSE: number = 0.3;
const UP: number = 1;
const REST: number = 0.4;
const RESTS: setCase.IPosition = { name: "rest", arrives: 0.4, hips: {}, arms: HANGING };

/** Metres of a step on which both knees of a lunge bend square, the length of a leg. */
const STRIDE: number = 0.86;

/** Metres from the ground to the top of the bench and of the box, and ahead to the middle of the box. */
const BENCH: number = 0.43;
const BOX: number = 0.35;
const ON: number = 0.43;

const ZERO = { type: "held", value: 0 } as const;
const OPEN = { type: "open" } as const;
const bounded = (most: number) => ({ type: "bounded", least: -most, most }) as const;

/** The ball stays, and the foot rolls onto its edge. */
const EDGE: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(10), turnY: bounded(15), turnZ: bounded(25) };

/** The ball is on the middle line of the bench, wherever along it, and the foot stands on its toes. */
const ON_BENCH: IAutoMovieDirections = { x: ZERO, y: ZERO, z: bounded(0.3), turnX: OPEN, turnY: OPEN, turnZ: OPEN };
const ACROSS: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: ZERO, turnY: { type: "held", value: 90 }, turnZ: ZERO };
