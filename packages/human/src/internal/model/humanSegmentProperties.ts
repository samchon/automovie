import {
  AutoMovieGeometryPhysics,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_JOINT_TABLE } from "./HUMAN_JOINT_TABLE";
import { humanFinding } from "./humanFinding";
import type { humanSegmentGeometry } from "./humanSegmentGeometry";

// Integrate each convex band once at unit density, as MuJoCo integrates a mesh, before
// applying the measured mass of its carrier.
/**
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the integration of a
 * mesh's mass
 */
export function humanSegmentProperties(
  geometry: Geometry,
): IAutoMovieResult<readonly ISolid[], Finding, null> {
  const errors: Finding[] = [];
  const solids: ISolid[] = [];
  const computed: Map<string, ISolid> = new Map();
  for (const { carrier, shapes } of geometry) {
    try {
      const mirrorBone: string | null = HUMAN_JOINT_TABLE.get(carrier.bone)?.mirror ?? null;
      const twin: ISolid | undefined =
        mirrorBone !== null && mirrorBone !== carrier.bone ? computed.get(mirrorBone) : undefined;
      if (twin !== undefined && areMirroredShapes(twin.shapes, shapes)) {
        const reflected: ISolid = {
          carrier,
          shapes,
          properties: mirrorMassProperties(twin.properties),
        };
        solids.push(reflected);
        computed.set(carrier.bone, reflected);
        continue;
      }
      const first: IAutoMoviePhysicalShape | undefined = shapes[0];
      if (shapes.length === 1 && first?.kind === "capsule") {
        const solid: AutoMovieGeometryPhysics.ICapsuleMass = AutoMovieGeometryPhysics.capsuleMass(
          first.radius,
          first.halfLength,
        );
        const made: ISolid = {
          carrier,
          shapes,
          properties: {
            mass: solid.volume,
            centerOfMass: first.transform.position,
            inertia: AutoMovieGeometryVector3.scale(solid.inertia, solid.volume),
            inertiaRotation: first.transform.rotation,
          },
        };
        solids.push(made);
        computed.set(carrier.bone, made);
        continue;
      }
      const parts: Part[] = shapes.map((shape): Part => {
        if (shape.kind !== "hull" || !shape.hull)
          throw new Error(`Missing ring hull for ${shape.id}.`);
        const solid = AutoMovieGeometryPhysics.hullFacesMass(shape.hull);
        // Detects degenerate or overflowing hull solid volume.
        if (solid.volume <= 0 || solid.volume === Infinity)
          throw new Error("Invalid volume.");
        return {
          mass: solid.volume, centerOfMass: solid.centerOfMass,
          inertia: AutoMovieGeometryVector3.scale(solid.inertia, solid.volume), inertiaRotation: solid.inertiaRotation,
        };
      });
      const properties = AutoMovieGeometryPhysics.combineMassProperties(parts);
      // Detects degenerate or overflowing combined segment volume.
      if (properties.mass <= 0 || properties.mass === Infinity)
        throw new Error("Invalid compound volume.");
      const made: ISolid = { carrier, shapes, properties };
      solids.push(made);
      computed.set(carrier.bone, made);
    } catch (error) {
      errors.push(
        humanFinding(
          "human.segmentProperties",
          "unsupported",
          ["observations"],
          `registered solids for ${carrier.bone}`,
          error instanceof Error ? error.message : "Invalid inertia.",
        ),
      );
    }
  }
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: solids };
}
type Part = IAutoMovieCombinePhysicalMassProperties.IPart;
type Geometry = Extract<ReturnType<typeof humanSegmentGeometry>, { success: true }>["value"];

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

type CarrierGeometry = Geometry[number];

interface ISolid extends CarrierGeometry {
  readonly properties: Part;
}

function mirrorVec(v: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: v.x === 0 ? 0 : -v.x, y: v.y, z: v.z };
}

function mirrorQuat(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return {
    x: q.x,
    y: q.y === 0 ? 0 : -q.y,
    z: q.z === 0 ? 0 : -q.z,
    w: q.w,
  };
}

/** Exact sagittal reflection `M = diag(-1, 1, 1)` of volume, centre and principal inertia axes. */
function mirrorMassProperties(part: Part): Part {
  return {
    mass: part.mass,
    centerOfMass: mirrorVec(part.centerOfMass),
    inertia: { x: part.inertia.x, y: part.inertia.y, z: part.inertia.z },
    inertiaRotation: mirrorQuat(part.inertiaRotation),
  };
}

function isXMirrorVec(a: IAutoMovieVector3, b: IAutoMovieVector3, eps: number = 0): boolean {
  return Math.abs(a.x + b.x) <= eps && Math.abs(a.y - b.y) <= eps && Math.abs(a.z - b.z) <= eps;
}

function isXMirrorQuat(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion, eps: number = 0): boolean {
  return (
    Math.abs(a.x - b.x) <= eps &&
    Math.abs(a.y + b.y) <= eps &&
    Math.abs(a.z + b.z) <= eps &&
    Math.abs(a.w - b.w) <= eps
  ) || (
    Math.abs(a.x + b.x) <= eps &&
    Math.abs(a.y - b.y) <= eps &&
    Math.abs(a.z - b.z) <= eps &&
    Math.abs(a.w + b.w) <= eps
  );
}

/** Whether two shape lists are sagittal X-mirrors within float64 rounding, guaranteeing identical mirrored inertia. */
function areMirroredShapes(
  first: readonly IAutoMoviePhysicalShape[],
  second: readonly IAutoMoviePhysicalShape[],
): boolean {
  if (first.length !== second.length) return false;
  const eps: number = 64 * Number.EPSILON;
  for (let i: number = 0; i < first.length; ++i) {
    const a: IAutoMoviePhysicalShape = first[i]!;
    const b: IAutoMoviePhysicalShape = second[i]!;
    if (
      a.kind !== b.kind ||
      !isXMirrorVec(a.transform.position, b.transform.position, eps) ||
      !isXMirrorQuat(a.transform.rotation, b.transform.rotation, eps)
    )
      return false;
    if (a.kind === "capsule") {
      const other = b as typeof a;
      if (Math.abs(a.radius - other.radius) > eps || Math.abs(a.halfLength - other.halfLength) > eps)
        return false;
    } else if (a.kind === "hull") {
      const other = b as typeof a;
      const fa = a.hull?.faces;
      const fb = other.hull?.faces;
      if (!fa || !fb || fa.length !== fb.length) return false;
      for (let f: number = 0; f < fa.length; ++f) {
        const faceA = fa[f]!;
        const faceB = fb[f]!;
        if (Math.abs(faceA.offset - faceB.offset) > eps || !isXMirrorVec(faceA.normal, faceB.normal, eps))
          return false;
        if (faceA.loop.length !== faceB.loop.length) return false;
        const n: number = faceA.loop.length;
        for (let k: number = 0; k < n; ++k)
          if (!isXMirrorVec(faceA.loop[k]!, faceB.loop[n - 1 - k]!, eps)) return false;
      }
    } else {
      return false;
    }
  }
  return true;
}
