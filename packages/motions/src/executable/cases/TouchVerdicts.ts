import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTouchEffectorPoint } from "../../compose/internal/humanTouchEffectorPoint";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import type { humanPolygonMan } from "../internal/humanPolygonMan";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { humanCollidersDistance } from "../../posture/internal/humanCollidersDistance";
import { humanCollidersDistanceToSegment } from "../../posture/internal/humanCollidersDistanceToSegment";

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
   * Parameter seconds: Film seconds.
   * Returns: The point and normal.
   */
  export function place(
    performance: IAutoMovieMotionHumanPerformance.IView,
    region: IRegion,
    seconds: number,
  ): IPlaceResult {
    const frame = region.body.surfaces.regions[region.region];
    const placed =
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
        frame,
        performance.bones(region.subject)(seconds)[
          AutoMovieEngineBoneIndex[frame.bone]
        ]!,
      );
    return { point: placed.point, normal: placed.normal };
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
   * Parameter seconds: Film seconds.
   * Returns: Metres.
   */
  export function miss(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    effector: IAutoMovieMotionHumanTouchEffector.IEffector,
    region: IRegion,
    standoff: number,
    seconds: number,
  ): number {
    const at = place(performance, region, seconds);
    const want: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      at.point,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.normalize(at.normal),
        standoff,
      ),
    );
    return AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        humanTouchEffectorPoint(
          body,
          performance.bones(subject)(seconds),
          side,
          effector,
        ),
        want,
      ),
    );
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
   * Parameter seconds: Film seconds.
   * Returns: Metres.
   */
  export function off(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    effector: IAutoMovieMotionHumanTouchEffector.IEffector,
    region: IRegion,
    standoff: number,
    seconds: number,
  ): number {
    const at = place(performance, region, seconds);
    return (
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(
          humanTouchEffectorPoint(
            body,
            performance.bones(subject)(seconds),
            side,
            effector,
          ),
          at.point,
        ),
        AutoMovieEngineVector3.normalize(at.normal),
      ) - standoff
    );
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
    measure: (seconds: number) => number,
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
   * Parameter from: Film seconds.
   * Parameter to: Film seconds.
   * Returns: The least gap, metres, and its second.
   */
  export function entry(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    other: IEntryOther,
    from: number,
    to: number,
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
    let best: IEntryBest = { gap: Infinity, at: from };
    for (let t: number = from; t <= to + 1e-9; t += 1 / 24) {
      const arm = performance.bones(subject)(t);
      const a: IAutoMovieVector3 =
        arm[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition;
      const b: IAutoMovieVector3 =
        arm[AutoMovieEngineBoneIndex[`${side}Hand`]]!.worldPosition;
      const bones: (IAutoMovieResolvedBone | undefined)[] = [
        ...performance.bones(other.subject)(t),
      ]
        .filter(
          ([bone]: [AutoMovieHumanoidBone, IAutoMovieResolvedBone]): boolean =>
            !own(bone),
        )
        .slice();
      let d: number = humanCollidersDistanceToSegment(
        other.body,
        bones,
        a,
        b,
      ).distance;
      for (const segment of HumanColliderPlacement(body, arm))
        if (segment.bone === `${side}LowerArm`)
          for (const shape of segment.shapes)
            for (const local of skin(shape)) {
              const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
                segment.pose.position,
                AutoMovieEngineQuaternion.rotateVector(
                  segment.pose.rotation,
                  AutoMovieEngineVector3.add(
                    shape.transform.position,
                    AutoMovieEngineQuaternion.rotateVector(
                      shape.transform.rotation,
                      local,
                    ),
                  ),
                ),
              );
              d = Math.min(
                d,
                humanCollidersDistance(other.body, bones, point).distance,
              );
            }
      if (d < best.gap) best = { gap: d, at: t };
    }
    return best;
  }

  /*
   * How many times an effector comes down on its region in a window: the local
   * minima of its miss on a 96 Hz grid that lie within a limit. The window's
   * first sample is where the effector already lies, not a coming down, and is
   * not counted.
   * Parameter measure: The miss at a film second, metres.
   * Parameter from: Film seconds.
   * Parameter to: Film seconds.
   * Parameter limit: Metres.
   * Returns: The count.
   */
  export function touches(
    measure: (seconds: number) => number,
    from: number,
    to: number,
    limit: number,
  ): number {
    const step: number = 1 / 96;
    const values: number[] = [];
    for (let t: number = from; t <= to + 1e-9; t += step)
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
      pose: (seconds: number): IAutoMoviePose =>
        performance.pose(subject)(seconds),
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
    const found = segment.plan.events.find((e) => e.name === name);
    if (found === undefined)
      throw new Error(`The action ${segment.name} has no event ${name}`);
    return segment.start + found.share * segment.plan.duration;
  }

  /*
   * The whole performance at a fixed step, with named instants in their order.
   * Parameter duration: Seconds.
   * Parameter step: Seconds.
   * Parameter named: Instants with their captions.
   * Returns: The drawn instants.
   */
  export function times(
    duration: number,
    step: number,
    named: [number, string][],
  ): IMotionCaptureCase.ITime[] {
    const out: IMotionCaptureCase.ITime[] = named.map(([seconds, label]) => ({
      seconds,
      label,
    }));
    const count: number = Math.ceil(duration / step - 1e-9);
    for (let i: number = 0; i <= count; i++) {
      const seconds: number = Math.min(duration, i * step);
      if (out.every((t) => Math.abs(t.seconds - seconds) > step / 4))
        out.push({ seconds, label: `${seconds.toFixed(2)} s` });
    }
    return out.sort((a, b) => a.seconds - b.seconds);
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
  start: IAutoMovieMotionHumanSegment["offset"];

  /*
   * Its plan's events and duration.
   */
  plan: Pick<IAutoMovieMotionHumanSegment["plan"], "events" | "duration">;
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
type IEntryBest = { gap: number; at: number };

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
