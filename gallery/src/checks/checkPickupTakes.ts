import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { type AutoMovieMotionHumanPerformance, AutoMovieMotionHumanVerdicts } from "@automovie/motions";
import assert from "node:assert/strict";

import { checkSceneTakes } from "./checkSceneTakes";

/**
 * Read a performer's real entry into custody on a played take: the
 * performer's own `pickUp` with the whole cast, its preceding actions and its
 * obstacles, never a hand seated on the prop by a fixture.
 *
 * Scenarios:
 *
 * 1. No arm passes into the body while the performer takes a prop up. The
 *    package's tangle verdict reads the displayed bones at every sample, as
 *    Drake's `MinimumDistanceLowerBoundConstraint` bounds every pair's signed
 *    distance; a hand moved into the chest at the grip's closing must fail it.
 * 2. From the grip's closing until the hand lets go, the wrist keeps its frame
 *    in the prop's frame within the contact site's distance and attitude, as
 *    an attached body keeps the transform captured at attachment (MoveIt
 *    `RobotState::attachBody`); the same reading of a prop shifted by twice the
 *    site's distance must fail it.
 *
 * The prop's ownership only bounds the window. The hand and the prop are read
 * from the displayed bones and the displayed prop, independently of the
 * planner's cues, as ozz's IK tests rebuild the reached chain instead of
 * trusting the job's `reached` flag. Each window is sampled at `RATE` from its
 * end back to its start, so a reader that only seeks forward cannot pass.
 */
export namespace checkPickupTakes {
  /** The samples a second each window is read at. */
  export const RATE: number = 240;

  /** The arm's parts, either side. */
  export const ARM: RegExp = /^(left|right)(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/u;

  /** One hand's hold of one prop between its closing and its release. */
  export interface ICustody {
    /** The holding performer. */
    subject: string;

    /** The holding hand. */
    side: AutoMovieHumanSide;

    /** The held prop. */
    prop: string;

    /** The film second the grip closes. */
    closed: number;

    /** The film second the hand lets go, or the film's end. */
    released: number;

    /** The largest distance of the wrist from its closing frame in the prop, metres. */
    slip: number;

    /** The film second of the largest slip, the latest of equal ones. */
    slipAt: number;

    /** The largest turn of the wrist from its closing frame in the prop, radians. */
    turn: number;

    /** The film second of the largest turn, the latest of equal ones. */
    turnAt: number;
  }

  /**
   * Play one published take as the bake plays it.
   *
   * @param id The scene.
   * @param index The take's place among the scene's takes.
   * @returns The played take with its human performance.
   * @throws AssertionError With the package's refusal when the take does not play.
   */
  export function play(id: string, index: number): checkSceneTakes.IPlayed {
    const job: checkSceneTakes.ITakeJob | undefined = checkSceneTakes.list([id])[index];
    assert.ok(job, `${id} has a take ${index}`);
    const result: checkSceneTakes.IResult = checkSceneTakes.play(job, checkSceneTakes.compose(job));
    assert.ok(
      result.success,
      result.success ? undefined : result.errors.map(({ reason }) => reason).join("\n"),
    );
    const { performance } = result.value;
    assert.ok(performance, `${id}:${index} has performers`);
    return { ...result.value, performance };
  }

  /**
   * The film second of a segment's named event.
   *
   * @param segment The performed segment.
   * @param name The event.
   * @returns Film seconds.
   */
  export function cue(segment: IAutoMovieMotionHumanSegment, name: string): number {
    const event: IAutoMovieMotionEvent | undefined = segment.motion.events.find(
      (candidate: IAutoMovieMotionEvent): boolean => candidate.name === name,
    );
    assert.ok(event, `${segment.name} supplies ${name}`);
    return segment.offset + event.time;
  }

  /**
   * The film seconds a window is read at, its end first.
   *
   * @param from The window's start.
   * @param to The window's end.
   * @returns Both ends and every `RATE` step between, descending.
   */
  export function times(from: number, to: number): number[] {
    const steps: number = Math.max(1, Math.ceil((to - from) * RATE));
    const out: number[] = [];
    for (let i: number = steps; i >= 0; --i)
      out.push(i === steps ? to : from + ((to - from) * i) / steps);
    return out;
  }

  /**
   * Check that no arm passes into the body during any of a performer's
   * pickups, and that the same verdict sees a hand sunk into the chest.
   *
   * @param performance The played performance.
   * @param subject The performer.
   * @returns The pickups read.
   * @throws AssertionError When an arm part passes into the body deeper than a
   *   skin's give, or the verdict misses the sunk hand.
   */
  export function clear(
    performance: AutoMovieMotionHumanPerformance,
    subject: string,
  ): IAutoMovieMotionHumanSegment[] {
    const entries: IAutoMovieMotionHumanSegment[] = performance
      .segments(subject)
      .filter(({ name }: IAutoMovieMotionHumanSegment): boolean => name === "pickUp");
    assert.ok(entries.length > 0, `${subject} takes something up`);
    const tangle = AutoMovieMotionHumanVerdicts.prepareTangle(entries[0]!.context.body);
    const bones: (t: number) => IAutoMovieResolvedBones = performance.bones(subject);
    for (const entry of entries)
      for (const t of times(entry.offset, entry.end))
        for (const pair of tangle(bones(t)))
          if (ARM.test(pair.a) || ARM.test(pair.b))
            assert.ok(
              pair.depth <= AutoMovieCoreFilmTolerance.SELF,
              `${subject} ${pair.a} in ${pair.b} by ${pair.depth} m at ${t} s`,
            );
    for (const side of ["left", "right"] as const) {
      const posed: IAutoMovieResolvedBones = bones(cue(entries[0]!, "gripClosed"));
      const hand: string = `${side}Hand`;
      assert.ok(
        tangle(sunk(posed, side)).some(
          ({ a, b, depth }) => (a === hand || b === hand) && depth > AutoMovieCoreFilmTolerance.SELF,
        ),
        `${subject}'s tangle verdict sees the ${side} hand in the chest`,
      );
    }
    return entries;
  }

  /**
   * Read one hand's hold of a prop taken up by a pickup, from the grip's
   * closing until the hand lets go.
   *
   * @param performance The played performance.
   * @param entry The pickup.
   * @param prop The prop it takes up.
   * @param frame The prop's displayed frame; the performance's own when absent.
   * @returns The hold, with its largest slip and turn in the prop's frame.
   * @throws AssertionError When the pickup's own hand does not hold the prop
   *   once its grip closes, or the prop moves before then.
   */
  export function hold(
    performance: AutoMovieMotionHumanPerformance,
    entry: IAutoMovieMotionHumanSegment,
    prop: string,
    frame: (t: number) => IAutoMovieRigidTransform = performance.prop(prop),
  ): ICustody {
    const owner = entry.context.prop(prop).holderAt;
    assert.ok(owner, `${prop} reports its holder`);
    const closed: number = cue(entry, "gripClosed");
    const holder = owner(AutoMovieGeometryMath.adjacentFloat64(closed, true));
    assert.ok(holder, `${prop} is held once the grip closes`);
    const subject: string = holder.subject;
    const side: AutoMovieHumanSide = holder.side;
    const held = (t: number): boolean => {
      const now = owner(t);
      return now?.subject === subject && now.side === side;
    };
    const released: number = release(held, closed, performance.end);
    const rest: IAutoMovieRigidTransform = frame(entry.offset);
    for (const t of times(entry.offset, closed))
      assert.ok(
        AutoMovieGeometryVector3.distance(frame(t).position, rest.position) <= AutoMovieCoreFilmTolerance.REFINEMENT,
        `${prop} moves before the ${side} grip closes at ${t} s`,
      );
    const bones: (t: number) => IAutoMovieResolvedBones = performance.bones(subject);
    const wrist: number = AutoMovieGeometryBoneIndex[`${side}Hand`];
    const local = (t: number): IAutoMovieRigidTransform => {
      const hand: IAutoMovieResolvedBone = bones(t)[wrist]!;
      return AutoMovieGeometryRigidTransform.prepareRelative(frame(t))({
        position: hand.worldPosition,
        rotation: hand.worldRotation,
      });
    };
    const grasp: IAutoMovieRigidTransform = local(closed);
    let slip: number = 0;
    let slipAt: number = released;
    let turn: number = 0;
    let turnAt: number = released;
    for (const t of times(closed, released)) {
      const now: IAutoMovieRigidTransform = local(t);
      const moved: number = AutoMovieGeometryVector3.distance(now.position, grasp.position);
      const turned: number = AutoMovieGeometryQuaternion.angle(now.rotation, grasp.rotation);
      if (moved > slip) [slip, slipAt] = [moved, t];
      if (turned > turn) [turn, turnAt] = [turned, t];
    }
    return { subject, side, prop, closed, released, slip, slipAt, turn, turnAt };
  }

  /**
   * Check a pickup's hold, and that the same reading of the prop shifted by
   * twice the site's distance halfway through the hold fails it.
   *
   * @param performance The played performance.
   * @param entry The pickup.
   * @param prop The prop it takes up.
   * @returns The hold.
   * @throws AssertionError When the wrist leaves its frame in the prop by more
   *   than the site's distance or attitude, or the shifted prop passes.
   */
  export function keep(
    performance: AutoMovieMotionHumanPerformance,
    entry: IAutoMovieMotionHumanSegment,
    prop: string,
  ): ICustody {
    const custody: ICustody = hold(performance, entry, prop);
    const label: string = `${custody.subject}'s ${custody.side} hand on ${prop}`;
    const doing = (t: number): string => {
      const acts: string[] = performance
        .segments(custody.subject)
        .filter(({ offset, end }: IAutoMovieMotionHumanSegment): boolean => offset <= t && t <= end)
        .map(({ name, offset }: IAutoMovieMotionHumanSegment): string => `${name} from ${offset} s`);
      return `at ${t} s of its hold from ${custody.closed} s, in ${acts.join(" and ")}`;
    };
    assert.ok(custody.released > custody.closed, `${label} holds it after closing`);
    assert.ok(
      custody.slip <= AutoMovieCoreFilmTolerance.SITE,
      `${label} slips ${custody.slip} m ${doing(custody.slipAt)}`,
    );
    assert.ok(
      custody.turn <= (AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
      `${label} turns ${custody.turn} rad ${doing(custody.turnAt)}`,
    );
    const half: number = (custody.closed + custody.released) / 2;
    const read: (t: number) => IAutoMovieRigidTransform = performance.prop(prop);
    const shifted: ICustody = hold(performance, entry, prop, (t: number): IAutoMovieRigidTransform => {
      const placed: IAutoMovieRigidTransform = read(t);
      if (t < half) return placed;
      return {
        position: { ...placed.position, y: placed.position.y + 2 * AutoMovieCoreFilmTolerance.SITE },
        rotation: placed.rotation,
      };
    });
    assert.ok(shifted.slip > AutoMovieCoreFilmTolerance.SITE, `${label}: a shifted prop is seen to slip`);
    return custody;
  }

  /** The bones with one hand moved to the chest's origin. */
  function sunk(bones: IAutoMovieResolvedBones, side: AutoMovieHumanSide): IAutoMovieResolvedBones {
    const hand: number = AutoMovieGeometryBoneIndex[`${side}Hand`];
    const moved: (IAutoMovieResolvedBone | undefined)[] = [...bones];
    moved[hand] = { ...bones[hand]!, worldPosition: bones[AutoMovieGeometryBoneIndex.chest]!.worldPosition };
    return moved;
  }

  /**
   * The last film second of the hold that begins at the grip's closing: the
   * first `RATE` step it is gone at, then bisection of the holder's step within
   * it, so a later hold of the same prop is not read as this one. The film's
   * end when the hand never lets go.
   */
  function release(held: (t: number) => boolean, closed: number, end: number): number {
    let low: number = AutoMovieGeometryMath.adjacentFloat64(closed, true);
    assert.ok(held(low), "the hold begins once the grip closes");
    let high: number = low;
    for (let step: number = 1; held(high); ++step) {
      if (high >= end) return end;
      low = high;
      high = Math.min(end, closed + step / RATE);
    }
    while (AutoMovieGeometryMath.adjacentFloat64(low, true) < high) {
      const middle: number = low + (high - low) / 2;
      if (middle <= low || middle >= high) break;
      if (held(middle)) low = middle;
      else high = middle;
    }
    return low;
  }
}
