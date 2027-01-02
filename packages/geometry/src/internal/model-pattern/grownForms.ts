import type {
  IAutoMovieCompiledModel,
  IAutoMovieMesh,
  IAutoMovieMeshTarget,
  IAutoMovieModelShapePattern,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalHullMass,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { summarizePhysicalHullFaces } from "../convex-hull/physical-hull/summarizePhysicalHullFaces";
import { emptyMeshTarget } from "../mesh-building/emptyMeshTarget";
import { mergeMeshes } from "../mesh-building/mergeMeshes";
import { pushFlatTriangle } from "../mesh-building/pushFlatTriangle";
import { transformMesh } from "../mesh-building/transformMesh";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelForm } from "../model-form/IModelForm";
import { convexCell } from "../model-form/convexCell";
import { drawnForm } from "../model-form/drawnForm";
import { formsMesh } from "../model-form/formsMesh";
import type { IGrowthEnvelope } from "../model-vegetation/IGrowthEnvelope";
import type { IGrowthTwigs } from "../model-vegetation/IGrowthTwigs";
import { fitGrowth } from "../model-vegetation/fitGrowth";
import { growthPlan } from "../model-vegetation/growthPlan";
import { growthTwigs } from "../model-vegetation/growthTwigs";
import { solidHullMass } from "../physical-mass-properties/solidHullMass";
import { readPhysicalBoxCorner } from "../physical-shape/pair/readPhysicalBoxCorner";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { identity } from "../rigid-transforms/transform/identity";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add, distance } from "../vectors/vector3";

/**
 * Stretch a copy of the element over every section of every limb.
 *
 * A solid element gives each copy the convex cells of its own, whose corners are
 * stretched with it, since an affine map keeps a convex cell convex. The element's
 * extent along Y meets the section's ends and its farthest corner from the Y axis
 * the limb's radius at the section's start. Copies without a volume are left out
 * and told.
 */
export function grownForms(
  rule: IAutoMovieModelShapePattern.IGrowth, physical: boolean, forms: readonly IModelForm[],
  tell: (field: string, reason: string) => void,
  envelope?: IGrowthEnvelope,
  moments: boolean = true,
): IModelForm[] {
  const solid: boolean = physical &&
    forms.every((form: IModelForm): boolean => form.solid !== undefined);
  let low: number = Infinity;
  let high: number = -Infinity;
  let widest: number = 0;
  let vertices: number = 0;
  let indices: number = 0;
  let drawnElement: IAutoMovieMesh | null = null;
  let solidCornerSets: Float64Array[] | null = null;
  if (solid) {
    solidCornerSets = [];
    for (const form of forms) {
      const localCorners: readonly IAutoMovieVector3[] | null = readSolidCorners(form);
      let flat: Float64Array;
      if (localCorners !== null) {
        const placeLocal = preparePoint({
          position: form.frame.translation,
          rotation: form.frame.rotation,
        });
        flat = new Float64Array(localCorners.length * 3);
        for (let k: number = 0; k < localCorners.length; ++k) {
          const p: IAutoMovieVector3 = placeLocal(localCorners[k]!);
          flat[3 * k] = p.x;
          flat[3 * k + 1] = p.y;
          flat[3 * k + 2] = p.z;
        }
        vertices += localCorners.length;
        indices += Math.max(0, (localCorners.length - 2) * 3);
      } else {
        const mesh: IAutoMovieMesh = formsMesh([form]);
        flat = Float64Array.from(mesh.positions);
        vertices += mesh.positions.length / 3;
        indices += mesh.indices!.length;
      }
      solidCornerSets.push(flat);
      for (let i: number = 0; i < flat.length; i += 3) {
        low = Math.min(low, flat[i + 1]!);
        high = Math.max(high, flat[i + 1]!);
        widest = Math.max(widest, hypotBinary64(flat[i]!, flat[i + 2]!));
      }
    }
  } else {
    drawnElement = formsMesh(forms);
    vertices = drawnElement.positions.length / 3;
    indices = drawnElement.indices!.length;
    for (let i: number = 0; i < drawnElement.positions.length; i += 3) {
      low = Math.min(low, drawnElement.positions[i + 1]!);
      high = Math.max(high, drawnElement.positions[i + 1]!);
      widest = Math.max(
        widest,
        hypotBinary64(drawnElement.positions[i]!, drawnElement.positions[i + 2]!),
      );
    }
  }
  if (low >= high || widest <= 0)
    throw new RangeError("An element that grows needs a length along its Y axis and a width across it");
  growthPlan(rule, { vertices, indices });
  const grown: fitGrowth.IFitted = fitGrowth(rule, tell, envelope);
  if (!grown.wood.length)
    throw new RangeError("No limb of the growth is left at its age and in its form");
  const twigs: IGrowthTwigs = growthTwigs(grown);
  if (!solid) {
    const copies: IAutoMovieMesh[] = [];
    for (const { rows } of grown.wood) {
      const stations: readonly IAutoMovieTransform[] = rows.map(grown.place);
      for (let i: number = 1; i < rows.length; ++i) {
        const { translation, rotation } = stations[i - 1]!;
        const along: number = distance(translation, stations[i]!.translation) /
          (high - low);
        const across: number = rows[i - 1]!.radius * grown.thickness / widest;
        const placed = {
          translation: add(
            translation,
            rotateVector(rotation, { x: 0, y: -low * along, z: 0 }),
          ),
          rotation,
          scale: { x: across, y: along, z: across },
        };
        copies.push(transformMesh(drawnElement!, placed));
      }
    }
    return [{ ...drawnForm(mergeMeshes(copies)), twigs }];
  }
  // Build each element's convex hull once, then map its vertices, face loops,
  // and inverse-transpose normals through each limb section's positive affine transform.
  interface IBaseHullTemplate {
    readonly vertices: Float64Array;
    readonly faceLoops: readonly Int32Array[];
    readonly faceNormals: Float64Array;
    readonly depth: number;
    readonly used: readonly boolean[];
  }
  const templates: (IBaseHullTemplate | null)[] = solidCornerSets!.map(
    (flat: Float64Array): IBaseHullTemplate | null => {
      const pointCount: number = flat.length / 3;
      const basePoints: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(pointCount);
      for (let k: number = 0; k < pointCount; ++k) {
        basePoints[k] = {
          x: flat[3 * k]!,
          y: flat[3 * k + 1]! - low,
          z: flat[3 * k + 2]!,
        };
      }
      const baseHull: IAutoMoviePhysicalHullFaces.IHull = buildPhysicalHullFaces(
        basePoints,
        false,
      );
      if (baseHull.faces.length === 0) return null;
      const vCount: number = baseHull.vertices.length;
      const vertexIndex: Map<IAutoMovieVector3, number> = new Map();
      const vertices: Float64Array = new Float64Array(3 * vCount);
      for (let i: number = 0; i < vCount; ++i) {
        const v: IAutoMovieVector3 = baseHull.vertices[i]!;
        vertexIndex.set(v, i);
        vertices[3 * i] = v.x;
        vertices[3 * i + 1] = v.y;
        vertices[3 * i + 2] = v.z;
      }
      const faceCount: number = baseHull.faces.length;
      const faceLoops: Int32Array[] = new Array<Int32Array>(faceCount);
      const faceNormals: Float64Array = new Float64Array(3 * faceCount);
      for (let f: number = 0; f < faceCount; ++f) {
        const face: IAutoMoviePhysicalHullFaces.IFace = baseHull.faces[f]!;
        faceNormals[3 * f] = face.normal.x;
        faceNormals[3 * f + 1] = face.normal.y;
        faceNormals[3 * f + 2] = face.normal.z;
        const loopIdx: Int32Array = new Int32Array(face.loop.length);
        for (let j: number = 0; j < face.loop.length; ++j)
          loopIdx[j] = vertexIndex.get(face.loop[j]!)!;
        faceLoops[f] = loopIdx;
      }
      return {
        vertices,
        faceLoops,
        faceNormals,
        depth: baseHull.depth,
        used: new Array<boolean>(vCount).fill(true),
      };
    },
  );
  const cells: IModelForm[] = [];
  let copyCount: number = 0;
  for (const { rows } of grown.wood) {
    const stations: readonly IAutoMovieTransform[] = rows.map(grown.place);
    for (let i: number = 1; i < rows.length; ++i) {
      const { translation, rotation } = stations[i - 1]!;
      const along: number = distance(translation, stations[i]!.translation) /
        (high - low);
      const across: number = rows[i - 1]!.radius * grown.thickness / widest;
      const qx: number = rotation.x;
      const qy: number = rotation.y;
      const qz: number = rotation.z;
      const qw: number = rotation.w;
      const xx: number = qx * qx;
      const yy: number = qy * qy;
      const zz: number = qz * qz;
      const xy: number = qx * qy;
      const xz: number = qx * qz;
      const yz: number = qy * qz;
      const wx: number = qw * qx;
      const wy: number = qw * qy;
      const wz: number = qw * qz;
      const r00: number = 1 - 2 * (yy + zz);
      const r01: number = 2 * (xy - wz);
      const r02: number = 2 * (xz + wy);
      const r10: number = 2 * (xy + wz);
      const r11: number = 1 - 2 * (xx + zz);
      const r12: number = 2 * (yz - wx);
      const r20: number = 2 * (xz - wy);
      const r21: number = 2 * (yz + wx);
      const r22: number = 1 - 2 * (xx + yy);
      const m00: number = r00 * across;
      const m01: number = r01 * along;
      const m02: number = r02 * across;
      const m10: number = r10 * across;
      const m11: number = r11 * along;
      const m12: number = r12 * across;
      const m20: number = r20 * across;
      const m21: number = r21 * along;
      const m22: number = r22 * across;
      const tx: number = translation.x;
      const ty: number = translation.y;
      const tz: number = translation.z;
      const minScale: number = Math.min(across, along);
      const maxScale: number = Math.max(across, along);
      for (const template of templates) {
        ++copyCount;
        if (template === null || minScale <= 0) continue;
        const flat: Float64Array = template.vertices;
        const pointCount: number = flat.length / 3;
        const points: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(pointCount);
        let reach: number = 0;
        for (let k: number = 0; k < pointCount; ++k) {
          const px: number = flat[3 * k]!;
          const py: number = flat[3 * k + 1]!;
          const pz: number = flat[3 * k + 2]!;
          const x: number = tx + m00 * px + m01 * py + m02 * pz;
          const y: number = ty + m10 * px + m11 * py + m12 * pz;
          const z: number = tz + m20 * px + m21 * py + m22 * pz;
          const absMax: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
          if (absMax > reach) reach = absMax;
          points[k] = { x, y, z };
        }
        const tol: number = weldDistance(reach);
        let cell: IModelForm | null;
        if (
          minScale * template.depth > 8 * tol &&
          maxScale <= 1e4 * minScale
        ) {
          const invAcross: number = 1 / across;
          const invAlong: number = 1 / along;
          const n00: number = r00 * invAcross;
          const n01: number = r01 * invAlong;
          const n02: number = r02 * invAcross;
          const n10: number = r10 * invAcross;
          const n11: number = r11 * invAlong;
          const n12: number = r12 * invAcross;
          const n20: number = r20 * invAcross;
          const n21: number = r21 * invAlong;
          const n22: number = r22 * invAcross;
          const faceCount: number = template.faceLoops.length;
          const faces: IAutoMoviePhysicalHullFaces.IFace[] =
            new Array<IAutoMoviePhysicalHullFaces.IFace>(faceCount);
          const srcNormals: Float64Array = template.faceNormals;
          for (let f: number = 0; f < faceCount; ++f) {
            const snx: number = srcNormals[3 * f]!;
            const sny: number = srcNormals[3 * f + 1]!;
            const snz: number = srcNormals[3 * f + 2]!;
            const ux: number = n00 * snx + n01 * sny + n02 * snz;
            const uy: number = n10 * snx + n11 * sny + n12 * snz;
            const uz: number = n20 * snx + n21 * sny + n22 * snz;
            const normLen: number = hypotBinary64(ux, uy, uz);
            const nx: number = ux / normLen;
            const ny: number = uy / normLen;
            const nz: number = uz / normLen;
            const loopIdx: Int32Array = template.faceLoops[f]!;
            const loop: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(loopIdx.length);
            for (let j: number = 0; j < loopIdx.length; ++j)
              loop[j] = points[loopIdx[j]!]!;
            const p0: IAutoMovieVector3 = loop[0]!;
            faces[f] = {
              normal: { x: nx, y: ny, z: nz },
              offset: nx * p0.x + ny * p0.y + nz * p0.z,
              loop,
            };
          }
          const hull: IAutoMoviePhysicalHullFaces.IHull =
            summarizePhysicalHullFaces(points, faces, template.used, tol, true);
          cell = formFromHull(hull, moments);
        } else {
          cell = convexCell(points, moments);
        }
        if (cell !== null) cells.push(cells.length ? cell : { ...cell, twigs });
      }
    }
  }
  if (cells.length < copyCount)
    tell("rule", `${copyCount - cells.length} of the ${copyCount} grown copies have no volume`);
  return cells;
}

function formFromHull(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  moments: boolean = true,
): IModelForm | null {
  const frame = identity();
  let volume: number = 0;
  let centroid: IAutoMovieVector3 = frame.translation;
  let unit: IAutoMovieVector3 = frame.translation;
  let inertiaRotation = frame.rotation;
  if (moments) {
    const mass: IAutoMoviePhysicalHullMass.IResult | null = solidHullMass(hull);
    if (mass === null) return null;
    volume = mass.volume;
    centroid = mass.centerOfMass;
    unit = mass.inertia;
    inertiaRotation = mass.inertiaRotation;
  } else if (hull.faces.length === 0) {
    return null;
  }
  const target: IAutoMovieMeshTarget = emptyMeshTarget();
  for (const { loop, normal } of hull.faces) {
    const major: number = Math.max(
      Math.abs(normal.x),
      Math.abs(normal.y),
      Math.abs(normal.z),
    );
    const u: "x" | "z" = major === Math.abs(normal.x) ? "z" : "x";
    const v: "y" | "z" = major === Math.abs(normal.y) ? "z" : "y";
    for (let i: number = 2; i < loop.length; ++i) {
      const a: IAutoMovieVector3 = loop[0]!;
      const b: IAutoMovieVector3 = loop[i - 1]!;
      const c: IAutoMovieVector3 = loop[i]!;
      pushFlatTriangle(target, [
        [a, a[u], a[v]],
        [b, b[u], b[v]],
        [c, c[u], c[v]],
      ]);
    }
  }
  const cell: IAutoMovieCompiledModel.ICell = {
    points: hull.vertices,
    hull,
    volume,
    centroid,
    unit,
    inertiaRotation,
    geometry: { type: "mesh", mesh: { ...target, skin: null } },
  };
  return {
    geometry: cell.geometry,
    frame,
    cell,
    volume: cell.volume,
    centroid: cell.centroid,
    unit: cell.unit,
    inertiaRotation: cell.inertiaRotation,
    solid: {
      id: "",
      material: "",
      kind: "hull",
      points: hull.vertices,
      hull,
      transform: { position: frame.translation, rotation: frame.rotation },
    },
  };
}

function readSolidCorners(form: IModelForm): readonly IAutoMovieVector3[] | null {
  if (form.cell) return form.cell.points;
  const solid = form.solid;
  if (!solid) return null;
  if (solid.kind === "hull") return solid.points;
  if (solid.kind === "box") {
    return [0, 1, 2, 3, 4, 5, 6, 7].map((corner: number): IAutoMovieVector3 =>
      readPhysicalBoxCorner(solid.halfExtents, corner),
    );
  }
  return null;
}
