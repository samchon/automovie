import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieCompilerMotion,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { captureTimes } from "./captureTimes";
import { requireValue } from "./requireValue";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * Measures of a touch on displayed poses, shared by the touch families' capture
 * cases: where an effector is against the region it touches, compiler collision
 * clearance, and how many times the effector comes down on the region.
 */
export namespace TouchVerdicts {
  /*
   * A region read on a displayed pose: whose performer and which region.
   */
  export interface IRegion {
    /*
     * The performer the region belongs to.
     */
    subject: string;

    /*
     * The region.
     */
    region: AutoMovieHumanoidRegion;
  }

  /** Frame request for a region site on a performer. */
  export function regionFrame(region: IRegion): IAutoMoviePerformanceReader.IFrameRequest {
    return { type: "site", performer: region.subject, path: [region.region] };
  }

  /** Frame request for a hand effector without substituting unmeasured sites. */
  export function effectorFrame(
    subject: string,
    side: AutoMovieHumanSide,
    effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  ): IAutoMoviePerformanceReader.IFrameRequest {
    if (effector.tool !== undefined)
      throw new Error(
        "Unsupported compiler observation: virtual hand-axis tool offsets have no retained frame request.",
      );
    const cap = side === "left" ? "Left" : "Right";
    if (effector.surface === "wrist")
      return { type: "joint", performer: subject, path: [`${side}Hand`] };
    if (effector.surface === "handBack")
      return { type: "site", performer: subject, path: [`${side}HandBack`] };
    return { type: "site", performer: subject, path: [`${effector.surface}${cap}`] };
  }

  /*
   * A region's world point and outward normal at a film second from retained frames.
   */
  export function preparePlace(
    reader: IAutoMoviePerformanceReader,
    region: IRegion,
  ): (t: number) => IPlaceResult {
    const request = regionFrame(region);
    return (t: number): IPlaceResult => {
      const frame = readFrame(reader, request, t);
      return {
        point: frame.world.translation,
        normal: AutoMovieGeometryQuaternion.rotateVector(frame.world.rotation, UP),
      };
    };
  }

  /*
   * The distance from an effector to where it should be on a region (the
   * region's point stood off along its normal), metres, at a film second.
   */
  export function prepareMiss(
    reader: IAutoMoviePerformanceReader,
    subject: string,
    side: AutoMovieHumanSide,
    effector: IAutoMovieMotionHumanTouchEffector.IEffector,
    region: IRegion,
    standoff: number,
  ): (t: number) => number {
    const placeAt = preparePlace(reader, region);
    const request = effectorFrame(subject, side, effector);
    return (t: number): number => {
      const at = placeAt(t);
      const want: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
        at.point,
        AutoMovieGeometryVector3.scale(
          AutoMovieGeometryVector3.normalize(at.normal),
          standoff,
        ),
      );
      return AutoMovieGeometryVector3.length(
        AutoMovieGeometryVector3.subtract(readFrame(reader, request, t).world.translation, want),
      );
    };
  }

  /*
   * How far an effector is off a region's surface along the region's normal,
   * past its stand-off, metres (positive above, negative inside), at a film
   * second.
   */
  export function prepareOff(
    reader: IAutoMoviePerformanceReader,
    subject: string,
    side: AutoMovieHumanSide,
    effector: IAutoMovieMotionHumanTouchEffector.IEffector,
    region: IRegion,
    standoff: number,
  ): (t: number) => number {
    const placeAt = preparePlace(reader, region);
    const request = effectorFrame(subject, side, effector);
    return (t: number): number => {
      const at = placeAt(t);
      return (
        AutoMovieGeometryVector3.dot(
          AutoMovieGeometryVector3.subtract(readFrame(reader, request, t).world.translation, at.point),
          AutoMovieGeometryVector3.normalize(at.normal),
        ) - standoff
      );
    };
  }

  /*
   * The verdict that an effector stays within a limit of its place on a region
   * at every given instant.
   */
  export function within(
    name: string,
    measure: (t: number) => number,
    instants: readonly number[],
    limit: number,
  ): IMotionCaptureCase.IVerdict {
    let worst: number = 0;
    let when: number = instants[0] ?? 0;
    for (const t of instants) {
      const value: number = measure(t);
      if (value > worst) {
        worst = value;
        when = t;
      }
    }
    return {
      name,
      passed: worst <= limit,
      detail: `${(worst * 1000).toFixed(1)} mm at ${when.toFixed(2)} s (limit ${(limit * 1000).toFixed(1)} mm)`,
    };
  }

  /*
   * Compiler collision verdict across the touch window.
   */
  export function clearance(
    motion: IAutoMovieCompilerMotion,
    reader: IAutoMoviePerformanceReader,
    name: string,
    interval: IAutoMovieMotionInterval,
  ): IMotionCaptureCase.IVerdict {
    const audit = motion.humanVerdicts(reader, { numerator: 24, denominator: 1 }, interval);
    return {
      name,
      passed: audit.success && audit.value.clean,
      detail: JSON.stringify(audit.success ? audit.value : audit.errors),
    };
  }

  /*
   * How many times an effector comes down on its region in a window: the local
   * minima of its miss on a 96 Hz grid that lie within a limit. The window's
   * first sample is where the effector already lies, not a coming down, and is
   * not counted.
   */
  export function touches(
    measure: (t: number) => number,
    start: number,
    end: number,
    limit: number,
  ): number {
    const step: number = 1 / 96;
    const values: number[] = [];
    for (let t: number = start; t <= end + 1e-9; t += step)
      values.push(measure(t));
    let n: number = 0;
    for (let i: number = 0; i < values.length; i++) {
      const v: number = values[i]!;
      const before: number = i === 0 ? -Infinity : values[i - 1]!;
      const after: number = i === values.length - 1 ? Infinity : values[i + 1]!;
      if (v <= limit && v <= before && v < after) n++;
    }
    return n;
  }

  /*
   * The film second of a named event on a performer's track.
   */
  export function event(
    reader: IAutoMoviePerformanceReader,
    subject: string,
    name: string,
    action?: string,
  ): number {
    return FamilyCaseKit.event(reader, name, subject, action);
  }

  /*
   * The whole performance at a fixed step, with named instants in their order.
   */
  export function times(
    interval: IAutoMovieMotionInterval,
    step: number,
    named: [number, string][],
  ): IMotionCaptureCase.ITime[] {
    return captureTimes(interval, step, named);
  }
}

function readFrame(
  reader: IAutoMoviePerformanceReader,
  request: IAutoMoviePerformanceReader.IFrameRequest,
  filmSecond: number,
): IAutoMoviePerformanceReader.IFrame {
  const sample = requireValue(reader.read({ filmSecond }));
  const actor = sample.performers.find((row) => row.id === request.performer);
  const frame = actor?.frames.find(
    (row) =>
      row.type === request.type &&
      row.path.length === request.path.length &&
      row.path.every((segment, index) => segment === request.path[index]),
  );
  if (frame === undefined)
    throw new Error(
      `Missing retained ${request.type} frame ${request.path.join(".")} for ${request.performer} at ${filmSecond} s.`,
    );
  return frame;
}

type IPlaceResult = { point: IAutoMovieVector3; normal: IAutoMovieVector3 };
