import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionPropHold,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { prepareGalleryModel } from "../archetypes/prepareGalleryModel";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import { readPerformance } from "../takes/package/readPerformance";
import { checkPickupTakes } from "./checkPickupTakes";
import { contactTimes } from "./contactTimes";
import { requireSceneResult } from "./requireSceneResult";

/**
 * Measure each digit of a hand against the rigid object it holds, from the
 * grip's closing to its release.
 *
 * After handcraft, commit `af2c578`: `tools/contacts.mjs` (`shape`, `gaps`,
 * `contactWindows`) takes the least signed distance from each digit to the
 * object's own shape, through the frames in which the action declares that the
 * digit touches. The object's shapes here are its colliders.
 *
 * A digit bears when the grip's declaration closes it, whatever its distance,
 * so a hovering digit cannot excuse itself.
 */
export namespace checkDigitContacts {
  /** A digit, or the rest of the hand. */
  export type Part = IAutoMovieMotionHumanGrip.Digit | "Palm";

  /** A hand segment placed in the world. */
  export interface ISegment {
    /** The bone, which names the side and the digit. */
    bone: string;

    /** The bone's world frame. */
    pose: IAutoMovieRigidTransform;

    /** Its colliders, in the bone's frame. */
    shapes: readonly IAutoMoviePhysicalShape[];
  }

  /** The displayed object and hand at one film second. */
  export interface ISample {
    /** The object's world frame. */
    prop: IAutoMovieRigidTransform;

    /** The holding hand, in one order at every second. */
    segments: readonly ISegment[];
  }

  /** What one part of the hand did through a hold. */
  export interface IReading {
    /** The digit or the palm. */
    part: Part;

    /** Whether the grip declares that it bears the object. */
    bears: boolean;

    /** Its largest signed distance from the object, metres. */
    gap: number;

    /** The film second of the largest distance. */
    gapAt: number;

    /** Its least signed distance, metres; negative inside the object. */
    least: number;

    /** The film second of the least distance. */
    leastAt: number;

    /** How far its first touching point moved on the object, metres. */
    slip: number;

    /** The film second of the largest slip. */
    slipAt: number;
  }

  /**
   * The digits a hold declares to bear: those its grip kind closes, or the
   * ones among them that the action selected.
   *
   * @param hold The prepared hold.
   * @returns The bearing digits; empty when the hold declares no grip kind.
   */
  export function bearing(
    { side, grip, fingers }: Pick<IAutoMovieMotionPropHold, "side" | "grip" | "fingers">,
  ): IAutoMovieMotionHumanGrip.Digit[] {
    if (grip === undefined) return [];
    if (fingers === undefined) return [...CLOSES[grip]];
    const bones: string[] = Object.keys(fingers);
    return CLOSES[grip].filter((digit) => bones.some((bone) => partOf(side, bone) === digit));
  }

  /**
   * Measure the hand through a hold.
   *
   * @param side The holding hand.
   * @param bears The digits declared to bear.
   * @param solids The object's colliders, in its own frame.
   * @param times The film seconds read, the closing first.
   * @param read The displayed object and hand at a second.
   * @returns One reading for each part of the hand.
   */
  export function measure(
    side: AutoMovieHumanSide,
    bears: readonly Part[],
    solids: readonly IAutoMoviePhysicalShape[],
    times: readonly number[],
    read: (time: number) => ISample,
  ): IReading[] {
    assert(solids.length > 0, "the held object has no colliders");
    assert(times.length > 0, "the hold has no displayed second");
    const pairs: Map<IAutoMoviePhysicalShape, IPair[]> = new Map();
    const pairsOf = (shape: IAutoMoviePhysicalShape): IPair[] => {
      let found: IPair[] | undefined = pairs.get(shape);
      if (found === undefined) {
        found = solids.map((solid) => ({
          solid,
          distance: AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(shape, solid),
        }));
        pairs.set(shape, found);
      }
      return found;
    };
    const readings: Map<Part, IReading> = new Map();
    const touches: Map<Part, ITouch> = new Map();
    for (const [step, time] of times.entries()) {
      const { prop, segments } = read(time);
      const inProp = AutoMovieGeometryRigidTransform.prepareLocalPoint(prop);
      const nearest: Map<Part, INearest> = new Map();
      for (const [index, { bone, pose, shapes }] of segments.entries()) {
        const part: Part | undefined = partOf(side, bone);
        if (part === undefined) continue;
        for (const shape of shapes)
          for (const { solid, distance } of pairsOf(shape)) {
            const value: number = distance(pose, prop);
            if (value < (nearest.get(part)?.value ?? Infinity)) nearest.set(part, { value, index, shape, solid });
          }
      }
      for (const [part, { value, index, shape, solid }] of nearest) {
        let reading: IReading | undefined = readings.get(part);
        if (reading === undefined) {
          reading = {
            part, bears: bears.includes(part),
            gap: value, gapAt: time, least: value, leastAt: time, slip: 0, slipAt: time,
          };
          readings.set(part, reading);
        }
        if (value > reading.gap) [reading.gap, reading.gapAt] = [value, time];
        if (value < reading.least) [reading.least, reading.leastAt] = [value, time];
        if (step === 0 && reading.bears) {
          const { pose } = segments[index]!;
          const point: IAutoMovieVector3 =
            AutoMovieGeometryPhysics.prepareShapePairContact(shape, solid)(pose, prop).pointB;
          touches.set(part, {
            index,
            finger: AutoMovieGeometryRigidTransform.prepareLocalPoint(pose)(point),
            prop: inProp(point),
          });
        }
      }
      for (const [part, touch] of touches) {
        const point: IAutoMovieVector3 =
          AutoMovieGeometryRigidTransform.preparePoint(segments[touch.index]!.pose)(touch.finger);
        const slip: number = AutoMovieGeometryVector3.distance(inProp(point), touch.prop);
        const reading: IReading = readings.get(part)!;
        if (slip > reading.slip) [reading.slip, reading.slipAt] = [slip, time];
      }
    }
    for (const part of bears) assert(readings.has(part), `the ${side} ${part} bears but has no collider`);
    return [...readings.values()];
  }

  /**
   * Judge the readings by the film's contact tolerances.
   *
   * @param label The scene, take, performer, hand and object.
   * @param readings The hand's readings.
   * @returns Every failure; empty when the grip holds.
   */
  export function judge(label: string, readings: readonly IReading[]): string[] {
    const failures: string[] = [];
    for (const { part, bears, gap, gapAt, least, leastAt, slip, slipAt } of readings) {
      if (bears && !(gap <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE))
        failures.push(`${label}: ${part} stands ${gap} m off at ${gapAt} s`);
      if (!(least >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID))
        failures.push(`${label}: ${part} sinks ${-least} m in at ${leastAt} s`);
      if (bears && !(slip <= AutoMovieGeometryFilmToleranceOperations.FILM_SLIP))
        failures.push(`${label}: ${part} slips ${slip} m at ${slipAt} s`);
    }
    return failures;
  }

  /**
   * Read and judge every hold that a performer's pickups begin.
   *
   * The object's colliders are those displayed as the grip closes, so a held
   * object whose parts move during the hold is measured at that articulation.
   *
   * @param scene The scene and take, for the verdict.
   * @param performance The played performance reader.
   * @param composition The scene composition supplying body and prop models.
   * @param subject The performer.
   * @returns Every failure; empty when each grip holds.
   */
  export function read(
    scene: string,
    performance: IAutoMoviePerformanceReader,
    composition: IPlaygroundComposition,
    subject: string,
  ): string[] {
    const actions = readPerformance.actions(performance, subject, false);
    const cues: number[] = actions.flatMap((action) => [
      action.entry,
      action.interval.end,
      ...action.events.map(({ filmSecond }) => filmSecond),
    ]);
    const body = readPerformance.bodyOf(composition, subject);
    const place = readPerformance.prepareColliderPlacement(body, subject);
    const bones = readPerformance.bones(performance, subject);
    const failures: string[] = [];
    for (const entry of actions) {
      if (entry.program !== "pickUp") continue;
      const propIds = new Set(
        performance.custody
          .filter(
            (row) =>
              row.carrier === subject &&
              row.interval.start >= entry.interval.start - 1e-9 &&
              row.interval.start <= entry.interval.end + 1e-9,
          )
          .map((row) => row.prop),
      );
      for (const propId of propIds) {
        const custody = performance.custody.filter(
          (row) =>
            row.carrier === subject &&
            row.prop === propId &&
            row.interval.start >= entry.interval.start - 1e-9 &&
            row.interval.start <= entry.interval.end + 1e-9,
        );
        const object = composition.objects?.find((candidate) => candidate.subject === propId);
        if (object === undefined) continue;
        const { closed, released } = checkPickupTakes.hold(performance, entry, propId);
        const rest = SceneArchetype.model(object);
        const state = readPerformance.state(performance, propId)(closed);
        const hasState = Object.keys(state).length > 0;
        const posed = hasState ? requireSceneResult(prepareGalleryModel.pose(rest, state)) : rest;
        const solids = prepareGalleryModel.solids(posed);
        const prop = readPerformance.prop(performance, propId);
        for (const span of custody) {
          const side: AutoMovieHumanSide =
            span.site.toLowerCase().includes("left") || span.bone?.startsWith("left") ? "left" : "right";
          const gripKind: AutoMovieGripKind | undefined =
            rest.affordance("grip").grip;
          const label: string = `${scene} ${subject} ${side} hand on ${propId}`;
          const bears: IAutoMovieMotionHumanGrip.Digit[] = bearing({ side, grip: gripKind });
          if (bears.length === 0) {
            failures.push(`${label}: the hold declares no bearing digit`);
            continue;
          }
          failures.push(...judge(label, measure(
            side, bears, solids, contactTimes(closed, released, cues),
            (time) => ({ prop: prop(time), segments: place(bones(time)) }),
          )));
        }
      }
    }
    return failures;
  }
}

/**
 * The digits each grip kind closes on the object, as `AutoMovieGripKind`
 * defines them after Cutkosky 1989 and Feix et al. 2016. It is stated here
 * apart from the planner's own table, which it judges.
 */
const CLOSES: Readonly<Record<AutoMovieGripKind, readonly IAutoMovieMotionHumanGrip.Digit[]>> = {
  power: ["Thumb", "Index", "Middle", "Ring", "Little"],
  precision: ["Thumb", "Index", "Middle"],
  lateral: ["Thumb", "Index", "Middle", "Ring", "Little"],
  hook: ["Index", "Middle", "Ring", "Little"],
  "two-hand": ["Thumb", "Index", "Middle", "Ring", "Little"],
};

/** A hand bone's side and digit. */
const BONE: RegExp = /^(left|right)(Hand$|Thumb|Index|Middle|Ring|Little)/u;

/** The part of one hand a bone belongs to, if any. */
function partOf(side: AutoMovieHumanSide, bone: string): checkDigitContacts.Part | undefined {
  const match: RegExpExecArray | null = BONE.exec(bone);
  if (match === null || match[1] !== side) return undefined;
  return match[2] === "Hand" ? "Palm" : match[2] as IAutoMovieMotionHumanGrip.Digit;
}

/** A digit collider's distance to one of the object's colliders. */
interface IPair {
  solid: IAutoMoviePhysicalShape;
  distance: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapePairDistance>;
}

/** The closest pair of one part at one second. */
interface INearest {
  value: number;
  index: number;
  shape: IAutoMoviePhysicalShape;
  solid: IAutoMoviePhysicalShape;
}

/** One material point of a digit's first touch, in both frames. */
interface ITouch {
  index: number;
  finger: IAutoMovieVector3;
  prop: IAutoMovieVector3;
}
