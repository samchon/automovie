import type {
  AutoMovieHumanJointName,
  IAutoMovieModelProducts,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieRenderHumanPolygon } from "@automovie/render";
import * as THREE from "three";

import type {
  IHumanPolygonAlignmentReport,
  IHumanPolygonCompiled,
  IHumanPolygonPivotMismatch,
  IHumanPolygonResolvedJoint,
} from "./IHumanPolygonInspection";

/** Maximum acceptable geometric drift in metres (0.05 mm). */
export const HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M: number = 5e-5;

/**
 * Validate that the actual production polygon drawing (`drawing`), the shared
 * skeleton (`compiled.skeleton` + `joints`), and compiler-owned `polygonModules`
 * agree in bone count, pivot positions, bone lengths, vertex placements,
 * octagonal primitives and clay material style.
 */
export function validatePolygonSkeletonAlignment(
  subject: string,
  poseName: string,
  compiled: IHumanPolygonCompiled,
  joints: readonly IHumanPolygonResolvedJoint[],
  drawing: AutoMovieRenderHumanPolygon.IDrawing,
  pose?: IAutoMoviePose,
): IHumanPolygonAlignmentReport {
  const failures: string[] = [];
  const byName: Map<AutoMovieHumanJointName, IHumanPolygonResolvedJoint> = new Map(
    joints.map((joint) => [joint.bone, joint]),
  );

  // 1. Verify polygon primitives, ring count, part count and flat clay style.
  const ringModuleCount: number = compiled.rings.modules.length;
  const emittedPartCount: number = drawing.parts.size;
  if (emittedPartCount !== ringModuleCount) {
    failures.push(
      `Emitted polygon part count (${emittedPartCount}) differs from compiler ring module count (${ringModuleCount}).`,
    );
  }
  let allRingsOctagonal: boolean = true;
  for (const module of compiled.rings.modules) {
    if (!drawing.parts.has(module.bone)) {
      failures.push(`Missing emitted polygon part for ring module ${module.bone}.`);
    }
    for (const ring of module.rings) {
      if (ring.points.length !== 8) {
        allRingsOctagonal = false;
        failures.push(
          `Ring on ${module.bone} has ${ring.points.length} vertices instead of 8 (octagonal primitive style).`,
        );
      }
    }
  }

  let flatShadedClay: boolean = true;
  let totalVertices: number = 0;
  let totalTriangles: number = 0;
  for (const [bone, mesh] of drawing.parts) {
    const posAttr = mesh.geometry.getAttribute("position");
    const idxAttr = mesh.geometry.getIndex();
    if (posAttr === undefined || idxAttr === null) {
      failures.push(`Polygon part ${bone} is missing indexed geometry.`);
      continue;
    }
    totalVertices += posAttr.count;
    totalTriangles += idxAttr.count / 3;
    const mat: THREE.Material | THREE.Material[] = mesh.material;
    if (
      Array.isArray(mat) ||
      !(mat instanceof THREE.MeshStandardMaterial) ||
      !mat.flatShading
    ) {
      flatShadedClay = false;
      failures.push(`Polygon part ${bone} lost flat-shaded clay MeshStandardMaterial style.`);
    }
  }

  // 2. Verify EVERY shared-skeleton joint pivot matches its live Three.js
  // polygon bone group world position, and verify segment lengths are rigid.
  const pivotMismatches: IHumanPolygonPivotMismatch[] = [];
  let maxPivotErrorMetres: number = 0;
  let maxBoneLengthDriftMetres: number = 0;
  const boneLengths: Record<string, number> = {};
  const worldPos: THREE.Vector3 = new THREE.Vector3();

  for (const joint of joints) {
    const group: THREE.Group | undefined = drawing.bones.get(joint.bone);
    if (group === undefined) {
      failures.push(`Missing Three.js polygon bone group for shared joint ${joint.bone}.`);
      continue;
    }
    group.getWorldPosition(worldPos);
    const dx: number = worldPos.x - joint.position.x;
    const dy: number = worldPos.y - joint.position.y;
    const dz: number = worldPos.z - joint.position.z;
    const err: number = Math.hypot(dx, dy, dz);
    if (err > maxPivotErrorMetres) maxPivotErrorMetres = err;
    if (err > HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M) {
      pivotMismatches.push({
        bone: joint.bone,
        distanceMetres: err,
        skeletonPosition: joint.position,
        polygonPosition: { x: worldPos.x, y: worldPos.y, z: worldPos.z },
      });
      failures.push(
        `Pivot mismatch on ${joint.bone}: ${(err * 1000).toFixed(3)} mm.`,
      );
    }

    // Measure actual posed segment length to its direct child along the same
    // centerline (or to its terminal tip).
    const segmentEnd: IAutoMovieVector3 | null = resolveSegmentEnd(
      joint,
      compiled,
      byName,
    );
    if (segmentEnd !== null) {
      const actualLen: number = Math.hypot(
        segmentEnd.x - joint.position.x,
        segmentEnd.y - joint.position.y,
        segmentEnd.z - joint.position.z,
      );
      boneLengths[joint.bone] = actualLen;
      const drift: number = Math.abs(actualLen - joint.restLength);
      if (drift > maxBoneLengthDriftMetres) maxBoneLengthDriftMetres = drift;
      if (drift > HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M) {
        failures.push(
          `Bone length drift on ${joint.bone}: actual ${(actualLen * 1000).toFixed(3)} mm vs rest ${(joint.restLength * 1000).toFixed(3)} mm.`,
        );
      }
    }
  }

  // 3. Cross-check every emitted polygon part's world vertices against the
  // compiler's own `polygonModules` product for the same pose.
  const compilerModules: readonly IAutoMovieModelProducts.IPolygonModule[] =
    compiled.polygonModules(pose);
  const byModule: Map<string, IAutoMovieModelProducts.IPolygonModule> = new Map(
    compilerModules.map((mod) => [mod.bone, mod]),
  );
  let maxModuleVertexErrorMetres: number = 0;
  const v: THREE.Vector3 = new THREE.Vector3();
  for (const [bone, mesh] of drawing.parts) {
    const mod: IAutoMovieModelProducts.IPolygonModule | undefined = byModule.get(bone);
    if (mod === undefined) {
      failures.push(`Compiler polygonModules missing emitted part ${bone}.`);
      continue;
    }
    const posAttr = mesh.geometry.getAttribute("position");
    if (posAttr === undefined) continue;
    const modCount: number = mod.positions.length / 3;
    if (posAttr.count !== modCount) {
      failures.push(
        `Vertex count mismatch on ${bone}: drawing has ${posAttr.count}, compiler polygonModules has ${modCount}.`,
      );
      continue;
    }
    // Check every vertex of the drawn mesh against the nearest vertex of the
    // compiler's polygonModule (converted from Human frame to canonical frame
    // via (hx, hy, hz) -> (hz, hy, hx)) to stay robust to cap pole ordering
    // while catching any geometric displacement.
    for (let i: number = 0; i < posAttr.count; ++i) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
      let best: number = Infinity;
      const exactIdx: number = i * 3;
      const ex: number = mod.positions[exactIdx + 2]!;
      const ey: number = mod.positions[exactIdx + 1]!;
      const ez: number = mod.positions[exactIdx]!;
      best = Math.hypot(v.x - ex, v.y - ey, v.z - ez);
      if (best > HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M) {
        for (let j: number = 0; j < modCount; ++j) {
          const j3: number = j * 3;
          const d: number = Math.hypot(
            v.x - mod.positions[j3 + 2]!,
            v.y - mod.positions[j3 + 1]!,
            v.z - mod.positions[j3]!,
          );
          if (d < best) best = d;
        }
      }
      if (best > maxModuleVertexErrorMetres) maxModuleVertexErrorMetres = best;
      if (best > HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M) {
        failures.push(
          `Vertex ${i} on ${bone} diverges from compiler polygonModules by ${(best * 1000).toFixed(3)} mm.`,
        );
        break;
      }
    }
  }

  return {
    subject,
    poseName,
    sharedBoneCount: compiled.skeleton.bones.length,
    humanoidCarrierCount: compiled.humanoid.skeleton.bones.length,
    emittedPartCount,
    ringModuleCount,
    allRingsOctagonal,
    flatShadedClay,
    totalVertices,
    totalTriangles,
    maxPivotErrorMetres,
    maxBoneLengthDriftMetres,
    maxModuleVertexErrorMetres,
    pivotMismatches,
    boneLengths,
    failures,
  };
}

/** Find the posed world endpoint that defines `joint`'s rest segment length. */
function resolveSegmentEnd(
  joint: IHumanPolygonResolvedJoint,
  compiled: IHumanPolygonCompiled,
  byName: ReadonlyMap<AutoMovieHumanJointName, IHumanPolygonResolvedJoint>,
): IAutoMovieVector3 | null {
  if (joint.tip !== null) return joint.tip;
  for (const line of compiled.skeleton.centerlines) {
    for (let i: number = 0; i < line.stations.length; ++i) {
      const station = line.stations[i]!;
      if (!station.joints.includes(joint.bone)) continue;
      // Foot measures to the branch tip (footEnd), matching registeredPaths.ts.
      const targetIndex: number =
        joint.bone === "leftFoot" || joint.bone === "rightFoot"
          ? line.stations.length - 1
          : i + 1;
      const next = line.stations[targetIndex];
      if (!next) return null;
      if (next.joints.length > 0) {
        return byName.get(next.joints[0]!)?.position ?? null;
      }
      return null;
    }
  }
  return null;
}
