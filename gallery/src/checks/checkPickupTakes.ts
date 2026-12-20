import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { readPerformance } from "../takes/package/readPerformance";
import { checkSceneTakes } from "./checkSceneTakes";

const ARM_BONES: readonly AutoMovieHumanoidBone[] = [
  "leftUpperArm", "leftLowerArm", "leftHand",
  "rightUpperArm", "rightLowerArm", "rightHand",
];

/**
 * Read a performer's real entry into custody on a played take: the
 * performer's own `pickUp` with the whole cast, its preceding actions and its
 * obstacles, never a hand seated on the prop by a fixture.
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

  /** Play one published take as the bake plays it, requesting audit shapes and mass on demand. */
  export function play(id: string, index: number): checkSceneTakes.IPlayed {
    const job: checkSceneTakes.ITakeJob | undefined = checkSceneTakes.list([id])[index];
    assert.ok(job, `${id} has a take ${index}`);
    const composition = checkSceneTakes.compose(job);
    const result: checkSceneTakes.IResult = checkSceneTakes.play(job, composition);
    assert.ok(
      result.success,
      result.success ? undefined : result.errors.map(({ reason }) => reason).join("\n"),
    );
    assert.ok(result.value.performance, `${id}:${index} has performers`);
    const people: string[] = composition.performers.map(({ subject }) => subject);
    const audited = PlaygroundPerformance.prepare(
      composition,
      undefined,
      undefined,
      false,
      { keypoints: people, shapes: people, mass: people },
    );
    assert.ok(audited.success, audited.success ? undefined : JSON.stringify(audited.errors));
    return { ...result.value, performance: audited.value.performance };
  }

  /** The film second of an action's named event. */
  export function cue(action: IAutoMoviePerformanceReader.IAction, name: string): number {
    return readPerformance.eventTime(action, name);
  }

  /** The film seconds a window is read at, its end first. */
  export function times(from: number, to: number): number[] {
    const steps: number = Math.max(1, Math.ceil((to - from) * RATE));
    const out: number[] = [];
    for (let i: number = steps; i >= 0; --i)
      out.push(i === steps ? to : from + ((to - from) * i) / steps);
    return out;
  }

  /**
   * Check that no arm passes into the body during any of a performer's pickups
   * through the compiler's `humanVerdicts` audit on each pickup interval.
   */
  export function clear(
    performance: IAutoMoviePerformanceReader,
    subject: string,
  ): IAutoMoviePerformanceReader.IAction[] {
    const entries: IAutoMoviePerformanceReader.IAction[] = readPerformance
      .actions(performance, subject, false)
      .filter(({ program }): boolean => program === "pickUp");
    assert.ok(entries.length > 0, `${subject} takes something up`);
    for (const entry of entries) {
      const audited = readPerformance.humanVerdicts(performance, RATE, entry.interval);
      assert.ok(audited.success, audited.success ? undefined : JSON.stringify(audited.errors));
      for (const finding of audited.value.findings) {
        if (finding.subject !== subject || finding.check !== "tangle") continue;
        if (ARM.test(finding.where))
          assert.ok(
            finding.value <= AutoMovieGeometryFilmToleranceOperations.FILM_SELF,
            `${subject} ${finding.where} by ${finding.value} m at ${finding.time} s`,
          );
      }
      // Verify arm bone poses remain readable throughout the pickup interval.
      const bones = readPerformance.bones(performance, subject);
      for (const bone of ARM_BONES)
        assert.ok(bones(cue(entry, "gripClosed"))[AutoMovieGeometryBoneIndex[bone]]);
    }
    return entries;
  }

  /** Read one hand's hold of a prop taken up by a pickup, from closing until release. */
  export function hold(
    performance: IAutoMoviePerformanceReader,
    entry: IAutoMoviePerformanceReader.IAction,
    prop: string,
    frame: (t: number) => IAutoMovieRigidTransform = readPerformance.prop(performance, prop),
  ): ICustody {
    const closed: number = cue(entry, "gripClosed");
    const span = performance.custody.find(
      (candidate) =>
        candidate.prop === prop &&
        candidate.carrier === entry.performer &&
        candidate.interval.start <= closed + 1e-6 &&
        candidate.interval.end > closed,
    );
    assert.ok(span, `${prop} is held by ${entry.performer} once the grip closes at ${closed} s`);
    const subject: string = span.carrier;
    const side: AutoMovieHumanSide =
      span.site.endsWith("Left") || span.bone?.startsWith("left") ? "left" : "right";
    const released: number = span.interval.end;
    const rest: IAutoMovieRigidTransform = frame(entry.interval.start);
    for (const t of times(entry.interval.start, closed))
      assert.ok(
        AutoMovieGeometryVector3.distance(frame(t).position, rest.position) <=
          AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        `${prop} moves before the ${side} grip closes at ${t} s`,
      );
    const bones: (t: number) => IAutoMovieResolvedBones = readPerformance.bones(performance, subject);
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

  /** Check a pickup's hold, and verify that a shifted prop fails the same reading. */
  export function keep(
    performance: IAutoMoviePerformanceReader,
    entry: IAutoMoviePerformanceReader.IAction,
    prop: string,
  ): ICustody {
    const custody: ICustody = hold(performance, entry, prop);
    const label: string = `${custody.subject}'s ${custody.side} hand on ${prop}`;
    const doing = (t: number): string => {
      const acts: string[] = readPerformance
        .actions(performance, custody.subject, false)
        .filter(({ interval }) => interval.start <= t && t <= interval.end)
        .map(({ program, interval }) => `${program} from ${interval.start} s`);
      return `at ${t} s of its hold from ${custody.closed} s, in ${acts.join(" and ")}`;
    };
    assert.ok(custody.released > custody.closed, `${label} holds it after closing`);
    assert.ok(
      custody.slip <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      `${label} slips ${custody.slip} m ${doing(custody.slipAt)}`,
    );
    assert.ok(
      custody.turn <= (AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE * Math.PI) / 180,
      `${label} turns ${custody.turn} rad ${doing(custody.turnAt)}`,
    );
    const half: number = (custody.closed + custody.released) / 2;
    const read: (t: number) => IAutoMovieRigidTransform = readPerformance.prop(performance, prop);
    const shifted: ICustody = hold(performance, entry, prop, (t: number): IAutoMovieRigidTransform => {
      const placed: IAutoMovieRigidTransform = read(t);
      if (t < half) return placed;
      return {
        position: { ...placed.position, y: placed.position.y + 2 * AutoMovieGeometryFilmToleranceOperations.FILM_SITE },
        rotation: placed.rotation,
      };
    });
    assert.ok(
      shifted.slip > AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      `${label}: a shifted prop is seen to slip`,
    );
    return custody;
  }
}
