import { AutoMovieArchetypeBench, AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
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
import { bodySeen as seen } from "./bodySeen";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { legSeen } from "./legSeen";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { setCase } from "./setCase";
import { weightHeld as weight } from "./weightHeld";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IBalance = AutoMovieMotionPassage.ICourse.IBalance;

/**
 * Exercises in which one leg carries most of the body. Position `low<n>` is the lowest one of
 * repetition `n`, counted from 1, `held<n>` the end of the rest there and `high<n>` the highest.
 *
 * All lengths, degrees and seconds are chosen. The ankle bends up
 * by 13 degrees alone, so with a flat foot the hips go back about as far as a thigh is long.
 */
export function oneLegCases(): readonly IStagedCase[] {
  return [
    ...SIDES.flatMap((side) => [
      reverseLunge(`reverse-lunge-${side}`, [side, side]), lateralLunge(side), walkingLunge(`walking-lunge-${side}`, side, { rest: 0.4, pause: 0.3 }),
      splitSquat(`bulgarian-split-squat-${side}`, side), stepUp(`step-up-${side}`, [side, side]), pistolSquat(side), deadlift(side),
    ]),
    // The author says how deep it goes, and the exercise does not.
    reverseLunge("reverse-lunge-shallow", ["right", "right"], { sinks: 0.183, knee: [35, 75] }),
    reverseLunge("reverse-lunge-alternate", ["right", "left"]),
    stepUp("step-up-alternate", ["right", "left"]),
    // The instep finds the top of any bench.
    splitSquat("bulgarian-split-squat-low-bench", "right", 0.3), splitSquat("bulgarian-split-squat-high-bench", "right", 0.5),
    // Nothing holds the body at the bottom or at the top.
    walkingLunge("walking-lunge-unbroken", "left", { rest: 0, pause: 0 }),
  ];
}

/** The other foot steps back, its knee goes down toward the ground, and the front foot drives the body up again. */
function reverseLunge(name: string, sides: readonly AutoMovieBodySide[], { sinks = 0.409, knee = [75, 105] }: { readonly sinks?: number; readonly knee?: readonly [number, number] } = {}): IStagedCase {
  const apart: footing.IShift = limbs.legs({ y: -0.129, z: -0.387 });
  return setCase(`one-leg-${name}`, {
    positions: [
      ...sides.flatMap((side, index): readonly setCase.IPosition[] => {
        const [n, over] = [index + 1, { x: 0.07 * outOf(side) }];
        const low = { hips: limbs.legs({ y: -sinks, z: -0.409 }), chest: limbs.legs({ z: -0.355 }), arms: [10, 5] } as const;
        const swing = { hips: { ...over, ...limbs.legs({ y: -0.032, z: -0.054 }) }, arms: HANGING, feet: [footRaised(otherOf(side), limbs.legs({ y: 0.065, z: -STRIDE / 2 }))] } as const;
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
      return foot === side ? [] : [{ leaves: `load${n}`, comes: `home${n}`, between: [footing(`${foot}ToePads`, limbs.legs({ z: -STRIDE }), { from: `apart${n}`, to: `high${n}`, sets: null })] }];
    }))),
    balanced: [...sides.map((_, index): IBalance => ({ bodies: ["a"], from: index === 0 ? "begin" : `home${index}`, to: `load${index + 1}` })), ...sides.map((_, index): IBalance => apartSpan(index + 1)), { bodies: ["a"], from: `home${sides.length}`, to: null }],
    also: sides.flatMap((side, index) => [
      legSeen.bent(side, `set/low${index + 1}`, ...knee), ...(sinks < 0.323 ? [] : lunged(side, `set/low${index + 1}`)),
    ]),
  });
}

/** One foot steps out to its side and bends there, while the other leg stays straight and rolls onto the inner edge of its foot. */
function lateralLunge(side: AutoMovieBodySide): IStagedCase {
  const [out, wide] = [outOf(side), 0.645];
  const other: AutoMovieBodySide = otherOf(side);
  const over: footing.IShift = limbs.legs({ x: -0.075 * out });
  const apart: footing.IShift = limbs.legs({ x: 0.323 * out, y: -0.086 });
  const low = { hips: limbs.legs({ x: 0.565 * out, y: -0.258, z: -0.29 }), chest: limbs.legs({ x: 0.565 * out, z: -0.118 }), arms: [80, 30] } as const;
  const swing = { hips: limbs.legs({ y: -0.022 }), arms: HANGING, feet: [footRaised(side, limbs.legs({ x: (wide / 2) * out, y: 0.065 }))] } as const;
  return setCase(`one-leg-lateral-lunge-${side}`, {
    positions: [
      ...setCase.TWICE.flatMap((n): readonly setCase.IPosition[] => [
        { name: `load${n}`, arrives: n === 1 ? LOAD : REST, hips: over, arms: HANGING }, { ...swing, name: `out${n}`, arrives: STEP / 2 }, { name: `apart${n}`, arrives: STEP / 2, hips: apart, arms: HANGING },
        { ...low, name: `low${n}`, arrives: DOWN }, { ...low, name: `held${n}`, arrives: PAUSE }, { name: `high${n}`, arrives: UP, hips: apart, arms: HANGING },
        { ...swing, name: `back${n}`, arrives: STEP / 2 }, { name: `home${n}`, arrives: STEP / 2, hips: over, arms: HANGING },
      ]),
      RESTS,
    ],
    contacts: [
      ...stepping(side, setCase.TWICE.map((n) => ({ leaves: `load${n}`, comes: `home${n}`, between: stood(side, limbs.legs({ x: wide * out }), { from: `apart${n}`, to: `high${n}`, sets: null }) }))),
      ...stepping(other, setCase.TWICE.map((n) => ({
        leaves: `apart${n}`, comes: `high${n}`, lowers: `held${n}`, between: [{ ...footing(`${other}ToePads`, {}, { from: `apart${n}`, to: `high${n}`, sets: null }), hold: EDGE }],
      }))),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "load1" }, ...setCase.TWICE.map(apartSpan), { bodies: ["a"], from: "home2", to: null }],
    also: setCase.TWICE.flatMap((n) => [
      legSeen.bent(side, `set/low${n}`, 60, 105), legSeen.bent(other, `set/low${n}`, -2, 25),
      promised(`both soles are far apart at ${n}`, here(), at(`set/low${n}`), { type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a", `${side}Sole`), along: { x: out, y: 0, z: 0 } }, { least: limbs.leg(0.538) }),
    ]),
  });
}

/** Lunge ahead, bring the rear foot up beside the front one, and lunge with the other leg. */
function walkingLunge(name: string, first: AutoMovieBodySide, { rest, pause }: { readonly rest: number; readonly pause: number }): IStagedCase {
  const worked = (n: number): AutoMovieBodySide => (n % 2 === 1 ? first : otherOf(first));
  return setCase(`one-leg-${name}`, {
    positions: [
      ...setCase.TWICE.flatMap((n): readonly setCase.IPosition[] => {
        const [lead, base] = [worked(n), (n - 1) * STRIDE];
        const out: number = outOf(lead);
        const apart: setCase.IPosition["hips"] = limbs.legs({ y: -0.14, z: base + 0.462 });
        const low = { hips: limbs.legs({ y: -0.409, z: base + 0.516 }), chest: limbs.legs({ z: base + 0.57 }), arms: [10, 5] } as const;
        return [
          ...(n > 1 && rest === 0 ? [] : [{ name: `load${n}`, arrives: n === 1 ? LOAD : rest, hips: limbs.legs({ x: -0.075 * out, z: base }), arms: HANGING }]),
          { name: `out${n}`, arrives: STEP / 2, hips: limbs.legs({ x: -0.065 * out, y: -0.032, z: base + 0.161 }), arms: HANGING, feet: [footRaised(lead, limbs.legs({ y: 0.065, z: base + STRIDE / 2 }))] },
          { name: `apart${n}`, arrives: STEP / 2, hips: apart, arms: HANGING }, { ...low, name: `low${n}`, arrives: DOWN }, ...(pause === 0 ? [] : [{ ...low, name: `held${n}`, arrives: pause }]),
          { name: `high${n}`, arrives: UP, hips: apart, arms: HANGING },
          { name: `up${n}`, arrives: STEP / 2, hips: limbs.legs({ x: 0.065 * out, y: -0.032, z: base + 0.817 }), arms: HANGING, feet: [footRaised(otherOf(lead), limbs.legs({ y: 0.065, z: base + STRIDE / 2 }))] },
          { name: `home${n}`, arrives: STEP / 2, hips: limbs.legs({ x: 0.075 * out, z: base + STRIDE }), arms: HANGING },
        ];
      }),
      { ...RESTS, hips: limbs.legs({ z: setCase.TWICE.length * STRIDE }) },
    ],
    contacts: SIDES.flatMap((foot) => {
      let [since, z] = ["begin", 0];
      return [
        ...setCase.TWICE.flatMap((n): readonly IContact[] => {
          const leads: boolean = worked(n) === foot;
          const loaded: string = n > 1 && rest === 0 ? `home${n - 1}` : `load${n}`;
          const place: footing.IShift = limbs.legs({ z });
          const left: readonly IContact[] = leads ? stood(foot, place, { from: since, to: loaded, sets: null })
            // The heel comes up as the hips go ahead, and the ball bears on.
            : [footing(`${foot}Heel`, place, { from: since, to: `out${n}`, sets: null }), footing(`${foot}ToePads`, place, { from: since, to: `high${n}`, sets: null })];
          [since, z] = [leads ? `apart${n}` : `home${n}`, n * STRIDE];
          return left.filter(({ from, to }) => from !== to);
        }),
        ...stood(foot, limbs.legs({ z }), { from: since, to: null, sets: null }),
      ];
    }),
    balanced: [{ bodies: ["a"], from: "begin", to: "load1" }, ...setCase.TWICE.map(apartSpan), { bodies: ["a"], from: "home2", to: null }],
    also: setCase.TWICE.flatMap((n) => [legSeen.bent(worked(n), `set/low${n}`, 75, 105), ...lunged(worked(n), `set/low${n}`)]),
  });
}

/** The rear foot lies with its upper side on a bench behind, and the front leg lowers and lifts the body. */
function splitSquat(name: string, side: AutoMovieBodySide, bench: number = BENCH): IStagedCase {
  const rear: AutoMovieBodySide = otherOf(side);
  const over: footing.IShift = limbs.legs({ x: 0.075 * outOf(side), z: -0.054 });
  const lifted = { hips: over, arms: HANGING, feet: [footRaised(rear, { y: bench + 0.12, z: limbs.leg(-0.591) })] } as const;
  const high = { hips: limbs.legs({ x: 0.022 * outOf(side), y: -0.043, z: -0.215 }), arms: HANGING } as const;
  const low = { hips: limbs.legs({ x: 0.022 * outOf(side), y: -0.409, z: -0.409 }), chest: limbs.legs({ z: -0.28 }), arms: [25, 5] } as const;
  return setCase(`one-leg-${name}`, {
    positions: [
      { name: "load", arrives: 0.4, hips: over, arms: HANGING }, { ...lifted, name: "lifts", arrives: 0.4 }, { ...high, name: "on", arrives: 0.4 },
      ...setCase.TWICE.flatMap((n): readonly setCase.IPosition[] => [
        { ...low, name: `low${n}`, arrives: DOWN }, { ...low, name: `held${n}`, arrives: PAUSE }, { ...high, name: `high${n}`, arrives: UP }, { ...high, name: `rest${n}`, arrives: REST },
      ]),
      { ...lifted, name: "off", arrives: 0.4 }, { name: "home", arrives: 0.4, hips: over, arms: HANGING }, RESTS,
    ],
    contacts: [
      ...stood(side, {}, { from: "begin", to: null, sets: null }),
      ...stepping(rear, [{ leaves: "load", comes: "home", between: [{ a: onPart("bench", "top"), b: onPart("a", `${rear}FootTop`), hold: ON_BENCH, from: "on", to: "rest2", sets: null }] }]),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "load" }, { bodies: ["a"], from: "on", to: "rest2" }, { bodies: ["a"], from: "home", to: null }],
    beside: () => [placeModel({
      declaration: AutoMovieArchetypeBench.create({ location: here(), id: "bench", length: 1.25, height: bench, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3 }, 1),
      // It lies across the way.
      at: { x: 0, y: 0, z: -0.85 }, facing: 90, fixed: true,
    })],
    also: setCase.TWICE.flatMap((n) => [legSeen.bent(side, `set/low${n}`, 75, 105), legSeen.levelThigh(side, `set/low${n}`, 20), seen.past(`${rear}Sole`, `${rear}FootTop`, AXES.up, `set/low${n}`, { least: limbs.leg(0.022) })]),
  });
}

/** One foot goes on a box and lifts the body there, and the other foot goes down first. */
function stepUp(name: string, sides: readonly AutoMovieBodySide[]): IStagedCase {
  const landed: footing.IShift = limbs.metres({ y: -0.04, z: 0.18 });
  /** Standing on the box. */
  const over = { y: BOX, z: ON } as const;
  return setCase(`one-leg-${name}`, {
    positions: [
      ...sides.flatMap((lead, index): readonly setCase.IPosition[] => {
        const [n, out, trail] = [index + 1, outOf(lead), otherOf(lead)];
        const clears = (foot: AutoMovieBodySide, z: number) => [footRaised(foot, { y: BOX + 0.1, z })];
        return [
          { name: `load${n}`, arrives: n === 1 ? LOAD : PAUSE, hips: limbs.metres({ x: -0.07 * out }), arms: HANGING },
          { name: `lift${n}`, arrives: STEP / 2, hips: limbs.metres({ x: -0.06 * out, z: 0.05 }), arms: HANGING, feet: clears(lead, 0.2) },
          { name: `on${n}`, arrives: STEP / 2, hips: landed, arms: HANGING },
          { name: `drives${n}`, arrives: 0.3 * UP, over, hips: limbs.metres({ x: 0.04 * out, y: -0.29, z: -0.1 }), arms: HANGING },
          { name: `follows${n}`, arrives: 0.35 * UP, over, hips: limbs.metres({ x: 0.06 * out, y: -0.13, z: -0.01 }), arms: HANGING, feet: clears(trail, 0.28) },
          { name: `high${n}`, arrives: 0.35 * UP, over, hips: {}, arms: HANGING },
          { name: `turns${n}`, arrives: REST, over, hips: limbs.metres({ x: 0.07 * out }), arms: HANGING },
          { name: `lowers${n}`, arrives: 0.4 * DOWN, over, hips: limbs.metres({ x: 0.06 * out, y: -0.11, z: -0.07 }), arms: HANGING, feet: clears(trail, 0.22) },
          { name: `down${n}`, arrives: 0.6 * DOWN, hips: landed, arms: HANGING },
          { name: `leaves${n}`, arrives: STEP / 2, hips: limbs.metres({ x: -0.05 * out, z: 0.06 }), arms: HANGING, feet: clears(lead, 0.2) },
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
      declaration: AutoMovieArchetypePlyoBox.create({ location: here(), id: "box", height: BOX, width: 0.7, depth: 0.5, mass: 19 }), at: { x: 0, y: 0, z: 0.5 }, fixed: true,
    })],
    also: sides.flatMap((lead, index) => [
      legSeen.bent(lead, `set/on${index + 1}`, 50, 110), legSeen.bent(lead, `set/high${index + 1}`, -2, 25),
      // The other leg gives no push on the way.
      promised(`the other foot hangs at ${index + 1}`, here(), at(`set/follows${index + 1}`), { type: "distance", from: onPart("box", "top"), to: onPart("a", `${otherOf(lead)}ToePads`), along: AXES.up }, { least: 0.02 }),
    ]),
  });
}

/** A squat on one leg while the other one stays straight ahead, with the arms ahead too. */
function pistolSquat(side: AutoMovieBodySide): IStagedCase {
  const [over, lean] = [0.097 * outOf(side), 50];
  const other: AutoMovieBodySide = otherOf(side);
  const high = { hips: limbs.legs({ x: over, z: -0.022 }), arms: [90, 0], feet: [footRaised(other, limbs.legs({ y: 0.172, z: 0.495 }))] } as const;
  const low = { hips: limbs.legs({ x: over, y: -0.538, z: -0.344 }), chest: limbs.legs({ x: over, z: -0.108 }), arms: [90 + lean, 0], feet: [footRaised(other, limbs.legs({ y: 0.452, z: 0.57 }))] } as const;
  return standing(`one-leg-pistol-squat-${side}`, side, high, low, {
    also: setCase.TWICE.flatMap((n) => [
      legSeen.bent(side, `set/low${n}`, 100, 130), legSeen.bent(other, `set/low${n}`, -2, 35),
      // At least as low as a level thigh.
      promised(`the hips are as low as the knee at ${n}`, here(), at(`set/low${n}`), { type: "angle", a: { type: "world" }, axisA: AXES.up, b: { type: "aimed", from: onPart("a", `${side}UpperLeg`), axis: AXES.ahead, toward: onPart("a", `${side}LowerLeg`) }, axisB: AXES.ahead }, { most: 100 }),
    ]),
  });
}

/** The trunk tips ahead over one leg until it makes one level line with the other leg. A dumbbell hangs from each hand. */
function deadlift(side: AutoMovieBodySide): IStagedCase {
  const [over, lean] = [0.097 * outOf(side), 80];
  const other: AutoMovieBodySide = otherOf(side);
  const high = { hips: limbs.legs({ x: over }), arms: HANGING, feet: [footRaised(other, limbs.legs({ y: 0.054, z: -0.054 }))] } as const;
  const low = { hips: limbs.legs({ x: over, y: -0.043, z: -0.151 }), chest: limbs.legs({ x: over, z: 0.151 }), arms: [lean, 0], feet: [footRaised(other, limbs.legs({ y: 0.785, z: -1.204 }))] } as const;
  return standing(`one-leg-single-leg-deadlift-${side}`, side, high, low, {
    fingers: FINGERS.gripped, bodies: ["a", "left", "right"],
    beside: () => SIDES.map((hand) => weight.dumbbell(hand, 8)),
    also: [
      ...SIDES.map((hand) => weight.inHand(hand)),
      ...setCase.TWICE.flatMap((n) => [
        legSeen.bent(side, `set/low${n}`, 0, 30),
        promised(`the free leg is level at ${n}`, here(), at(`set/low${n}`), { type: "angle", a: { type: "world" }, axisA: AXES.up, b: { type: "aimed", from: onPart("a", `${other}UpperLeg`), axis: AXES.ahead, toward: onPart("a", `${other}Foot`) }, axisB: AXES.ahead }, { least: 75, most: 105 }),
        ...SIDES.map((hand) => promised(`the ${hand} weight goes down at ${n}`, here(), at(`set/low${n}`), { type: "distance", from: held(onPart("a", `${hand}Palm`), STAGE_START), to: onPart("a", `${hand}Palm`) }, { least: limbs.arm(0.432) })),
      ]),
    ],
  });
}

/** Two repetitions over one foot that never leaves its place. The other one goes up before them and comes down after them. */
function standing(
  name: string, side: AutoMovieBodySide, high: setCase.IPose, low: setCase.IPose,
  { bodies = ["a"], ...more }: { readonly bodies?: readonly [string, ...string[]] } & Pick<setCase.ISet, "fingers" | "beside" | "also">,
): IStagedCase {
  const over = { hips: limbs.legs({ x: 0.086 * outOf(side) }), arms: HANGING } as const;
  return setCase(name, {
    ...more,
    positions: [
      { ...over, name: "load", arrives: 0.4 }, { ...high, name: "ready", arrives: 0.5 },
      ...setCase.TWICE.flatMap((n): readonly setCase.IPosition[] => [
        { ...low, name: `low${n}`, arrives: DOWN }, { ...low, name: `held${n}`, arrives: PAUSE }, { ...high, name: `high${n}`, arrives: UP }, { ...high, name: `rest${n}`, arrives: REST },
      ]),
      { ...over, name: "home", arrives: 0.6 }, RESTS,
    ],
    contacts: [...stood(side, {}, { from: "begin", to: null, sets: null }), ...stepping(otherOf(side), [{ leaves: "load", comes: "home", between: [] }])],
    balanced: [{ bodies, from: "begin", to: null }],
  });
}

/** Both ends of one foot at a place. */
function stood(side: AutoMovieBodySide, place: footing.IShift, span: Pick<IContact, "from" | "to" | "sets">): readonly IContact[] {
  return FOOT_PARTS.map((part) => footing(`${side}${part}`, place, span));
}

/** One foot where it stood at the begin, whose heel and toes come and go at moments of their own. */
function stoodSince(side: AutoMovieBodySide, heel: string, toes: string, [heelTo, toesTo]: readonly [string | null, string | null]): readonly IContact[] {
  return [
    // A heel that comes later than its toes goes down over them.
    footing(`${side}Heel`, {}, { from: heel, to: heelTo, sets: heel === toes ? null : toes }), footing(`${side}ToePads`, {}, { from: toes, to: toesTo, sets: null }),
  ];
}

/** One foot that stands where it stood at the begin, except on some ways. */
function stepping(side: AutoMovieBodySide, ways: readonly IWay[]): readonly IContact[] {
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
function onBox(side: AutoMovieBodySide, span: Pick<IContact, "from" | "to" | "sets">): IContact {
  const a: IAutoMovieFrameOffset = shifted(onPart("box", "top"), { x: 0.09 * outOf(side) });
  return { a, b: onPart("a", `${side}Sole`), ...span };
}

/** Both feet bear from the step to the way back. */
function apartSpan(n: number): IBalance {
  return { bodies: ["a"], from: `low${n}`, to: `held${n}` };
}

/** The front thigh is level, and the rear knee is close to the ground without touching it. */
function lunged(front: AutoMovieBodySide, moment: string): readonly IAutoMovieStagingStatement[] {
  const rear: AutoMovieBodySide = otherOf(front);
  return [
    legSeen.levelThigh(front, moment, 20),
    promised(`the ${rear} knee is low at ${moment.split("/").at(-1)}`, here(), at(moment), { type: "distance", from: onPart("ground", "top"), to: onPart("a", `${rear}LowerLeg`), along: AXES.up }, { least: limbs.leg(0.054), most: limbs.leg(0.268) }),
  ];
}

/** Seconds of the first shift of the weight, of a step, of the way down, at the bottom, of the way up and at the top. */
const LOAD: number = 0.35;
const STEP: number = 0.6;
const DOWN: number = 1.4;
const PAUSE: number = 0.3;
const UP: number = 1;
const REST: number = 0.4;
const RESTS: setCase.IPosition = { name: "rest", arrives: 0.4, hips: {}, arms: HANGING };

/** Legs of a step on which both knees of a lunge bend square. */
const STRIDE: number = 0.925;

/** Metres from the ground to the top of the bench and of the box, and ahead to the middle of the box. */
const BENCH: number = 0.43;
const BOX: number = 0.35;
const ON: number = 0.43;

/** The ball stays, and the foot rolls onto its edge. */
const EDGE: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(10), turnY: bounded(15), turnZ: bounded(25) };

/** The ball is on the middle line of the bench, wherever along it, and the foot stands on its toes. */
const ON_BENCH: IAutoMovieDirections = { x: ZERO, y: ZERO, z: bounded(0.3), ...OPEN_TURNS };
