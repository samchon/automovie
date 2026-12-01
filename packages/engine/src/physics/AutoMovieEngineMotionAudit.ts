import type {
  IAutoMovieMeasurePhysicalMotionConstraint,
  IAutoMovieMotionAudit,
  IAutoMovieMotionGeometry,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import {
  AutoMovieEnginePhysicalGeometry,
} from "./AutoMovieEnginePhysicalGeometry";
import {
  measurePhysicalMotionConstraint,
} from "./internal/measurePhysicalMotionConstraint";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";

/**
 * Reusable finite-sample motion audit over the exact consumer state. Callers
 * provide per-body limits and allowed contact pairs; no actor name, species,
 * screenplay second, knee threshold or hand-picked radius lives here.
 */
export namespace AutoMovieEngineMotionAudit {
  /** Refuse a sampled frame that is off-clock or lacks a valid carrier. */
  export function admitFrame(
    frame: IAutoMoviePhysicalFrame,
    bodies: readonly IAutoMovieMotionAudit.IBody[],
    seconds: number,
  ): void {
    /*
     * Refuse consumer frames off the sampled clock, missing a carrier, or with a
     * rotation off unit length before geometry, speed and angular comparisons.
     */
    if (
      Math.abs(frame.seconds - seconds) >
      64 * Number.EPSILON * Math.max(1, Math.abs(seconds))
    )
      throw new Error("Invalid motion audit sampled clock");
    for (const body of bodies)
      for (const bone of [
        ...AutoMovieEngineMotionAudit.geometry(body).segments.map(
          (segment: IAutoMovieMotionGeometry["segments"][number]): string =>
            segment.bone,
        ),
        ...(AutoMovieEngineMotionAudit.geometry(body).witnesses ?? []),
      ]) {
        const state: IAutoMoviePhysicalSegmentState | undefined =
          frame.bodies[body.id]?.[bone];
        if (
          state === undefined ||
          Math.abs(
            Math.hypot(
              state.rotation.x,
              state.rotation.y,
              state.rotation.z,
              state.rotation.w,
            ) - 1,
          ) > 1e-5
        )
          throw new Error(
            "Invalid motion audit sampled state: " + body.id + "/" + bone,
          );
      }
  }
  /**
   * Sample all bodies, support windows, speeds, floor clearances and pair
   * contacts.
   */
  export async function run(
    input: IAutoMovieMotionAudit.IInput,
  ): IAutoMovieMeasurePhysicalMotionConstraint.IRunResult {
    AutoMovieEngineMotionAudit.admitAudit(input);
    const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
      await AutoMovieEnginePhysicalGeometry.prepare();
    const findings: IAutoMovieMotionAudit.IFinding[] = [];
    let previous: IAutoMoviePhysicalFrame | undefined;
    const count: number = Math.ceil((input.end - input.start) * input.rate);
    for (let index: number = 0; index <= count; index++) {
      const seconds: number = Math.min(
        input.end,
        input.start + index / input.rate,
      );
      const frame: IAutoMoviePhysicalFrame = input.sample(seconds);
      AutoMovieEngineMotionAudit.admitFrame(frame, input.bodies, seconds);
      for (const body of input.bodies) {
        for (const joint of AutoMovieEngineMotionAudit.geometry(body).joints) {
          const parent: IAutoMoviePhysicalSegmentState | undefined =
            frame.bodies[body.id]?.[joint.parent];
          const child: IAutoMoviePhysicalSegmentState | undefined =
            frame.bodies[body.id]?.[joint.child];
          if (!parent || !child)
            throw new Error(
              `Motion audit missing joint: ${body.id}/${joint.id}`,
            );
          for (const coordinate of AutoMovieEnginePhysics.measurePhysicalJointLimits(
            joint,
            parent,
            child,
          ))
            if (coordinate.violation > body.jointTolerance)
              findings.push({
                seconds,
                body: body.id,
                label: `${joint.id}/${coordinate.axis}`,
                kind: "joint",
                actual: coordinate.violation,
                limit: body.jointTolerance,
              });
        }
      }
      const colliders: IRunCollider[] = [];
      for (const body of input.bodies)
        for (const constraint of body.constraints ?? []) {
          if (
            seconds < constraint.start ||
            seconds > constraint.end ||
            constraint.enabled?.(seconds) === false
          )
            continue;
          const value: number = AutoMovieEnginePhysics.measurePhysicalMotionConstraint(
            constraint,
            frame.bodies[body.id] ?? {},
            seconds,
          );
          if (value < (constraint.minimum ?? -Infinity))
            findings.push({
              seconds,
              body: body.id,
              label: constraint.label,
              kind: constraint.kind,
              actual: value,
              limit: constraint.minimum!,
            });
          if (value > (constraint.maximum ?? Infinity))
            findings.push({
              seconds,
              body: body.id,
              label: constraint.label,
              kind: constraint.kind,
              actual: value,
              limit: constraint.maximum!,
            });
        }
      for (const body of input.bodies)
        for (const segment of AutoMovieEngineMotionAudit.geometry(body).segments) {
          const state: IAutoMoviePhysicalSegmentState | undefined =
            frame.bodies[body.id]?.[segment.bone];
          if (!state)
            throw new Error(
              `Motion audit missing ${body.id}/${segment.bone} at ${seconds}`,
            );
          const before: IAutoMoviePhysicalSegmentState | undefined =
            previous?.bodies[body.id]?.[segment.bone];
          const limit: number | undefined = body.speeds[segment.bone];
          if (before && limit !== undefined && seconds > previous!.seconds) {
            const speed: number =
              AutoMovieEngineVector3.length(
                AutoMovieEngineVector3.subtract(
                  state.position,
                  before.position,
                ),
              ) /
              (seconds - previous!.seconds);
            if (speed > limit)
              findings.push({
                seconds,
                body: body.id,
                label: segment.bone,
                kind: "speed",
                actual: speed,
                limit,
              });
          }
          for (const support of body.supports)
            if (
              support.bone === segment.bone &&
              seconds >= support.start &&
              seconds <= support.end
            ) {
              const error: number = AutoMovieEngineVector3.length(
                AutoMovieEngineVector3.subtract(state.position, support.point),
              );
              if (error > support.tolerance)
                findings.push({
                  seconds,
                  body: body.id,
                  label: segment.bone,
                  kind: "support",
                  actual: error,
                  limit: support.tolerance,
                });
            }
          for (const shape of segment.shapes) {
            const collider: IAutoMoviePreparePhysicalGeometry.ICollider = {
              body: body.id,
              bone: segment.bone,
              shape,
              pose: state,
            };
            const material: IAutoMovieMotionGeometry["materials"][number] =
              AutoMovieEngineMotionAudit.geometry(body).materials.find(
                (
                  material: IAutoMovieMotionGeometry["materials"][number],
                ): boolean => material.id === shape.material,
              )!;
            const compression: number =
              body.accountForCompression && material.compliance > 0
                ? (material.maximumCompression ?? 0)
                : 0;
            const penetration: number =
              input.floor - geometry.minimumY(collider) - compression;
            if (penetration > body.floorTolerance)
              findings.push({
                seconds,
                body: body.id,
                label: `${segment.bone}/${shape.id}`,
                kind: "floor",
                actual: penetration,
                limit: body.floorTolerance,
              });
            colliders.push({ collider, owner: body, compression });
          }
        }
      for (let i: number = 0; i < colliders.length; i++)
        for (let j: number = i + 1; j < colliders.length; j++) {
          const a: (typeof colliders)[number] = colliders[i]!;
          const b: (typeof colliders)[number] = colliders[j]!;
          if (
            a.owner.id === b.owner.id ||
            input.allowed(
              a.owner.id,
              a.collider.bone,
              b.owner.id,
              b.collider.bone,
              seconds,
            )
          )
            continue;
          const receipt: ReturnType<
            IAutoMoviePreparePhysicalGeometry.IQueries["contact"]
          > = geometry.contact(a.collider, b.collider, seconds);
          const limit: number = Math.min(
            a.owner.overlapTolerance,
            b.owner.overlapTolerance,
          );
          if (
            receipt &&
            -receipt.separation - a.compression - b.compression > limit
          )
            findings.push({
              seconds,
              body: a.owner.id,
              label: `${a.collider.bone}/${b.owner.id}/${b.collider.bone}`,
              kind: "overlap",
              actual: -receipt.separation - a.compression - b.compression,
              limit,
            });
        }
      previous = frame;
    }
    return { samples: count + 1, findings };
  }

  /**
   * Resolve the already admitted exclusive description; a physical profile
   * structurally supplies the same collision and joint facts.
   */
  export function geometry(
    body: IAutoMovieMotionAudit.IBody,
  ): IAutoMovieMotionGeometry {
    /*
     * Resolve the already admitted exclusive description; a physical profile
     * structurally supplies the same collision and joint facts. The body types keep
     * `profile` and `geometry` exclusive, so the supplied member selects the
     * description whether or not the body is tagged.
     */
    return body.profile !== undefined ? body.profile : body.geometry;
  }

  /**
   * Invalid promises cannot produce a successful sampled audit by making
   * comparisons false: intervals, limits, references and witnesses are admitted
   * before any sample is read.
   */
  export function admitAudit(
    input: IAutoMovieMotionAudit.IInput,
  ): void {
    /*
     * Invalid promises cannot produce a successful sampled audit by making
     * comparisons false: intervals, limits, references and witnesses are admitted
     * before any sample is read.
     */
    if (input.end < input.start || input.rate <= 0)
      throw new Error("Invalid motion audit sampling interval or population");
    const ids: Set<string> = new Set();
    for (const body of input.bodies) {
      const geometry: IAutoMovieMotionGeometry = AutoMovieEngineMotionAudit.geometry(body);
      if (
        !body.id.trim() ||
        ids.has(body.id) ||
        (body.profile !== undefined &&
          AutoMovieEnginePhysics.validatePhysicalProfile(body.profile).length > 0) ||
        body.jointTolerance < 0 ||
        body.floorTolerance < 0 ||
        body.overlapTolerance < 0
      )
        throw new Error("Invalid motion audit body or acceptance limits");
      ids.add(body.id);
      if (body.geometry !== undefined) AutoMovieEnginePhysics.admitMotionGeometry(body.geometry);
      const carriers: Set<string> = new Set(
        geometry.segments.map(
          (segment: IAutoMovieMotionGeometry["segments"][number]): string =>
            segment.bone,
        ),
      );
      const bones: Set<string> = new Set(carriers);
      for (const witness of geometry.witnesses ?? []) bones.add(witness);
      for (const [bone, limit] of Object.entries(body.speeds))
        if (!carriers.has(bone) || limit < 0)
          throw new Error("Invalid motion audit speed limit");
      for (const support of body.supports)
        if (
          !carriers.has(support.bone) ||
          support.end < support.start ||
          support.tolerance < 0
        )
          throw new Error("Invalid motion audit support promise");
      for (const constraint of body.constraints ?? []) {
        if (
          !constraint.label.trim() ||
          constraint.end < constraint.start ||
          (constraint.minimum === undefined &&
            constraint.maximum === undefined) ||
          (constraint.minimum ?? -Infinity) > (constraint.maximum ?? Infinity)
        )
          throw new Error("Invalid motion audit constraint");
        const anchors: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor[] =
          constraint.kind === "goal"
            ? [constraint.point]
            : constraint.kind === "distance"
              ? [constraint.from, constraint.to]
              : [constraint.from, constraint.pivot, constraint.to];
        for (const input of anchors) {
          const anchor: measurePhysicalMotionConstraint.IAnchor =
            measurePhysicalMotionConstraint.anchor(input);
          if (!bones.has(anchor.bone))
            throw new Error("Invalid motion audit point witness");
          if (
            anchor.type === "ray" &&
            (!bones.has(anchor.ray.from) ||
              anchor.ray.from === anchor.bone ||
              anchor.ray.distance < 0)
          )
            throw new Error("Invalid motion audit ray witness");
          if (
            anchor.type === "blend" &&
            (!bones.has(anchor.blend.other) ||
              anchor.blend.weight < 0 ||
              anchor.blend.weight > 1)
          )
            throw new Error("Invalid motion audit blended witness");
        }
      }
    }
  }

  interface IRunCollider {
    collider: IAutoMoviePreparePhysicalGeometry.ICollider;
    owner: IAutoMovieMotionAudit.IBody;
    compression: number;
  }
}
