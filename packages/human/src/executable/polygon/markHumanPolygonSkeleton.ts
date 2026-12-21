import type {
  AutoMovieHumanJointName,
  IAutoMovieMark,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieRenderHumanPolygon } from "@automovie/render";
import * as THREE from "three";

import type {
  IHumanPolygonCompiled,
  IHumanPolygonResolvedJoint,
} from "./IHumanPolygonInspection";

/** All mark kinds offered by the Human polygon-man inspector scene. */
export const HUMAN_POLYGON_MARK_KINDS: readonly string[] = [
  "bone",
  "bone/tip",
  "joint",
  "polygon/pivot",
  "polygon/pivot-error",
  "polygon/section",
];

/** Pivot-mismatch threshold (metres) above which an anomaly mark is flagged. */
export const HUMAN_POLYGON_PIVOT_ERROR_THRESHOLD_M: number = 0.0005;

/**
 * Emit world-space inspection marks comparing the actual production polygon
 * drawing against the exact same resolved shared skeleton.
 *
 * Every coordinate is in canonical world metres (+X left, +Y up, +Z forward)
 * with `anchor: null`, matching the `AutoMovieHumanCanonicalBody.REFLECTION`
 * mount of `drawing.object`.
 */
export function markHumanPolygonSkeleton(
  subject: string,
  compiled: Pick<IHumanPolygonCompiled, "rings">,
  joints: readonly IHumanPolygonResolvedJoint[],
  drawing: AutoMovieRenderHumanPolygon.IDrawing,
): IAutoMovieMark[] {
  const byName: Map<AutoMovieHumanJointName, IHumanPolygonResolvedJoint> = new Map(
    joints.map((joint) => [joint.bone, joint]),
  );

  const boneSegments: number[] = [];
  const tipSegments: number[] = [];
  const jointPoints: number[] = [];
  const pivotPoints: number[] = [];
  const errorSegments: number[] = [];

  const worldPos: THREE.Vector3 = new THREE.Vector3();

  for (const joint of joints) {
    const p: IAutoMovieVector3 = joint.position;
    jointPoints.push(p.x, p.y, p.z);

    if (joint.parent !== null) {
      const parent: IHumanPolygonResolvedJoint | undefined = byName.get(joint.parent);
      if (parent !== undefined) {
        const a: IAutoMovieVector3 = parent.position;
        if (Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z) > 1e-9) {
          boneSegments.push(a.x, a.y, a.z, p.x, p.y, p.z);
        }
      }
    }

    if (joint.tip !== null) {
      const t: IAutoMovieVector3 = joint.tip;
      if (Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z) > 1e-9) {
        tipSegments.push(p.x, p.y, p.z, t.x, t.y, t.z);
      }
    }

    const group: THREE.Group | undefined = drawing.bones.get(joint.bone);
    if (group !== undefined) {
      group.getWorldPosition(worldPos);
      pivotPoints.push(worldPos.x, worldPos.y, worldPos.z);
      const err: number = Math.hypot(
        worldPos.x - p.x,
        worldPos.y - p.y,
        worldPos.z - p.z,
      );
      if (err > HUMAN_POLYGON_PIVOT_ERROR_THRESHOLD_M) {
        errorSegments.push(p.x, p.y, p.z, worldPos.x, worldPos.y, worldPos.z);
      }
    }
  }

  // Transform compiler ring sections through each emitted polygon part's actual
  // world matrix so octagonal rings can be inspected directly beside the bones.
  const sectionSegments: number[] = [];
  const aVec: THREE.Vector3 = new THREE.Vector3();
  const bVec: THREE.Vector3 = new THREE.Vector3();
  for (const module of compiled.rings.modules) {
    const part: THREE.Mesh | undefined = drawing.parts.get(module.bone);
    if (part === undefined) continue;
    const posAttr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined =
      part.geometry.getAttribute("position");
    if (posAttr === undefined) continue;
    let cursor: number = 0;
    for (const ring of module.rings) {
      const sides: number = ring.points.length;
      for (let i: number = 0; i < sides; ++i) {
        const ia: number = cursor + i;
        const ib: number = cursor + ((i + 1) % sides);
        if (ia >= posAttr.count || ib >= posAttr.count) continue;
        aVec.fromBufferAttribute(posAttr, ia).applyMatrix4(part.matrixWorld);
        bVec.fromBufferAttribute(posAttr, ib).applyMatrix4(part.matrixWorld);
        sectionSegments.push(aVec.x, aVec.y, aVec.z, bVec.x, bVec.y, bVec.z);
      }
      cursor += sides;
    }
  }

  const marks: IAutoMovieMark[] = [];
  if (boneSegments.length > 0) {
    marks.push({
      path: `${subject}/skeleton/bones`,
      kind: "bone",
      label: "Shared skeleton bone",
      color: 0x00b4ff,
      flagged: false,
      anchor: null,
      shape: { type: "segments", points: boneSegments },
    });
  }
  if (tipSegments.length > 0) {
    marks.push({
      path: `${subject}/skeleton/tips`,
      kind: "bone/tip",
      label: "Shared skeleton terminal tip",
      color: 0x16b978,
      flagged: false,
      anchor: null,
      shape: { type: "segments", points: tipSegments },
    });
  }
  if (jointPoints.length > 0) {
    marks.push({
      path: `${subject}/skeleton/joints`,
      kind: "joint",
      label: "Shared skeleton joint",
      color: 0xffc400,
      flagged: false,
      anchor: null,
      shape: { type: "points", points: jointPoints },
    });
  }
  if (pivotPoints.length > 0) {
    marks.push({
      path: `${subject}/polygon/pivots`,
      kind: "polygon/pivot",
      label: "Polygon module pivot",
      color: 0xff3b30,
      flagged: false,
      anchor: null,
      shape: { type: "points", points: pivotPoints },
    });
  }
  if (errorSegments.length > 0) {
    marks.push({
      path: `${subject}/polygon/pivot-error`,
      kind: "polygon/pivot-error",
      label: "Pivot mismatch (> 0.5 mm)",
      color: 0xff00aa,
      flagged: true,
      anchor: null,
      shape: { type: "segments", points: errorSegments },
    });
  }
  if (sectionSegments.length > 0) {
    marks.push({
      path: `${subject}/polygon/sections`,
      kind: "polygon/section",
      label: "Polygon octagonal section",
      color: 0x1f6b7a,
      flagged: false,
      anchor: null,
      shape: { type: "segments", points: sectionSegments },
    });
  }
  return marks;
}
