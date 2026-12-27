import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieNumberSum,
  IAutoMovieStagingCoursePoints,
} from "@automovie/interface";

import type { IAutoMovieMotionBend } from "../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionWalk } from "../../templates/locomotion/walking/AutoMovieMotionWalk";
import { LEVEL } from "../statement/LEVEL";
import { ORIGIN } from "../statement/ORIGIN";
import { at } from "../statement/at";
import { bodyOf } from "../statement/bodyOf";
import { facing } from "../statement/facing";
import { gone } from "../statement/gone";
import { held } from "../statement/held";
import { leaning } from "../statement/leaning";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { sum } from "../statement/sum";
import { HANGING } from "../whole-body/HANGING";
import { SIDES } from "../whole-body/SIDES";
import { armBends } from "../whole-body/armBends";
import { beat } from "../whole-body/beat";
import { foothold as treads } from "../whole-body/foothold";
import { limbsOf } from "../whole-body/limbsOf";
import { otherOf } from "../whole-body/otherOf";
import { outOf } from "../whole-body/outOf";
import type { sized } from "../whole-body/sized";
import { spreadsOf } from "../whole-body/spreadsOf";
import { standsOn } from "../whole-body/standsOn";

type IBeat = AutoMovieMotionPassage.ICourse.IBeat;
type IContact = AutoMovieMotionPassage.ICourse.IContact;

/** Internal builders for {@link AutoMovieMotionWalk}. */
export namespace walkHelpers {
  /** What a course takes of a walk. */
  export interface IParts {
    /** The last one is the last landing, or `settled` where the walk states seconds for it. */
    readonly beats: readonly IBeat[];

    /** All feet, the last ones until a beat or to the end, each foot alike or by its side. */
    readonly contacts: (
      to: string | null | Readonly<Record<AutoMovieBodySide, string | null>>,
    ) => readonly IContact[];

    /** Where the hips are over the last footfalls, so many legs up. */
    readonly hips: (y: number) => IAutoMovieMotionPlacing;
    readonly balanced: AutoMovieMotionPassage.ICourse["balanced"];
  }

  export const LOAD: number = 0.35;
  export const SHARED: number = 0.22;

  /** The beats and the contacts of a walk. */
  export function parts(
    { body: person, stood: stoodAt, steps, by, seconds, still = 0.3, settles, on, hold: holds, toes = 0, lifts, passes = 0, loads, shared, lowers, bobs = 0.02, sinks = 0, leans = 0, arms, trunk = null, carries = [] }: AutoMovieMotionWalk.IWalk & AutoMovieMotionWalk.IStood,
  ): IParts {
    const limbs = limbsOf(person);
    const spreads = spreadsOf(person);
    const { massOver } = standsOn({ body: person, stood: stoodAt });
    const leg = limbs.leg;
    const stancePivot: IAutoMovieFrameReference = {
      type: "aligned",
      place: {
        type: "between",
        members: [
          { frame: held(onPart(person, "leftSole"), stoodAt), weight: 1 },
          { frame: held(onPart(person, "rightSole"), stoodAt), weight: 1 },
        ],
      },
      attitude: held(onPart(person), stoodAt),
    };
    const anyChest: boolean = (trunk?.chest ??
      0) !== 0 ||
      steps.some((step) => (step.trunk?.chest ?? 0) !== 0);
    const treadsOf = (
      value: AutoMovieMotionWalk.IWalk["on"] | undefined,
    ): readonly AutoMovieMotionWalk.ITread[] | undefined => (typeof value === "string"
      ? [{ part: value }]
      : value);
    const stated: readonly AutoMovieMotionWalk.ITread[] = treadsOf(on)!;
    /** What of a foot is led through the air: the one part that bears, or the whole sole. */
    const led: AutoMovieMotionWalk.ISolePart = stated?.length === 1
      ? stated[0]!.part
      : "Sole";
    /** The moments at which the first step begins and the person stands again. */
    const [begun, landed] = [
      still === 0 ? "begin" : "still",
      `land${steps.length}`,
    ];
    const over: string = settles === undefined ? landed : "settled";
    /** A place of the way from where a frame was at the begin. */
    const wayFrom = (
      frame: IAutoMovieFrameReference,
      { x, y, z }: Omit<ISpot, "turn">,
    ): IAutoMovieFrameReference => shifted(
      frame,
      limbs.ways(by, { x: total(x), y: total(y), z: total(z) }),
    );
    // Index the landings once. A run of steps on one side must leave the other
    // foot where it stood, however often beats and contacts ask for it.
    const landings = (side: AutoMovieBodySide) => {
      const previous = new Int32Array(steps.length + 1);
      const next = new Int32Array(steps.length + 1);
      for (let i = 0; i < steps.length; ++i) {
        const last: number = previous[i]!;
        if (steps[i]!.side === side) {
          previous[i + 1] = i + 1;
          next[last] = i + 1;
        } else previous[i + 1] = last;
      }
      return { previous, next };
    };
    const feet = { left: landings("left"), right: landings("right") };
    /** Where a foot stands after so many steps, or its original place. */
    const stood = (
      side: AutoMovieBodySide,
      after: number,
    ): Required<AutoMovieMotionWalk.IPlace> => {
      const index: number = feet[side].previous[after]!;
      const { x = 0, y = 0, z = 0, turn = 0 } = steps[index - 1] ?? {};
      return { x, y, z, turn };
    };
    /** The parts of a sole that bear after so many steps. Before the first one both feet stand as it asks for. */
    const treadsOn = (after: number): readonly AutoMovieMotionWalk.ITread[] => {
      const step: AutoMovieMotionWalk.IStep | undefined = steps[after === 0
        ? 0
        : after - 1];
      return treadsOf(step?.on) ?? stated;
    };
    /** A place of the way that looks where the way goes there. */
    const turnedTo = (
      frame: IAutoMovieFrameReference,
      place: ISpot,
    ): IAutoMovieFrameReference =>
      (place.turn.length === 0
        ? wayFrom(frame, place)
        : shifted(
            wayFrom(frame, place),
            undefined,
            leaning({ yaw: total(place.turn) }),
          ));
    /** Where the hips stood, over a place of the way and with a share of what they sink. */
    const under = (place: ISpot, sunk: number): IAutoMovieFrameReference =>
      turnedTo(
        held(onPart(person), stoodAt),
        sinks === 0 || sunk === 0
          ? place
          : { ...place, y: [...place.y, { value: sinks, factor: [sunk, -1] }] },
      );
    /** The hips over a place, with a share of what they sink and turned to the left. Without a height the feet decide it. */
    const root = (
      place: ISpot,
      lower: sized.IShare | undefined,
      sunk: number,
      left: sized.IShare = 0,
    ): IAutoMovieMotionPlacing => ({
      frame: onPart(person),
      in: under(place, sunk),
      place: { x: 0, ...(lower === undefined ? {} : { y: leg(lower) }), z: 0 },
      facing: left,
      spread: spreads.hips,
    });
    /** Hips facing the way, with only an optional chosen height so the bearing sole decides where they sit. */
    const facingAt = (
      place: ISpot,
      lower: sized.IShare | undefined,
      sunk: number,
    ): IAutoMovieMotionPlacing => ({
      frame: onPart(person),
      in: under(place, sunk),
      ...(lower === undefined ? {} : { place: { y: leg(lower) } }),
      facing: 0,
      spread: spreads.hips,
    });
    /** The chest, whose place only a lean states and whose turn only one against the legs. */
    const chest = (
      place: ISpot,
      left: sized.IShare = 0,
      turns: boolean = anyChest,
    ): readonly IAutoMovieMotionPlacing[] => (leans === 0 && !turns
      ? []
      : [
          {
            frame: onPart(person, "chest"),
            in: turnedTo(held(onPart(person, "chest"), stoodAt), place),
            ...(leans === 0 ? {} : { place: limbs.legs({ x: 0, z: leans }) }),
            ...(!turns ? {} : { facing: left }),
            spread: spreads.chest,
          },
        ]);
    /** Where the person stands the chest is over the hips again, if it has turned. */
    const straight = (place: ISpot): readonly IAutoMovieMotionPlacing[] => (!anyChest
      ? []
      : chest(place, 0, true));
    /** Half way between both feet. */
    const middle = (after: number): ISpot => halfway(
      spotOf(stood("left", after)),
      spotOf(stood("right", after)),
    );
    const hanging: readonly IAutoMovieMotionBend[] = arms === null
      ? []
      : SIDES.flatMap((side) => armBends({ body: person, side }, HANGING));
    const hands = (
      landed: AutoMovieBodySide,
      last: boolean,
    ): readonly IAutoMovieMotionPlacing[] => (arms === null || last ? [] : SIDES.map((
      side,
    ) => {
      const { swings, out } = arms;
      const z: IAutoMovieNumberSum = sum(0.07, { value: swings, factor: side === landed ? -0.8 : 1 });
      // The arm hangs as low as it likes.
      return { frame: onPart(person, `${side}Palm`), in: onPart(person), place: limbs.arms({ x: sum({ value: out, factor: outOf(side) }), z }), spread: spreads.hand };
    }));
    const raised = (
      side: AutoMovieBodySide,
      leaves: Required<AutoMovieMotionWalk.IPlace>,
      to: Required<AutoMovieMotionWalk.IPlace>,
      up: number,
    ): IAutoMovieMotionPlacing => {
      const [sole, half] = [
        onPart(person, `${side}${led}`),
        halfway(spotOf(leaves), spotOf(to)),
      ];
      // A foot passes over the higher one of both places.
      const over: readonly ITerm[] = leaves.y === 0 && to.y === 0
        ? []
        : [
            {
              value: {
                type: "greatest",
                terms: [{ value: leaves.y }, { value: to.y }],
              },
            },
          ];
      const targetPivot: IAutoMovieFrameReference = shifted(
        wayFrom(stancePivot, { ...half, y: over }),
        undefined,
        half.turn.length === 0 ? undefined : leaning({ yaw: total(half.turn) }),
      );
      const carried: IAutoMovieFrameReference = {
        type: "carried",
        frame: facing(held(sole, stoodAt)),
        from: stancePivot,
        to: targetPivot,
      };
      return {
        frame: sole,
        in: { type: "aligned", place: carried, attitude: targetPivot },
        place: {
          x: passes === 0 ? 0 : leg(sum({ value: passes, factor: outOf(side) })),
          y: leg(up),
          z: 0,
        },
        spread: spreads.sole,
      };
    };
    const beats = steps.flatMap((
      { side, seconds: own = seconds, waits = 0, lifts: up = lifts, trunk: ownTrunk },
      before,
    ): readonly IBeat[] => {
      const [index, last] = [before + 1, before + 1 === steps.length];
      const [leaves, to] = [stood(side, before), stood(side, index)];
      const [left, comes] = [middle(before), middle(index)];
      const passing: ISpot = halfway(left, comes);
      const swings: IAutoMovieNumberSum = { ...sum(1, { value: shared, factor: -1 }), factor: [own, 0.5] };
      const [half, higher] = lowers === undefined ? [undefined, undefined] : [sum({ value: lowers, factor: 0.5 }), sum(lowers, bobs)];
      const staysOver = massOver({ [`${otherOf(side)}Sole`]: 1 }, carries);
      const stepTrunk: AutoMovieMotionWalk.ITrunk | null = ownTrunk !== undefined ? ownTrunk : trunk;
      const { pelvis, chest: shoulders } = (last && settles === undefined) || stepTrunk === null ? { pelvis: 0, chest: 0 } : stepTrunk;
      const sign: number = outOf(side);
      const endArms: readonly IAutoMovieMotionBend[] = last ? hanging : [];
      return [
        // From standing the weight goes over the foot that stays before the other one leaves.
        beat(`off${index}`, sum(index === 1 ? loads : { value: own, factor: shared }, waits), index === 1 ? { root: facingAt(left, half, 0.5), named: [staysOver], sets: begun } : waits > 0 ? { root: facingAt(left, lowers, 1), named: [staysOver, ...straight(left)], ...(hanging.length === 0 ? {} : { bends: hanging }) } : {}),
        beat(`mid${index}`, swings, { root: root(passing, higher, 1), named: [raised(side, leaves, to, up), ...chest(passing)] }),
        beat(`land${index}`, swings, { root: last && settles === undefined && led !== "ToePads" ? root(comes, 0, 0) : root(comes, lowers, 1, pelvis === 0 ? 0 : sum({ value: pelvis, factor: [sign, -1] })), named: [...chest(comes, shoulders === 0 ? 0 : sum({ value: shoulders, factor: sign }), anyChest), ...hands(side, last)], ...(endArms.length === 0 ? {} : { bends: endArms }) }),
      ];
    });
    /** The step with which a foot leaves again, 0 where it stays. */
    const next = (side: AutoMovieBodySide, after: number): number => feet[side].next[after]!;
    /** What bears of a foot between a step that brought it there, 0 for the begin, and its leaving. */
    const stands = (
      side: AutoMovieBodySide,
      after: number,
      leaves: string | null,
    ): readonly IContact[] => {
      const [{ turn, ...place }, step] = [stood(side, after), steps[after - 1]];
      const goes = {
        ...limbs.ways(by, place),
        turn,
        ...(step === undefined ? {} : { toes: toes === 0 ? 0 : sum({ value: toes, factor: outOf(side) }), slope: step.slope ?? 0 }),
      };
      const lands: string = after === 0 ? "begin" : `land${after}`;
      const follows: AutoMovieBodySide | undefined = steps[after]?.side;
      const bearing = (
        { part, bears, hold = holds ??
        (part === "Sole" ? treads.WALKED : undefined) }: AutoMovieMotionWalk.ITread,
      ): readonly IContact[] => {
        const down = (
          from: string,
          to: string | null,
          sets: string | null = null,
        ): IContact =>
          treads({
            body: person,
            stood: stoodAt,
            part: `${side}${part}`,
            goes,
            about: "body",
            ...(hold === undefined ? {} : { hold }),
            span: { from, to, sets },
          });
        /** Once the person stands again. */
        const rests = (): IContact => down(
          over,
          leaves,
          over === landed ? null : landed,
        );
        switch (bears) {
          case undefined:
            return [down(lands, leaves)];
          case "first":
            return [
              down(
                lands,
                next(side, after) === 0 || follows === side
                  ? leaves
                  : `land${after + 1}`,
              ),
            ];
          case "last":
            return [
              after === 0 || follows === side
                ? down(lands, leaves)
                : follows === undefined
                  ? rests()
                  : down(`off${after + 1}`, leaves, lands),
            ];
          case "still":
            return [
              ...(after === 0 ? [down(lands, "off1")] : []),
              ...(next(side, after) > 0 ? [] : [rests()]),
            ];
        }
      };
      return treadsOn(after).flatMap(bearing);
    };
    return {
      beats: [
        ...(still === 0 ? [] : [beat("still", still)]),
        ...beats,
        ...(settles === undefined ? [] : [beat("settled", settles, { root: root(middle(steps.length), 0, 0), named: straight(middle(steps.length)) })]),
      ],
      contacts: (to) => {
        const until = (side: AutoMovieBodySide, after: number): string | null => (next(side, after) > 0
          ? `off${next(side, after)}`
          : to === null || typeof to === "string"
            ? to
            : to[side]);
        return [
          ...SIDES.flatMap((side) => stands(side, 0, until(side, 0))),
          ...steps.flatMap(({ side }, before) => stands(side, before + 1, until(side, before + 1))),
        ];
      },
      hips: (y) => root(middle(steps.length), y, 0),
      balanced: [
        {
          bodies: [bodyOf.id(person), ...carries],
          from: "begin",
          to: still === 0 ? "off1" : "still",
        },
        { bodies: [bodyOf.id(person), ...carries], from: over, to: null },
      ],
    };
  }

  /** A whole foot where somebody stands who has gone to a place and turned there. */
  export function foothold(
    side: AutoMovieBodySide, { turn, ...place }: AutoMovieMotionWalk.IPlace, span: Pick<IContact, "from" | "to" | "sets">,
    { by, body, stood }: Pick<AutoMovieMotionWalk.IWalk, "by" | "body"> & AutoMovieMotionWalk.IStood,
  ): IContact {
    return treads({
      body,
      stood,
      part: `${side}Sole`,
      goes: { ...limbsOf(body).ways(by, place), turn },
      about: "body",
      hold: treads.WALKED,
      span,
    });
  }

  /**
   * The same step again and again, by a person who has stood until then. Foot number `n`, counted
   * from 1, lands `n` steps ahead, and both feet stay where they came to until the staging ends,
   * one step apart. Behind the time in which the weight goes over the foot that stays, it lasts one
   * step longer than their number. Nothing turns the trunk, since the hands of such an act are on
   * what it moves.
   */
  export function cycle(
    { body, stood, by, step, passes, seconds, begins, stops, first = "right", shared = SHARED, loads = LOAD, on = ROLLS, hold: holds, lowers = -0.035, lifts, limb }: AutoMovieMotionWalk.IEvenSteps,
  ): Omit<AutoMovieMotionPassage.ISteps, keyof IAutoMovieMotionStart> {
    const limbs = limbsOf(body);
    const spreads = spreadsOf(body);
    const root: IAutoMovieFrameReference = held(onPart(body), stood);
    const treaded: readonly AutoMovieMotionWalk.ITread[] = typeof on === "string"
      ? [{ part: on }]
      : on;
    /** The way of both steps of a pass, and that of all passes. */
    const [stride, way]: readonly [ITerm, ITerm] = [
      { value: step, factor: 2 },
      { value: step, factor: [2, passes] },
    ];
    /** A part of a sole on the ground, so far ahead of where it stood. */
    const down = (
      side: AutoMovieBodySide,
      { part, hold = holds ??
      (part === "Sole" ? treads.WALKED : undefined) }: AutoMovieMotionWalk.ITread,
      ahead: sized.IShare,
    ): Pick<IContact, "a" | "b" | "hold"> => {
      const { a, b, hold: kept } = treads({
        body,
        stood,
        part: `${side}${part}`,
        goes: limbs.ways(by, { z: ahead }),
        ...(hold === undefined ? {} : { hold }),
        span: { from: "begin", to: null, sets: null },
      });
      return { a, b, hold: kept };
    };
    /** The share of a pass at which a foot lands. It leaves at the end of the pass, and the other one is half a pass later. */
    const lands: IAutoMovieNumberSum = sum(0.5, {
      value: shared,
      factor: -0.5,
    });
    /** Half way through its swing. */
    const passing: IAutoMovieNumberSum = { ...lands, factor: 0.5 };
    const kneeBase = (
      side: AutoMovieBodySide,
    ): AutoMovieMotionPassage.ISteps.ILimb | null => {
      if (limb === null || limb === undefined) return null;
      const knee: string = bodyOf.part(body, `${side}LowerLeg`);
      const atKnee = (
        share: sized.IShare,
        value: number,
      ): AutoMovieMotionPassage.ISteps.ILimb.IKey =>
        ({ share, values: [{ of: knee, axis: "flexion", value }] });
      return {
        body: bodyOf.id(body),
        pace: { type: "eased" },
        ramp: limb.ramp ?? sum({ value: seconds, factor: 0.5 }),
        keys: [
          atKnee(0, limb.stance),
          atKnee(passing, limb.swing),
          atKnee(lands, limb.stance),
          atKnee(1, limb.stance),
        ],
      };
    };
    const foot = (
      side: AutoMovieBodySide,
      phase: number,
      ahead: IAutoMovieNumberSum,
    ): AutoMovieMotionPassage.ISteps.IEnd => {
      const [heel, ...others] = treaded.filter(({ bears }) => bears !== "still").map((
        tread,
      ): AutoMovieMotionPassage.ISteps.IStand => {
        const [late, early] = [tread.bears === "last", tread.bears === "first"];
        // Only what lands first comes from above, and only what leaves last goes up.
        return { ...down(side, tread, ahead), from: late ? 0.5 : lands, to: early ? sum(1, { value: shared, factor: -0.5 }) : 1, begin: { over: 0, ...(late ? {} : { clear: lifts }) }, end: { over: 0, ...(early ? {} : { clear: lifts }) } };
      });
      return {
        id: side,
        phase,
        contacts: [heel!, ...others],
        hangs: false,
        limb: kneeBase(side),
      };
    };
    /**
     * The hips so far ahead, upright. Their place to the side is open, because the weight goes from
     * foot to foot.
     */
    const carried = (ahead: IAutoMovieNumberSum): IAutoMovieMotionPlacing => ({
      frame: onPart(body),
      in: gone(root, limbs.ways(by, { z: ahead }), onPart(body), stood),
      place: { y: limbs.leg(lowers), z: 0 },
      facing: 0,
      leans: 0,
      tips: 0,
      spread: { distance: spreads.sole.distance, angle: 5 },
    });
    const other: AutoMovieBodySide = otherOf(first);
    return {
      // The first swing of each foot sets out from its stand beside the passes. The hips go over a
      // foot that stands once in a pass, and first over one that has landed: a body that sets out from
      // both feet is ahead of the one that stays before the other one is half way.
      ends: [foot(first, 0, sum(step)), { ...foot(other, 0.5, sum(stride)), over: { ...carried(sum(step)), share: passing } }],
      period: { least: sum({ value: seconds, factor: 2 }), most: sum({ value: seconds, factor: 2 }) }, count: passes,
      shift: { in: gone.axes(onPart(body)), by: { position: ORIGIN, rotation: LEVEL }, shift: limbs.ways(by, { z: sum(stride) }) },
      beside: treaded.flatMap((
        tread,
      ): readonly AutoMovieMotionPassage.IContact[] => {
        const early: boolean = tread.bears === "first";
        /** The time in which both feet bear, where the part is down before the foot rolls over it. */
        const rests: readonly ITerm[] = early ? [{ value: seconds, factor: [shared, -1] }] : [];
        // What leaves first leaves the foot that stays as the other one lands, and stays down after the last landing.
        const leaves: sized.IShare = tread.bears === "still" ? loads : sum(loads, seconds, ...rests);
        return [
          { ...down(first, tread, 0), from: at(begins), to: at(begins, loads) }, { ...down(other, tread, 0), from: at(begins), to: at(begins, leaves) },
          { ...down(first, tread, sum(way, { value: step, factor: -1 })), from: at(stops, sum({ value: seconds, factor: -1 }, ...rests)), to: null },
          { ...down(other, tread, sum(way)), from: rests.length === 0 ? at(stops) : at(stops, sum(...rests)), to: null },
        ];
      }),
      loads,
      // From the last foot that they pass they slow down evenly over half a step, which takes about
      // the time of a whole one, and rest half way between both feet.
      carrier: null, rests: carried(sum(way, { value: step, factor: -0.5 })), arrives: at(stops, sum({ value: seconds, factor: -0.5 })),
      balanced: [],
    };
  }

  /**
   * The way of a load that goes with even steps, by the clock of the feet. Half way through each
   * time in which both feet bear it has gone as far as the middle between them, and behind the last
   * landing it comes to rest there.
   */
  export function goes(
    { body, by, step, passes, begins, stops, shared = SHARED, loads = LOAD }: Pick<AutoMovieMotionWalk.IEvenSteps, "body" | "by" | "step" | "passes" | "begins" | "stops" | "shared" | "loads">,
  ): readonly IAutoMovieStagingCoursePoints.IPoint[] {
    const limbs = limbsOf(body);
    return [
      { place: ORIGIN, at: at(begins) },
      ...Array.from({ length: passes }, (_, pass) => [1, 2].map((
        foot,
      ): IAutoMovieStagingCoursePoints.IPoint => ({
        place: ORIGIN, shift: limbs.ways(by, { z: sum({ value: step, factor: [2, pass] }, { value: step, factor: foot }, { value: step, factor: -0.5 }) }),
        // Foot `n` leaves `n` steps after the first pass begins, and the one before it lands by the shared time earlier.
        at: pass === passes - 1 && foot === 2 ? at(stops) : {
          type: "between", from: at(begins, loads), to: at(stops), share: sum({ value: pass, factor: 2 }, foot, { value: shared, factor: -0.5 }), of: sum({ value: passes, factor: 2 }, 1),
        },
      }))).flat(),
    ];
  }
}

type ITerm = IAutoMovieNumberSum.ITerm;

/** A place of the way and degrees to the left, each by its parts. Without a part it is where it was. */
type ISpot = Readonly<Record<"x" | "y" | "z" | "turn", readonly ITerm[]>>;

function spotOf(
  { x, y, z, turn }: Required<AutoMovieMotionWalk.IPlace>,
): ISpot {
  const part = (value: number): readonly ITerm[] => (value === 0
    ? []
    : [{ value }]);
  return { x: part(x), y: part(y), z: part(z), turn: part(turn) };
}

/** Half way between two places. */
function halfway(a: ISpot, b: ISpot): ISpot {
  const halved = (parts: readonly ITerm[]): readonly ITerm[] => parts.map(
    ({ value, factor = [] }) => ({ value, factor: [factor, 0.5].flat() }),
  );
  const along = (axis: keyof ISpot): readonly ITerm[] => halved([
    ...a[axis],
    ...b[axis],
  ]);
  return { x: along("x"), y: along("y"), z: along("z"), turn: along("turn") };
}

/** What the parts come to. */
function total(parts: readonly ITerm[]): sized.IShare {
  return parts.length === 0 ? 0 : sum(...parts);
}

const ROLLS: readonly [AutoMovieMotionWalk.ITread, ...AutoMovieMotionWalk.ITread[]] = [
  { part: "Heel", bears: "first" },
  { part: "ToePads", bears: "last" },
];
