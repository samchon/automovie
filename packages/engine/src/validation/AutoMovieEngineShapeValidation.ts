import {
  AutoMovieHumanoidBone,
  IAutoMovieBody,
  IAutoMovieCapsuleProxy,
  IAutoMovieValidation,
  IAutoMovieVector3,
  IAutoMovieBone,
} from "@automovie/interface";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshTopologyValidationProps,
  IAutoMovieValidateSelfIntersection,
  IAutoMovieViolationAppendRangeSink,
  IAutoMovieViolationAppendSink,
  IAutoMovieViolationCollector,
  IAutoMovieSkeletonTopology,
  IAutoMovieResolvedBone,
  IAutoMovieCapsuleProxyPair,
} from "@automovie/interface";
import { appendMeshTopology } from "./internal/appendMeshTopology";
import { AutoMovieEngineViolationCollector } from "./AutoMovieEngineViolationCollector";
import {
  indexSkeletonTopologyKinematics,
} from "../kinematics/internal/indexSkeletonTopologyKinematics";
import { closestSegmentDistanceSquared } from "../math/internal/closestSegmentDistanceSquared";
import {
  roundToThousandthsMath,
} from "../math/internal/roundToThousandthsMath";
import {
  resolvePoseKinematics,
} from "../kinematics/internal/resolvePoseKinematics";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";
import { admitMotionSampleRate } from "./internal/admitMotionSampleRate";
import { AutoMovieEngineKinematics } from "../kinematics";
import { toValidation } from "./internal/toValidation";
import { DEFAULT_SAMPLE_RATE } from "./internal/DEFAULT_SAMPLE_RATE";
import type { ISegment } from "./internal/ISegment";
import { endpoint } from "./internal/endpoint";
import { resolveCapsule } from "./internal/resolveCapsule";
import { validateBufferLength } from "./internal/validateBufferLength";
import { validateMeshSkin } from "./internal/validateMeshSkin";
import { validateMeshTargets } from "./internal/validateMeshTargets";
import { validateTupleBuffer } from "./internal/validateTupleBuffer";

/** Validate meshes, bodies, capsules and self-intersection. */
export namespace AutoMovieEngineShapeValidation {
  /**
   * Admit tuple/cardinality buffers, dense numeric elements, vertex references,
   * skin bindings, morph targets and their drivers, and shared welded
   * topology.
   */
  export function validateMesh(
    mesh: IAutoMovieMesh,
    path: string,
    boneNames: ReadonlySet<string>,
    collector: IAutoMovieViolationAppendRangeSink,
  ): void {
    validateTupleBuffer(mesh.positions, 3, `${path}.positions`, collector);
    // An empty buffer is a multiple of 3, so validateTupleBuffer accepts it; a
    // mesh with no vertices is degenerate geometry (empty GLB export, empty
    // collision proxy) and belongs in the correction round, not at render time,
    // the mesh mirror of a primitive's strictly-positive extents.
    if (mesh.positions.length === 0)
      collector.push(
        "type",
        `${path}.positions`,
        "a mesh must contain at least one vertex",
        mesh.positions.length,
      );
    const vertexCount: number = mesh.positions.length / 3;

    if (mesh.normals !== null) {
      validateTupleBuffer(mesh.normals, 3, `${path}.normals`, collector);
      validateBufferLength(
        mesh.normals,
        vertexCount * 3,
        `${path}.normals`,
        "normals must contain one xyz triple per position vertex",
        collector,
      );
    }

    if (mesh.uvs !== null) {
      validateTupleBuffer(mesh.uvs, 2, `${path}.uvs`, collector);
      validateBufferLength(
        mesh.uvs,
        vertexCount * 2,
        `${path}.uvs`,
        "uvs must contain one uv pair per position vertex",
        collector,
      );
    }

    if (mesh.colors !== undefined) {
      validateTupleBuffer(mesh.colors, 3, `${path}.colors`, collector);
      validateBufferLength(
        mesh.colors,
        vertexCount * 3,
        `${path}.colors`,
        "colors must contain one linear RGB triple per position vertex",
        collector,
      );
      mesh.colors.forEach((value: number, index: number): void => {
        if (value < 0 || value > 1)
          collector.push(
            "range",
            `${path}.colors[${index}]`,
            "vertex colour components must be in [0, 1]",
            value,
          );
      });
    }

    if (mesh.reliefWeights !== undefined) {
      validateBufferLength(
        mesh.reliefWeights,
        vertexCount,
        `${path}.reliefWeights`,
        "reliefWeights must contain one factor per position vertex",
        collector,
      );
      for (let index: number = 0; index < mesh.reliefWeights.length; ++index) {
        const value: number = mesh.reliefWeights[index]!;
        if (value < 0)
          collector.push(
            "range",
            `${path}.reliefWeights[${index}]`,
            "relief weights must be nonnegative",
            value,
          );
      }
    }

    if (mesh.indices !== null) {
      validateTupleBuffer(mesh.indices, 3, `${path}.indices`, collector);
      for (let i: number = 0; i < mesh.indices.length; ++i) {
        const index: number = mesh.indices[i]!;
        const valid: boolean = index >= 0 && index < vertexCount;
        if (!valid)
          collector.push(
            "range",
            `${path}.indices[${i}]`,
            `index must be an integer vertex reference in [0, ${vertexCount - 1}], but was ${index}`,
            index,
          );
      }
    }

    if (mesh.skin !== null)
      validateMeshSkin(
        mesh.skin,
        vertexCount,
        `${path}.skin`,
        boneNames,
        collector,
      );

    if (mesh.targets !== undefined)
      validateMeshTargets(
        mesh.targets,
        vertexCount,
        `${path}.targets`,
        boneNames,
        collector,
      );

    // Tier-5 topology (#1183): 2-manifold + consistent winding over the welded
    // surface. Self-guards on the buffers this function already reports, so it
    // never reads a malformed index. Watertightness is not demanded here: an
    // open mesh (plane, decal) is a valid model geometry.
    appendMeshTopology(mesh, path, collector, false);
  }

  /**
   * Run shared welded topology checks with caller-selected closedness policy
   * and return canonical validation.
   */
  export function validateMeshTopology(
    props: IAutoMovieMeshTopologyValidationProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
    appendMeshTopology(
      props.mesh,
      props.path ?? "$input",
      collector,
      props.expectClosed ?? false,
    );
    return collector.toValidation();
  }

  /**
   * Require positive mass, declared restitution in inclusive [0,1], optional
   * static and kinetic friction, optional center-of-mass coordinates and the
   * declared drag and contact ranges, a round body's gyration no more than a
   * thin shell's 2/3, all its mass at its radius. A missing restitution remains
   * unknown and does not invalidate kinematic model construction.
   */
  export function validateBody(
    body: IAutoMovieBody,
    path: string,
    collector: IAutoMovieViolationAppendRangeSink,
  ): void {
    if (body.mass <= 0)
      collector.push(
        "range",
        `${path}.mass`,
        `mass must be > 0, but was ${body.mass}`,
        body.mass,
      );
    if (body.friction !== undefined)
      collector.range(`${path}.friction`, body.friction, 0, 1, "friction");
    if (body.kineticFriction !== undefined) {
      collector.range(
        `${path}.kineticFriction`,
        body.kineticFriction,
        0,
        1,
        "kinetic friction",
      );
      if (body.friction === undefined)
        collector.push(
          "type",
          `${path}.friction`,
          "kineticFriction needs the static friction it may not exceed, but friction was absent",
          body.friction,
        );
      else if (body.kineticFriction > body.friction)
        collector.push(
          "range",
          `${path}.kineticFriction`,
          `kineticFriction must not exceed the static friction ${body.friction}, but was ${body.kineticFriction}`,
          body.kineticFriction,
        );
    }
    if (body.restitution !== undefined)
      collector.range(
        `${path}.restitution`,
        body.restitution,
        0,
        1,
        "restitution",
      );
    if (body.drag !== undefined)
      for (const field of ["coefficient", "area"] as const)
        if (body.drag[field] <= 0)
          collector.push(
            "range",
            `${path}.drag.${field}`,
            `drag ${field} must be > 0, but was ${body.drag[field]}`,
            body.drag[field],
          );
    if (body.contact?.embed !== undefined && body.contact.embed < 0)
      collector.push(
        "range",
        `${path}.contact.embed`,
        `contact embed must be a depth >= 0, but was ${body.contact.embed}`,
        body.contact.embed,
      );
    if (body.contact?.rolling !== undefined)
      collector.range(
        `${path}.contact.rolling`,
        body.contact.rolling,
        0,
        1,
        "rolling resistance",
      );
    if (body.contact?.fracture !== undefined && body.contact.fracture <= 0)
      collector.push(
        "range",
        `${path}.contact.fracture`,
        `contact fracture must be an energy > 0, but was ${body.contact.fracture}`,
        body.contact.fracture,
      );
    if (
      body.contact?.gyration !== undefined &&
      (body.contact.gyration <= 0 || body.contact.gyration > 2 / 3)
    )
      collector.push(
        "range",
        `${path}.contact.gyration`,
        `contact gyration must be > 0 and no more than a thin shell's 2/3, but was ${body.contact.gyration}`,
        body.contact.gyration,
      );
    if (body.contact?.passLoss !== undefined)
      collector.range(
        `${path}.contact.passLoss`,
        body.contact.passLoss,
        0,
        1,
        "pass loss",
      );
    if (body.contact?.glance !== undefined)
      collector.range(
        `${path}.contact.glance`,
        body.contact.glance,
        0,
        90,
        "glance angle",
      );
  }

  /**
   * Require distinct skeleton endpoints that are declared and FK-reachable,
   * plus positive radius.
   */
  export function validateCapsule(
    capsule: IAutoMovieCapsuleProxy,
    path: string,
    skeletonBones: ReadonlySet<AutoMovieHumanoidBone>,
    reachableBones: ReadonlySet<AutoMovieHumanoidBone>,
    collector: IAutoMovieViolationAppendSink,
  ): boolean {
    let valid: boolean = true;
    function endpoint(bone: AutoMovieHumanoidBone, at: string): void {
      if (!skeletonBones.has(bone)) {
        valid = false;
        collector.push(
          "type",
          `${path}.${at}`,
          `capsule endpoint "${bone}" must exist in the target skeleton`,
          bone,
        );
      } else if (!reachableBones.has(bone)) {
        valid = false;
        collector.push(
          "type",
          `${path}.${at}`,
          `capsule endpoint "${bone}" is declared but not reachable from a root bone via forward kinematics`,
          bone,
        );
      }
    }
    endpoint(capsule.from, "from");
    endpoint(capsule.to, "to");
    if (capsule.from === capsule.to) {
      valid = false;
      collector.push(
        "type",
        path,
        "capsule endpoints must be two distinct bones",
        { from: capsule.from, to: capsule.to },
      );
    }
    if (capsule.radius <= 0) {
      valid = false;
      collector.push(
        "range",
        `${path}.radius`,
        `capsule radius must be > 0, but was ${capsule.radius}`,
        capsule.radius,
      );
    }
    return valid;
  }

  /**
   * Sample valid capsule pairs through FK and warn when segment distance is
   * less than summed radii. A nonpositive rate yields a range finding before
   * the pose sweep.
   */
  export function validateSelfIntersection(
    props: IAutoMovieValidateSelfIntersection.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const suppressed: boolean = props.physicsIntent !== undefined;
    const sampleRate: number =
      props.sampleRate === undefined ? DEFAULT_SAMPLE_RATE : props.sampleRate;
    const path: string = props.path ?? "$input";
    const skeletonBones: Set<AutoMovieHumanoidBone> = new Set(
      props.skeleton.bones.map(
        (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
      ),
    );

    if (!admitMotionSampleRate(collector, path, sampleRate))
      return collector.toValidation();

    const topology: IAutoMovieSkeletonTopology = indexSkeletonTopologyKinematics(
      props.skeleton,
    );
    const reachableBones: Set<AutoMovieHumanoidBone> = AutoMovieEngineKinematics.reachableBoneNames(
      props.skeleton,
      topology,
    );

    props.pairs.forEach(
      (pair: IAutoMovieCapsuleProxyPair, pairIndex: number): void => {
        const pp: string = `${path}.pairs[${pairIndex}]`;
        const firstValid: boolean = validateCapsule(
          pair.first,
          `${pp}.first`,
          skeletonBones,
          reachableBones,
          collector,
        );
        const secondValid: boolean = validateCapsule(
          pair.second,
          `${pp}.second`,
          skeletonBones,
          reachableBones,
          collector,
        );
        if (firstValid && secondValid) {
          AutoMovieEngineMotionSampling.sampleTimes(props.motion.duration, sampleRate).forEach(
            (time: number, sampleIndex: number): void => {
              const resolved: Map<AutoMovieHumanoidBone, IAutoMovieVector3> =
                new Map(
                  AutoMovieEngineKinematics.resolvePose(
                    AutoMovieEngineMotionSampling.samplePose(props.motion, time),
                    props.skeleton,
                    props.jointAxes,
                    props.restFrames,
                    topology,
                  ).map(
                    (
                      bone: IAutoMovieResolvedBone,
                    ): [AutoMovieHumanoidBone, IAutoMovieVector3] => [
                      bone.bone,
                      bone.worldPosition,
                    ],
                  ),
                );
              const first: ISegment = resolveCapsule(
                pair.first,
                resolved,
              );
              const second: ISegment = resolveCapsule(
                pair.second,
                resolved,
              );
              const squared: number = closestSegmentDistanceSquared(
                first.from,
                first.to,
                second.from,
                second.to,
              );
              const minimum: number = pair.first.radius + pair.second.radius;
              if (squared < minimum * minimum && !suppressed) {
                const distance: number = Math.sqrt(squared);
                collector.warn(
                  "physics",
                  `${pp}.samples[${sampleIndex}].distance`,
                  `capsule centerline distance must stay >= ${roundToThousandthsMath(minimum)}m at t=${roundToThousandthsMath(time)}s (body parts may legitimately near-contact in close choreography; mark physicsIntent if it is deliberate)`,
                  distance,
                  minimum - distance,
                );
              }
            },
          );
        }
      },
    );

    return collector.toValidation();
  }
}
