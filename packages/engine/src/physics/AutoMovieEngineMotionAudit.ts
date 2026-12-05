import type {
  IAutoMovieMeasurePhysicalMotionConstraint,
  IAutoMovieMotionAudit,
  IAutoMovieMotionGeometry,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalGeometry } from "./AutoMovieEnginePhysicalGeometry";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import { preparePhysicalGeometryContact } from "../internal/physical-geometry/preparePhysicalGeometryContact";
import { preparePhysicalGeometryShape } from "../internal/physical-geometry/preparePhysicalGeometryShape";
import type { ITaggedPhysicalMotionAnchor } from "../internal/physical-motion-measurement/ITaggedPhysicalMotionAnchor";
import { tagPhysicalMotionAnchor } from "../internal/physical-motion-measurement/tagPhysicalMotionAnchor";

/**
 * Reusable finite-sample motion audit over the exact consumer state. Callers
 * provide per-body limits and allowed contact pairs; no actor name, species,
 * screenplay second, knee threshold or hand-picked radius lives here.
 */
export namespace AutoMovieEngineMotionAudit {
  /**
   * Prepare the refusal of a sampled frame that is off-clock or lacks a valid
   * carrier of these bodies.
   */
  export function prepareAdmitFrame(
    bodies: readonly IAutoMovieMotionAudit.IBody[],
  ): (frame: IAutoMoviePhysicalFrame, t: number) => void {
    const carriers: readonly IAdmitFrameBody[] = bodies.map(
      (body): IAdmitFrameBody => {
        const geometry: IAutoMovieMotionGeometry =
          AutoMovieEngineMotionAudit.geometry(body);
        return {
          id: body.id,
          bones: [
            ...geometry.segments.map(
              (segment: IAutoMovieMotionGeometry["segments"][number]): string =>
                segment.bone,
            ),
            ...(geometry.witnesses ?? []),
          ],
        };
      },
    );
    /*
     * Refuse consumer frames off the sampled clock, missing a carrier, or with a
     * rotation off unit length before geometry, speed and angular comparisons.
     */
    return (frame: IAutoMoviePhysicalFrame, t: number): void => {
      if (
        Math.abs(frame.time - t) >
        64 * Number.EPSILON * Math.max(1, Math.abs(t))
      )
        throw new Error("Invalid motion audit sampled clock");
      for (const body of carriers) {
        const states: Record<string, IAutoMoviePhysicalSegmentState> | undefined =
          frame.bodies[body.id];
        for (const bone of body.bones) {
          const state: IAutoMoviePhysicalSegmentState | undefined =
            states?.[bone];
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
    };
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
    const admitFrame: (frame: IAutoMoviePhysicalFrame, t: number) => void =
      AutoMovieEngineMotionAudit.prepareAdmitFrame(input.bodies);
    const audited: readonly IRunBody[] = input.bodies.map(runBody);
    const pieces: readonly IRunPiece[] = audited.flatMap((body) =>
      body.segments.flatMap((segment) => segment.pieces),
    );
    const firstOwner: string | undefined = pieces[0]?.owner.id;
    const shapes = pieces.some(({ owner }) => owner.id !== firstOwner)
      ? pieces.map(({ owner, bone, shape }) =>
          preparePhysicalGeometryShape(
            geometry,
            {
              body: owner.id,
              bone,
              shape,
            },
          ),
        )
      : [];
    const pairs: readonly IRunPair[] = pieces.flatMap((a, i) =>
      pieces.flatMap((b, j): IRunPair[] =>
        j <= i || a.owner.id === b.owner.id
          ? []
          : [
              {
                i,
                j,
                a,
                b,
                contact: preparePhysicalGeometryContact(
                  geometry,
                  shapes[i]!,
                  shapes[j]!,
                ),
                limit: Math.min(
                  a.owner.overlapTolerance,
                  b.owner.overlapTolerance,
                ),
              },
            ],
      ),
    );
    const findings: IAutoMovieMotionAudit.IFinding[] = [];
    let previous: IAutoMoviePhysicalFrame | undefined;
    const count: number = Math.ceil((input.end - input.start) * input.rate);
    for (let index: number = 0; index <= count; index++) {
      const t: number = Math.min(input.end, input.start + index / input.rate);
      const frame: IAutoMoviePhysicalFrame = input.sample(t);
      admitFrame(frame, t);
      const states: readonly (
        | Record<string, IAutoMoviePhysicalSegmentState>
        | undefined
      )[] = audited.map(({ body }) => frame.bodies[body.id]);
      for (const [bodyIndex, { body, joints }] of audited.entries()) {
        for (const joint of joints) {
          const parent: IAutoMoviePhysicalSegmentState | undefined =
            states[bodyIndex]?.[joint.parent];
          const child: IAutoMoviePhysicalSegmentState | undefined =
            states[bodyIndex]?.[joint.child];
          if (!parent || !child)
            throw new Error(
              `Motion audit missing joint: ${body.id}/${joint.id}`,
            );
          for (const coordinate of joint.limits(parent, child))
            if (coordinate.violation > body.jointTolerance)
              findings.push({
                time: t,
                body: body.id,
                label: `${joint.id}/${coordinate.axis}`,
                kind: "joint",
                actual: coordinate.violation,
                limit: body.jointTolerance,
              });
        }
      }
      const poses: IAutoMovieRigidTransform[] = [];
      for (const [bodyIndex, { body, constraints }] of audited.entries())
        for (const { constraint, minimum, maximum, measure } of constraints) {
          if (
            t < constraint.start ||
            t >= constraint.end ||
            constraint.enabled?.(t) === false
          )
            continue;
          const value: number = measure(states[bodyIndex] ?? {}, t);
          if (value < minimum)
            findings.push({
              time: t,
              body: body.id,
              label: constraint.label,
              kind: constraint.kind,
              actual: value,
              limit: constraint.minimum!,
            });
          if (value > maximum)
            findings.push({
              time: t,
              body: body.id,
              label: constraint.label,
              kind: constraint.kind,
              actual: value,
              limit: constraint.maximum!,
            });
        }
      for (const [bodyIndex, { body, segments }] of audited.entries())
        for (const { segment, limit, supports, pieces } of segments) {
          const state: IAutoMoviePhysicalSegmentState | undefined =
            states[bodyIndex]?.[segment.bone];
          if (!state)
            throw new Error(
              `Motion audit missing ${body.id}/${segment.bone} at ${t}`,
            );
          const before: IAutoMoviePhysicalSegmentState | undefined =
            previous?.bodies[body.id]?.[segment.bone];
          if (before && limit !== undefined && t > previous!.time) {
            const speed: number =
              AutoMovieEngineVector3.length(
                AutoMovieEngineVector3.subtract(
                  state.position,
                  before.position,
                ),
              ) /
              (t - previous!.time);
            if (speed > limit)
              findings.push({
                time: t,
                body: body.id,
                label: segment.bone,
                kind: "speed",
                actual: speed,
                limit,
              });
          }
          for (const support of supports)
            if (t >= support.start && t < support.end) {
              const error: number = AutoMovieEngineVector3.length(
                AutoMovieEngineVector3.subtract(state.position, support.point),
              );
              if (error > support.tolerance)
                findings.push({
                  time: t,
                  body: body.id,
                  label: segment.bone,
                  kind: "support",
                  actual: error,
                  limit: support.tolerance,
                });
            }
          for (const { shape, compression, lowest } of pieces) {
            const penetration: number =
              input.floor - lowest(state) - compression;
            if (penetration > body.floorTolerance)
              findings.push({
                time: t,
                body: body.id,
                label: `${segment.bone}/${shape.id}`,
                kind: "floor",
                actual: penetration,
                limit: body.floorTolerance,
              });
            poses.push(state);
          }
        }
      for (const { i, j, a, b, limit, contact } of pairs) {
        if (input.allowed(a.owner.id, a.bone, b.owner.id, b.bone, t)) continue;
        const receipt: ReturnType<
          IAutoMoviePreparePhysicalGeometry.IQueries["contact"]
        > = contact(poses[i]!, poses[j]!, t);
        if (
          receipt &&
          -receipt.separation - a.compression - b.compression > limit
        )
          findings.push({
            time: t,
            body: a.owner.id,
            label: `${a.bone}/${b.owner.id}/${b.bone}`,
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
    for (const [index, body] of input.bodies.entries()) {
      const geometry: IAutoMovieMotionGeometry = AutoMovieEngineMotionAudit.geometry(
        body,
      );
      if (
        !body.id.trim() ||
        input.bodies
          .slice(0, index)
          .some((earlier): boolean => earlier.id === body.id) ||
        (body.profile !== undefined &&
          AutoMovieEnginePhysics.validatePhysicalProfile(body.profile).length > 0) ||
        body.jointTolerance < 0 ||
        body.floorTolerance < 0 ||
        body.overlapTolerance < 0
      )
        throw new Error("Invalid motion audit body or acceptance limits");

      if (body.geometry !== undefined) AutoMovieEnginePhysics.admitMotionGeometry(body.geometry);
      const carriers: string[] = geometry.segments.map(
        (segment: IAutoMovieMotionGeometry["segments"][number]): string =>
          segment.bone,
      );
      const bones: string[] = [...carriers, ...(geometry.witnesses ?? [])];
      for (const [bone, limit] of Object.entries(body.speeds))
        if (!carriers.includes(bone) || limit < 0)
          throw new Error("Invalid motion audit speed limit");
      for (const support of body.supports)
        if (
          !carriers.includes(support.bone) ||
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
          const anchor: ITaggedPhysicalMotionAnchor =
            tagPhysicalMotionAnchor(input);
          if (!bones.includes(anchor.bone))
            throw new Error("Invalid motion audit point witness");
          if (
            anchor.type === "ray" &&
            (!bones.includes(anchor.ray.from) ||
              anchor.ray.from === anchor.bone ||
              anchor.ray.distance < 0)
          )
            throw new Error("Invalid motion audit ray witness");
          if (
            anchor.type === "blend" &&
            (!bones.includes(anchor.blend.other) ||
              anchor.blend.weight < 0 ||
              anchor.blend.weight > 1)
          )
            throw new Error("Invalid motion audit blended witness");
        }
      }
    }
  }

  /*
   * What no sample changes of one audited body, each authored id read once.
   */
  function runBody(body: IAutoMovieMotionAudit.IBody): IRunBody {
    const { joints, segments, materials }: IAutoMovieMotionGeometry =
      AutoMovieEngineMotionAudit.geometry(body);
    return {
      body,
      joints: joints.map((joint): IRunJoint => ({
        id: joint.id,
        parent: joint.parent,
        child: joint.child,
        limits: AutoMovieEnginePhysics.prepareMeasurePhysicalJointLimits(joint),
      })),
      constraints: (body.constraints ?? []).map(
        (constraint): IRunConstraint => ({
          constraint,
          minimum: constraint.minimum ?? -Infinity,
          maximum: constraint.maximum ?? Infinity,
          measure:
            AutoMovieEnginePhysics.prepareMeasurePhysicalMotionConstraint(
              constraint,
            ),
        }),
      ),
      segments: segments.map((segment): IRunSegment => ({
        segment,
        limit: body.speeds[segment.bone],
        supports: body.supports.filter(
          (support): boolean => support.bone === segment.bone,
        ),
        pieces: segment.shapes.map((shape): IRunPiece => {
          const material: IAutoMovieMotionGeometry["materials"][number] =
            materials.find(
              (
                material: IAutoMovieMotionGeometry["materials"][number],
              ): boolean => material.id === shape.material,
            )!;
          return {
            owner: body,
            bone: segment.bone,
            shape,
            lowest: AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowest(shape),
            compression:
              body.accountForCompression && material.compliance > 0
                ? (material.maximumCompression ?? 0)
                : 0,
          };
        }),
      })),
    };
  }

  interface IAdmitFrameBody {
    id: string;
    bones: readonly string[];
  }

  interface IRunBody {
    body: IAutoMovieMotionAudit.IBody;
    joints: readonly IRunJoint[];
    constraints: readonly IRunConstraint[];
    segments: readonly IRunSegment[];
  }

  interface IRunJoint {
    id: string;
    parent: string;
    child: string;
    limits: ReturnType<
      typeof AutoMovieEnginePhysics.prepareMeasurePhysicalJointLimits
    >;
  }

  interface IRunConstraint {
    constraint: IAutoMovieMeasurePhysicalMotionConstraint.IConstraint;
    minimum: number;
    maximum: number;
    measure: ReturnType<
      typeof AutoMovieEnginePhysics.prepareMeasurePhysicalMotionConstraint
    >;
  }

  interface IRunSegment {
    segment: IAutoMovieMotionGeometry["segments"][number];
    limit: number | undefined;
    supports: readonly IAutoMovieMotionAudit.IPolicySupport[];
    pieces: readonly IRunPiece[];
  }

  interface IRunPiece {
    owner: IAutoMovieMotionAudit.IBody;
    bone: string;
    shape: IAutoMovieMotionGeometry["segments"][number]["shapes"][number];
    lowest: (pose: IAutoMovieRigidTransform) => number;
    compression: number;
  }

  interface IRunPair {
    i: number;
    j: number;
    a: IRunPiece;
    b: IRunPiece;
    contact: ReturnType<typeof preparePhysicalGeometryContact>;
    limit: number;
  }
}
