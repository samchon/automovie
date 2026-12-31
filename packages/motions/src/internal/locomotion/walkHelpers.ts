import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieNumberSum,
  IAutoMovieStagingCoursePoints,
  IAutoMovieStagingNumber,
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
import { sharedDirections } from "../statement/sharedDirections";
import { sharedMoment } from "../statement/sharedMoment";
import { sharedNumber } from "../statement/sharedNumber";
import { shifted } from "../statement/shifted";
import { sum } from "../statement/sum";
import { HANGING } from "../whole-body/HANGING";
import { SIDES } from "../whole-body/SIDES";
import { armBends } from "../whole-body/armBends";
import { beat } from "../whole-body/beat";
import * as footholdModule from "../whole-body/foothold";
import { limbsOf } from "../whole-body/limbsOf";
import { otherOf } from "../whole-body/otherOf";
import { outOf } from "../whole-body/outOf";
import { sized } from "../whole-body/sized";
import { spreadsOf } from "../whole-body/spreadsOf";
import { standsOn } from "../whole-body/standsOn";
import { footfallsOf } from "./footfallsOf";

type IBeat = AutoMovieMotionPassage.ICourse.IBeat;
type IContact = AutoMovieMotionPassage.ICourse.IContact;

/** Internal builders for {@link AutoMovieMotionWalk}. */
export namespace walkHelpers {
  /** A step, the names of its two boundaries and its authored release, shared by distances and marks. */
  export function stride<Step extends { readonly side: AutoMovieBodySide; readonly until: string | null }>(
    step: Step,
    index: number,
  ): footfallsOf.IStep<Step> {
    return { side: step.side, step, departure: `off${index + 1}`, landing: `land${index + 1}`, until: step.until };
  }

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

  /** The beats and the contacts of a walk. */
  export function parts(
    { body: person, stood: stoodAt, steps, opening, by, seconds, still = 0, settles, on, hold: holds, loads, shared: overlap, carries = [], ...shape }: AutoMovieMotionWalk.IWalk & AutoMovieMotionWalk.IStood,
  ): IParts {
    // Both halves of a swing and the time on both feet divide one step.
    const shared = sharedNumber("@Passage/doubleSupport", overlap);
    // What is said of the whole walk has one value at all of its steps.
    const { toes, lifts, passes, lowers, bobs, sinks, leans, arms, trunk } = shaped(shape);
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
    const common = holds === undefined ? undefined : sharedDirections("@Passage/walkHold", holds);
    const stated = treadsOf(on, "tread");
    const strides = steps.map((given, index) => {
      // The swing, support and hip goals refer to one authored footfall.
      const step: IStep = footfall(`@Passage/step${index}`, given);
      const { on: tread, trunk: turn = trunk } = step;
      return { ...stride(step, index), bearing: tread === undefined ? stated : treadsOf(tread, `step${index}.tread`), turn };
    });
    /** What of a foot is led through the air: the one part that bears, or the whole sole. */
    const ledBy = (bearing: ReturnType<typeof treadsOf>): AutoMovieMotionWalk.ISolePart =>
      bearing.length === 1 ? bearing[0].part : "Sole";
    /** The moments at which the first step begins and the person stands again. */
    const begun = still === 0 ? "begin" : "still";
    const first = strides[0]?.departure ?? begun;
    const landed = strides.at(-1)?.landing ?? begun;
    const over: string = settles === undefined ? landed : "settled";
    /** A place of the way from where a frame was at the begin. */
    const wayFrom = (
      frame: IAutoMovieFrameReference,
      { x, y, z }: Omit<ISpot, "turn">,
    ): IAutoMovieFrameReference => shifted(
      frame,
      limbs.ways(by, { x: total(x), y: total(y), z: total(z) }),
    );
    const feet = footfallsOf(strides, opening);
    /** The place of a foot, or its original one. */
    const placeOf = ({ step }: IFootfall): Required<IPlace> => {
      const { x = 0, y = 0, z = 0, turn = 0 } = step ?? {};
      return { x, y, z, turn };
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
      lower: IAutoMovieStagingNumber | undefined,
      sunk: number,
      left: IAutoMovieStagingNumber = 0,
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
      lower: IAutoMovieStagingNumber | undefined,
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
      left: IAutoMovieStagingNumber,
      turns: boolean,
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
    const straight = (place: ISpot, turn: ITrunk | null): readonly IAutoMovieMotionPlacing[] => ((turn?.chest ?? 0) === 0
      ? []
      : chest(place, 0, true));
    /** Half way between both feet. */
    const middle = (after: number): ISpot => halfway(
      spotOf(placeOf(feet.after[after]!.left)),
      spotOf(placeOf(feet.after[after]!.right)),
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
      const { swings, out, ahead = 0, back = 1 } = arms;
      const z: IAutoMovieNumberSum<IAutoMovieStagingNumber> = sum(ahead, { value: swings, factor: side === landed ? [back, -1] : 1 });
      // The arm hangs as low as it likes.
      return { frame: onPart(person, `${side}Palm`), in: onPart(person), place: limbs.arms({ x: sum({ value: out, factor: outOf(side) }), z }), spread: spreads.hand };
    }));
    const raised = (
      side: AutoMovieBodySide,
      led: AutoMovieMotionWalk.ISolePart,
      leaves: Required<IPlace>,
      to: Required<IPlace>,
      up: IAutoMovieStagingNumber,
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
    const beats = strides.flatMap((
      { side, departure, landing, bearing, turn: stepTrunk, step: { seconds: own = seconds, waits = 0, lifts: up = lifts } },
      before,
    ): readonly IBeat[] => {
      const index = before + 1;
      const last = index === steps.length;
      const [leaves, to] = [placeOf(feet.after[before]![side]), placeOf(feet.after[index]![side])];
      const [left, comes] = [middle(before), middle(index)];
      const passing: ISpot = halfway(left, comes);
      const swings: IAutoMovieNumberSum<IAutoMovieStagingNumber> = { ...sum(1, { value: shared, factor: -1 }), factor: [own, 0.5] };
      const [half, higher] = lowers === undefined ? [undefined, undefined] : [sum({ value: lowers, factor: 0.5 }), sum(lowers, bobs)];
      const staysOver = massOver({ [`${otherOf(side)}Sole`]: 1 }, carries);
      const led = ledBy(bearing);
      const previous = strides[before - 1]?.turn ?? null;
      // A turn needs its own approach and a return on the following step.
      const turns = (stepTrunk?.chest ?? 0) !== 0 || (previous?.chest ?? 0) !== 0;
      const { pelvis, chest: shoulders } = (last && settles === undefined) || stepTrunk === null ? { pelvis: 0, chest: 0 } : stepTrunk;
      const sign: number = outOf(side);
      const endArms: readonly IAutoMovieMotionBend[] = last ? hanging : [];
      return [
        // From standing the weight goes over the foot that stays before the other one leaves.
        beat(departure, sum(index === 1 ? loads : { value: own, factor: shared }, waits), index === 1 ? { root: facingAt(left, half, 0.5), named: [staysOver], sets: begun } : waits !== 0 ? { root: facingAt(left, lowers, 1), named: [staysOver, ...straight(left, previous)], ...(hanging.length === 0 ? {} : { bends: hanging }) } : {}),
        // Across double support the hips keep travelling while the swinging foot waits for departure.
        beat(`mid${index}`, swings, { sets: departure, rootSets: index === 1 || waits !== 0 ? departure : null, root: root(passing, higher, 1), named: [raised(side, led, leaves, to, up), ...chest(passing, 0, turns)] }),
        beat(landing, swings, { root: last && settles === undefined && led !== "ToePads" ? root(comes, 0, 0) : root(comes, lowers, 1, pelvis === 0 ? 0 : sum({ value: pelvis, factor: [sign, -1] })), named: [...chest(comes, shoulders === 0 ? 0 : sum({ value: shoulders, factor: sign }), turns), ...hands(side, last)], ...(endArms.length === 0 ? {} : { bends: endArms }) }),
      ];
    });
    /** What bears of a foot between its landing and its leaving. */
    const stands = (foot: IFootfall, leaves: string | null): readonly IContact[] => {
      const { side, step, from: lands, to, after } = foot;
      const { turn, ...place } = placeOf(foot);
      const goes = {
        ...limbs.ways(by, place),
        turn,
        ...(step === null ? {} : { toes: toes === 0 ? 0 : sum({ value: toes, factor: outOf(side) }), slope: step.slope ?? 0 }),
      };
      const next = strides[after];
      const bearing = (
        { part, bears, hold = common }: AutoMovieMotionWalk.ITread,
      ): readonly IContact[] => {
        const down = (
          from: string,
          to: string | null,
          sets: string | null = null,
        ): IContact =>
          footholdModule.foothold({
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
        if (strides.length === 0) return [down(lands, leaves)];
        switch (bears) {
          case undefined:
            return [down(lands, leaves)];
          case "first":
            return [
              down(
                lands,
                to === null || next === undefined || next.side === side ? leaves : next.landing,
              ),
            ];
          case "last":
            return [
              step === null || next?.side === side
                ? down(lands, leaves)
                : next === undefined
                  ? rests()
                  : down(next.departure, leaves, lands),
            ];
          case "still":
            return [
              ...(step === null ? [down(lands, first)] : []),
              ...(to === null ? [rests()] : []),
            ];
        }
      };
      // A step can change its own landing, never the contacts that precede it.
      return (step === null ? stated : strides[after - 1]!.bearing).flatMap(bearing);
    };
    return {
      beats: [
        ...(still === 0 && (strides.length !== 0 || settles !== undefined) ? [] : [beat("still", still)]),
        ...beats,
        ...(settles === undefined ? [] : [beat("settled", settles, { root: root(middle(steps.length), 0, 0), named: straight(middle(steps.length), strides.at(-1)?.turn ?? null) })]),
      ],
      contacts: (to) => feet.stands.flatMap((foot) => stands(foot, foot.to ?? (to === null || typeof to === "string" ? to : to[foot.side]))),
      hips: (y) => root(middle(steps.length), y, 0),
      balanced: strides.length === 0
        ? [{ bodies: [bodyOf.id(person), ...carries], from: "begin", to: null }]
        : [
            {
              bodies: [bodyOf.id(person), ...carries],
              from: "begin",
              to: still === 0 ? first : "still",
            },
            { bodies: [bodyOf.id(person), ...carries], from: over, to: null },
          ],
    };
  }

  /** A whole foot where somebody stands who has gone to a place and turned there. */
  export function foothold(
    side: AutoMovieBodySide, { turn, ...place }: IPlace, span: Pick<IContact, "from" | "to" | "sets">,
    { by, body, stood }: Pick<AutoMovieMotionWalk.IWalk, "by" | "body"> & AutoMovieMotionWalk.IStood,
  ): IContact {
    return footholdModule.foothold({
      body,
      stood,
      part: `${side}Sole`,
      goes: { ...limbsOf(body).ways(by, place), turn },
      about: "body",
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
    { body, stood: origin, by, step: length, passes, seconds: duration, begins, stops, first, shared: overlap, loads: transfer, on, hold: holds, lowers: height, lifts: clearance, limb }: AutoMovieMotionWalk.IEvenSteps,
  ): Omit<AutoMovieMotionPassage.ISteps, keyof IAutoMovieMotionStart> {
    const stood = sharedMoment("@Passage/stood", origin);
    const seconds = sharedNumber("@Passage/stepSeconds", duration);
    const loads = sharedNumber("@Passage/loads", transfer);
    const step = sharedNumber("@Passage/stepLength", length);
    const shared = sharedNumber("@Passage/doubleSupport", overlap);
    const lowers = sharedNumber("@Passage/hipHeight", height);
    const lifts = sharedNumber("@Passage/clearance", clearance);
    const { legSpan } = limbsOf(body);
    const aheadBy = (z: IAutoMovieStagingNumber) =>
      sized.place(by === "leg" ? legSpan : null, { z });
    const spreads = spreadsOf(body);
    const root: IAutoMovieFrameReference = held(onPart(body), stood);
    const common = holds === undefined ? undefined : sharedDirections("@Passage/walkHold", holds);
    const treaded = treadsOf(on, "tread");
    /** The way of both steps of a pass, and that of all passes. */
    const stride = { value: step, factor: 2 };
    const way = { value: step, factor: [2, passes] };
    /** A part of a sole on the ground, so far ahead of where it stood. */
    const down = (
      side: AutoMovieBodySide,
      { part, hold = common }: AutoMovieMotionWalk.ITread,
      ahead: IAutoMovieStagingNumber,
    ): Pick<IContact, "a" | "b" | "hold"> => {
      const { a, b, hold: kept } = footholdModule.foothold({
        body,
        stood,
        part: `${side}${part}`,
        goes: aheadBy(ahead),
        ...(hold === undefined ? {} : { hold }),
        span: { from: "begin", to: null, sets: null },
      });
      return { a, b, hold: kept };
    };
    /** The share of a pass at which a foot lands. It leaves at the end of the pass, and the other one is half a pass later. */
    const lands = sum(0.5, {
      value: shared,
      factor: -0.5,
    });
    /** Half way through its swing. */
    const passing = { ...lands, factor: 0.5 };
    const kneeBase = (
      side: AutoMovieBodySide,
    ): AutoMovieMotionPassage.ISteps.ILimb | null => {
      if (limb === null || limb === undefined) return null;
      const knee: string = bodyOf.part(body, `${side}LowerLeg`);
      const atKnee = (
        share: IAutoMovieStagingNumber,
        value: IAutoMovieStagingNumber,
      ): AutoMovieMotionPassage.ISteps.ILimb.IKey =>
        ({ share, values: [{ of: knee, axis: "flexion", value }] });
      const stance = sharedNumber("@Passage/kneeStance", limb.stance);
      return {
        body: bodyOf.id(body),
        pace: { type: "eased" },
        ramp: sharedNumber("@Passage/kneeRamp", limb.ramp),
        keys: [
          atKnee(0, stance),
          atKnee(passing, sharedNumber("@Passage/kneeSwing", limb.swing)),
          atKnee(lands, stance),
          atKnee(1, stance),
        ],
      };
    };
    const travelling = treaded.filter(({ bears }) => bears !== "still");
    const foot = (
      side: AutoMovieBodySide,
      phase: number,
      ahead: IAutoMovieStagingNumber,
    ): AutoMovieMotionPassage.ISteps.IEnd => {
      const contacts = travelling.map((
        tread,
      ): AutoMovieMotionPassage.ISteps.IStand => {
        const [late, early] = [tread.bears === "last", tread.bears === "first"];
        // Only what lands first comes from above, and only what leaves last goes up.
        return { ...down(side, tread, ahead), from: late ? 0.5 : lands, to: early ? sum(1, { value: shared, factor: -0.5 }) : 1, begin: { over: 0, ...(late ? {} : { clear: lifts }) }, end: { over: 0, ...(early ? {} : { clear: lifts }) } };
      });
      return {
        id: side,
        phase,
        contacts,
        hangs: false,
        limb: kneeBase(side),
      };
    };
    /**
     * The hips so far ahead, upright. Their place to the side is open, because the weight goes from
     * foot to foot.
     */
    const carried = (ahead: IAutoMovieStagingNumber): IAutoMovieMotionPlacing => ({
      frame: onPart(body),
      in: gone(root, aheadBy(ahead), onPart(body), stood),
      place: { y: sized.of(legSpan, lowers), z: 0 },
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
      shift: { in: gone.axes(onPart(body)), by: { position: ORIGIN, rotation: LEVEL }, shift: aheadBy(sum(stride)) },
      beside: treaded.flatMap((
        tread,
      ): readonly AutoMovieMotionPassage.IContact[] => {
        const early: boolean = tread.bears === "first";
        /** The time in which both feet bear, where the part is down before the foot rolls over it. */
        const rests = early ? [{ value: seconds, factor: [shared, -1] }] as const : [];
        // What leaves first leaves the foot that stays as the other one lands, and stays down after the last landing.
        const leaves = tread.bears === "still" ? loads : sum(loads, seconds, ...rests);
        return [
          { ...down(first, tread, 0), from: at(begins), to: at(begins, loads) }, { ...down(other, tread, 0), from: at(begins), to: at(begins, leaves) },
          { ...down(first, tread, sum(way, { value: step, factor: -1 })), from: at(stops, sum({ value: seconds, factor: -1 }, ...rests)), to: null },
          { ...down(other, tread, sum(way)), from: early ? at(stops, sum(...rests)) : at(stops), to: null },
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
   *
   * The load and the feet belong to different acts, so the caller names a drawn step, share or
   * loading time once in the group that holds both.
   */
  export function goes(
    { body, by, step, passes, begins, stops, shared, loads }: Pick<AutoMovieMotionWalk.IEvenSteps, "body" | "by" | "step" | "passes" | "begins" | "stops" | "shared" | "loads">,
  ): readonly IAutoMovieStagingCoursePoints.IPoint[] {
    const span = by === "leg" ? limbsOf(body).legSpan : null;
    return [
      { place: ORIGIN, at: at(begins) },
      ...Array.from({ length: passes }, (_, pass) => [1, 2].map((
        foot,
      ): IAutoMovieStagingCoursePoints.IPoint => ({
        place: ORIGIN, shift: sized.place(span, { z: sum({ value: step, factor: [2, pass] }, { value: step, factor: foot }, { value: step, factor: -0.5 }) }),
        // Foot `n` leaves `n` steps after the first pass begins, and the one before it lands by the shared time earlier.
        at: pass === passes - 1 && foot === 2 ? at(stops) : {
          type: "between", from: at(begins, loads), to: at(stops), share: sum({ value: pass, factor: 2 }, foot, { value: shared, factor: -0.5 }), of: sum({ value: passes, factor: 2 }, 1),
        },
      }))).flat(),
    ];
  }
}

/** Each stated tread owns its hold across its uses in a course or a cycle. */
function treadsOf(
  on: AutoMovieMotionWalk.IWalk["on"],
  name: string,
): readonly [AutoMovieMotionWalk.ITread, ...AutoMovieMotionWalk.ITread[]] {
  if (typeof on === "string") return [{ part: on }];
  const [first, ...rest] = on.map(({ hold, ...tread }, index) =>
    hold === undefined ? tread : {
      ...tread, hold: sharedDirections(`@Passage/${name}${index}`, hold),
    });
  return [first!, ...rest];
}

type ITerm = IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber>;
type IPlace = AutoMovieMotionWalk.IPlace<IAutoMovieStagingNumber>;
type IStep = AutoMovieMotionWalk.IStep<IAutoMovieStagingNumber>;
type ITrunk = AutoMovieMotionWalk.ITrunk<IAutoMovieStagingNumber>;
type IFootfall = footfallsOf.IStand<IStep>;

/** The lengths and angles of a walk that all steps share. */
type IShape = Pick<AutoMovieMotionWalk.IWalk, "toes" | "lifts" | "passes" | "lowers" | "bobs" | "sinks" | "leans" | "arms" | "trunk">;

/** Name each quantity of the whole walk, so that every step refers to the same value. */
function shaped(
  { toes = 0, lifts, passes = 0, lowers, bobs = 0, sinks = 0, leans = 0, arms, trunk = null }: IShape,
) {
  return {
    toes: sharedNumber("@Passage/walkToes", toes),
    lifts: sharedNumber("@Passage/walkLift", lifts),
    passes: sharedNumber("@Passage/walkPass", passes),
    lowers: lowers === undefined ? undefined : sharedNumber("@Passage/walkHeight", lowers),
    bobs: sharedNumber("@Passage/walkBob", bobs),
    sinks: sharedNumber("@Passage/walkSink", sinks),
    leans: sharedNumber("@Passage/walkLean", leans),
    arms: arms === null ? null : {
      swings: sharedNumber("@Passage/armSwing", arms.swings),
      out: sharedNumber("@Passage/armOut", arms.out),
      ahead: sharedNumber("@Passage/armAhead", arms.ahead ?? 0),
      back: sharedNumber("@Passage/armBack", arms.back ?? 1),
    },
    trunk: trunk === null ? null : turned("@Passage/walkTrunk", trunk),
  };
}

/** Name what a step states, since its swing, its contacts and the hips all refer to one footfall. */
function footfall(
  id: string,
  { x, y, z, turn, seconds, lifts, slope, trunk, ...step }: IStep,
): IStep {
  return {
    ...step,
    ...(seconds === undefined ? {} : { seconds: sharedNumber(`${id}.seconds`, seconds) }),
    ...(x === undefined ? {} : { x: sharedNumber(`${id}.x`, x) }),
    ...(y === undefined ? {} : { y: sharedNumber(`${id}.y`, y) }),
    ...(z === undefined ? {} : { z: sharedNumber(`${id}.z`, z) }),
    ...(turn === undefined ? {} : { turn: sharedNumber(`${id}.turn`, turn) }),
    ...(lifts === undefined ? {} : { lifts: sharedNumber(`${id}.lift`, lifts) }),
    ...(slope === undefined ? {} : { slope: sharedNumber(`${id}.slope`, slope) }),
    ...(trunk === undefined ? {} : { trunk: trunk === null ? null : turned(`${id}.trunk`, trunk) }),
  };
}

/** Name both turns of a trunk. */
function turned(id: string, { pelvis, chest }: ITrunk): ITrunk {
  return {
    pelvis: sharedNumber(`${id}.pelvis`, pelvis),
    chest: sharedNumber(`${id}.chest`, chest),
  };
}

/** A place of the way and degrees to the left, each by its parts. Without a part it is where it was. */
type ISpot = Readonly<Record<"x" | "y" | "z" | "turn", readonly ITerm[]>>;

function spotOf(
  { x, y, z, turn }: Required<IPlace>,
): ISpot {
  const part = (value: IAutoMovieStagingNumber): readonly ITerm[] => (value === 0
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
function total(parts: readonly ITerm[]): IAutoMovieStagingNumber {
  return parts.length === 0 ? 0 : sum(...parts);
}
