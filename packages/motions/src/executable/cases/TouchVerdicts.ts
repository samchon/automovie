import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersDistance } from "../../internal/collider-distance/prepareHumanCollidersDistance";
import { prepareHumanCollidersDistanceToSegment } from "../../internal/collider-distance/prepareHumanCollidersDistanceToSegment";
import { prepareHumanColliderPlacement } from "../../internal/collider-placement/prepareHumanColliderPlacement";
import { prepareHumanTouchEffectorPoint } from "../../internal/touch-placement/prepareHumanTouchEffectorPoint";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import type { humanPolygonMan } from "../internal/humanPolygonMan";

/*
 * Measures of a touch on displayed poses, shared by the touch families' capture
 * cases: where an effector is against the region it touches, how far the acting
 * forearm enters the rest of the body, and how many times the effector comes
 * down on the region.
 */
export namespace TouchVerdicts {
  /*
   * A region read on a displayed pose: whose bones and which region.
   */
  export interface IRegion {
    /*
     * The performer the region belongs to.
     */
    subject: string;

    /*
     * That performer's body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The region.
     */
    region: AutoMovieHumanoidRegion;
  }

  /*
   * A region's world point and normal at a film second.
   * Parameter performance: The performance.
   * Parameter region: The region.
   * Returns: The reader of the point and normal at a film second.
   */
  export function preparePlace(
    performance: IAutoMovieMotionHumanPerformance.IView,
    region: IRegion,
  ): (t: number) => IPlaceResult {
    const frame = region.body.surfaces.regions[region.region];
    const place: ReturnType<
      typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      frame,
    );
    const bone: number = AutoMovieGeometryBoneIndex[frame.bone];
    const bonesOf: ReturnType<typeof performance.bones> = performance.bones(
      region.subject,
    );
    return (t: number): IPlaceResult => {
      const placed = place(bonesOf(t)[bone]!);
      return { point: placed.point, normal: placed.normal };
    };
  }

  /*
   * The distance from an effector to where it should be on a region (the
   * region's point stood off along its normal), metres, at a film second.
   * Parameter performance: The performance.
   * Parameter subject: The acting performer.
   * Parameter body: Their body.
   * Parameter side: The acting hand.
   * Parameter effector: The effector.
   * Parameter region: The region.
   * Parameter standoff: The stand-off along the normal, metres.
   * Returns: The reader of the miss at a film second, metres.
   */
  export function prepareMiss(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    effector: IAutoMovieMotionHumanTouchEffector.IEffector,
    region: IRegion,
    standoff: number,
  ): (t: number) => number {
    const placeAt: ReturnType<typeof preparePlace> = preparePlace(
      performance,
      region,
    );
    const pointAt: ReturnType<typeof prepareHumanTouchEffectorPoint> =
      prepareHumanTouchEffectorPoint(body, side, effector);
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones(subject);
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
        AutoMovieGeometryVector3.subtract(pointAt(bonesOf(t)), want),
      );
    };
  }

  /*
   * How far an effector is off a region's surface along the region's normal,
   * past its stand-off, metres (positive above, negative inside), at a film
   * second: the measure of an effector that travels along the surface.
   * Parameter performance: The performance.
   * Parameter subject: The acting performer.
   * Parameter body: Their body.
   * Parameter side: The acting hand.
   * Parameter effector: The effector.
   * Parameter region: The region.
   * Parameter standoff: The stand-off along the normal, metres.
   * Returns: The reader of the offset at a film second, metres.
   */
  export function prepareOff(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    effector: IAutoMovieMotionHumanTouchEffector.IEffector,
    region: IRegion,
    standoff: number,
  ): (t: number) => number {
    const placeAt: ReturnType<typeof preparePlace> = preparePlace(
      performance,
      region,
    );
    const pointAt: ReturnType<typeof prepareHumanTouchEffectorPoint> =
      prepareHumanTouchEffectorPoint(body, side, effector);
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones(subject);
    return (t: number): number => {
      const at = placeAt(t);
      return (
        AutoMovieGeometryVector3.dot(
          AutoMovieGeometryVector3.subtract(pointAt(bonesOf(t)), at.point),
          AutoMovieGeometryVector3.normalize(at.normal),
        ) - standoff
      );
    };
  }

  /*
   * The verdict that an effector stays within a limit of its place on a region
   * at every given instant.
   * Parameter name: The check's name.
   * Parameter measure: The miss at a film second, metres.
   * Parameter instants: Film seconds.
   * Parameter limit: Metres.
   * Returns: The verdict, with the worst miss and its second.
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
   * The deepest the acting forearm enters the colliders of a body, metres
   * (negative inside), over the 24 Hz grid of a window: the displayed forearm
   * collider's surface points and its axis against every segment but the acting
   * arm's own. The collider is read as drawn, so a wrist that lies on the
   * surface its palm is laid on reads the wrist's own thickness and not a
   * uniform radius.
   * Parameter performance: The performance.
   * Parameter subject: The acting performer.
   * Parameter body: Their body.
   * Parameter side: The acting arm.
   * Parameter other: The body entered and its subject (the performer's own, or a
   * partner's).
   * Parameter start: Film seconds.
   * Parameter end: Film seconds.
   * Returns: The least gap, metres, and its second.
   */
  export function entry(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    other: IEntryOther,
    start: number,
    end: number,
  ): IEntryBest {
    function own(bone: AutoMovieHumanoidBone): boolean {
      return (
        other.subject === subject &&
        bone.startsWith(side) &&
        !bone.endsWith("UpperLeg") &&
        !bone.endsWith("LowerLeg") &&
        !bone.endsWith("Foot") &&
        !bone.endsWith("Toes") &&
        bone !== `${side}Shoulder`
      );
    }
    const armOf: ReturnType<typeof performance.bones> =
      performance.bones(subject);
    const othersOf: ReturnType<typeof performance.bones> = performance.bones(
      other.subject,
    );
    const lowerArm: number = AutoMovieGeometryBoneIndex[`${side}LowerArm`];
    const hand: number = AutoMovieGeometryBoneIndex[`${side}Hand`];
    const toSegment: ReturnType<typeof prepareHumanCollidersDistanceToSegment> =
      prepareHumanCollidersDistanceToSegment(other.body);
    const toPoint: ReturnType<typeof prepareHumanCollidersDistance> =
      prepareHumanCollidersDistance(other.body);
    const placement: ReturnType<typeof prepareHumanColliderPlacement> =
      prepareHumanColliderPlacement(body);
    let best: IEntryBest = { gap: Infinity, time: start };
    for (let t: number = start; t <= end + 1e-9; t += 1 / 24) {
      const arm = armOf(t);
      const a: IAutoMovieVector3 = arm[lowerArm]!.worldPosition;
      const b: IAutoMovieVector3 = arm[hand]!.worldPosition;
      // The other body's bones, the acting arm's own left out.
      const bones: (IAutoMovieResolvedBone | undefined)[] = othersOf(t).map(
        (posed: IAutoMovieResolvedBone | undefined) =>
          posed !== undefined && own(posed.bone) ? undefined : posed,
      );
      let d: number = toSegment(bones)(a, b).distance;
      const distance: ReturnType<typeof toPoint> = toPoint(bones);
      for (const segment of placement(arm))
        if (segment.bone === `${side}LowerArm`)
          for (const shape of segment.shapes)
            for (const local of skin(shape)) {
              const point: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
                segment.pose.position,
                AutoMovieGeometryQuaternion.rotateVector(
                  segment.pose.rotation,
                  AutoMovieGeometryVector3.add(
                    shape.transform.position,
                    AutoMovieGeometryQuaternion.rotateVector(
                      shape.transform.rotation,
                      local,
                    ),
                  ),
                ),
              );
              d = Math.min(d, distance(point).distance);
            }
      if (d < best.gap) best = { gap: d, time: t };
    }
    return best;
  }

  /*
   * How many times an effector comes down on its region in a window: the local
   * minima of its miss on a 96 Hz grid that lie within a limit. The window's
   * first sample is where the effector already lies, not a coming down, and is
   * not counted.
   * Parameter measure: The miss at a film second, metres.
   * Parameter start: Film seconds.
   * Parameter end: Film seconds.
   * Parameter limit: Metres.
   * Returns: The count.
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
   * The drawn performer.
   * Parameter performance: The performance.
   * Parameter subject: The performer.
   * Parameter man: The polygon man.
   * Parameter color: The colour; clay when absent.
   * Returns: The figure.
   */
  export function figure(
    performance: Pick<IAutoMovieMotionHumanPerformance.IView, "pose">,
    subject: string,
    man: Pick<humanPolygonMan.IPolygonMan, "body">,
    color?: number,
  ): IMotionCaptureCase.IPerformer {
    return {
      id: subject,
      body: man.body,
      pose: performance.pose(subject),
      ...(color === undefined ? {} : { color }),
    };
  }

  /*
   * The film second of an event of a performer's first action.
   * Parameter performance: The performance.
   * Parameter subject: The performer.
   * Parameter name: The event.
   * Parameter index: Which action of the performer; the first when absent.
   * Returns: Film seconds.
   */
  export function event(
    performance: IEventPerformance,
    subject: string,
    name: string,
    index: number = 0,
  ): number {
    const segment = performance.segments(subject)[index]!;
    const found = segment.motion.events.find((e) => e.name === name);
    if (found === undefined)
      throw new Error(`The action ${segment.name} has no event ${name}`);
    return segment.offset + found.time;
  }

  /*
   * The whole performance at a fixed step, with named instants in their order.
   * Parameter end: Seconds.
   * Parameter step: Seconds.
   * Parameter named: Instants with their captions.
   * Returns: The drawn instants.
   */
  export function times(
    end: number,
    step: number,
    named: [number, string][],
  ): IMotionCaptureCase.ITime[] {
    const out: IMotionCaptureCase.ITime[] = named.map(([time, label]) => ({
      time,
      label,
    }));
    const count: number = Math.ceil(end / step - 1e-9);
    for (let i: number = 0; i <= count; i++) {
      const time: number = Math.min(end, i * step);
      if (out.every((item) => Math.abs(item.time - time) > step / 4))
        out.push({ time, label: `${time.toFixed(2)} s` });
    }
    return out.sort((a, b) => a.time - b.time);
  }
}

/*
 * The part of a segment its events are read from.
 */
interface IEventSegment {
  /*
   * Its name, for a refusal.
   */
  name: IAutoMovieMotionHumanSegment["name"];

  /*
   * Film seconds it starts.
   */
  offset: IAutoMovieMotionHumanSegment["offset"];

  /*
   * Its prepared motion's events and end.
   */
  motion: Pick<IAutoMovieMotionHumanSegment["motion"], "events" | "end">;
}
/*
 * A performance's segments, all an event reader reads.
 */
interface IEventPerformance {
  /*
   * A subject's segments in order.
   */
  segments(subject: string): readonly IEventSegment[];
}

/*
 * The record of `IEntryBest`'s site.
 */
type IEntryBest = { gap: number; time: number };

/*
 * The record of `IEntryOther`'s site.
 */
type IEntryOther = { subject: string; body: IAutoMovieMotionHumanBody };

/*
 * The record of `IPlaceResult`'s site.
 */
type IPlaceResult = { point: IAutoMovieVector3; normal: IAutoMovieVector3 };

/*
 * Surface points of a collider shape in its own frame: a hull's vertices, a
 * box's corners, and the six axis ends of a sphere or of each end and the
 * middle of a capsule.
 */
function skin(shape: IAutoMoviePhysicalShape): IAutoMovieVector3[] {
  if (shape.kind === "hull") return shape.points;
  if (shape.kind === "box") {
    const h: IAutoMovieVector3 = shape.halfExtents;
    return [-1, 1].flatMap((x: number): IAutoMovieVector3[] =>
      [-1, 1].flatMap((y: number): IAutoMovieVector3[] =>
        [-1, 1].map(
          (z: number): IAutoMovieVector3 => ({
            x: x * h.x,
            y: y * h.y,
            z: z * h.z,
          }),
        ),
      ),
    );
  }
  const r: number = shape.radius;
  const half: number = shape.kind === "capsule" ? shape.halfLength : 0;
  const rings: number[] = half === 0 ? [0] : [-half, 0, half];
  return [
    { x: 0, y: half + r, z: 0 },
    { x: 0, y: -half - r, z: 0 },
    ...rings.flatMap((y: number): IAutoMovieVector3[] => [
      { x: r, y, z: 0 },
      { x: -r, y, z: 0 },
      { x: 0, y, z: r },
      { x: 0, y, z: -r },
    ]),
  ];
}
