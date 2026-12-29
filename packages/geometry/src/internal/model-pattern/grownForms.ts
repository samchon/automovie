import type {
  IAutoMovieMesh,
  IAutoMovieModelShapePattern,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { mergeMeshes } from "../mesh-building/mergeMeshes";
import { transformMesh } from "../mesh-building/transformMesh";
import type { IModelForm } from "../model-form/IModelForm";
import { convexCell } from "../model-form/convexCell";
import { drawnForm } from "../model-form/drawnForm";
import { formsMesh } from "../model-form/formsMesh";
import type { IGrowthEnvelope } from "../model-vegetation/IGrowthEnvelope";
import type { IGrowthTwigs } from "../model-vegetation/IGrowthTwigs";
import { fitGrowth } from "../model-vegetation/fitGrowth";
import { growthPlan } from "../model-vegetation/growthPlan";
import { growthTwigs } from "../model-vegetation/growthTwigs";
import { readPhysicalBoxCorner } from "../physical-shape/pair/readPhysicalBoxCorner";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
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
  // Solid-only growth transforms only the hull corners directly without constructing
  // per-copy normals, UVs or index buffers.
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
      const m00: number = (1 - 2 * (yy + zz)) * across;
      const m01: number = 2 * (xy - wz) * along;
      const m02: number = 2 * (xz + wy) * across;
      const m10: number = 2 * (xy + wz) * across;
      const m11: number = (1 - 2 * (xx + zz)) * along;
      const m12: number = 2 * (yz - wx) * across;
      const m20: number = 2 * (xz - wy) * across;
      const m21: number = 2 * (yz + wx) * along;
      const m22: number = (1 - 2 * (xx + yy)) * across;
      const shiftY: number = -low;
      const tx: number = translation.x + m01 * shiftY;
      const ty: number = translation.y + m11 * shiftY;
      const tz: number = translation.z + m21 * shiftY;
      for (const flat of solidCornerSets!) {
        ++copyCount;
        const pointCount: number = flat.length / 3;
        const points: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(pointCount);
        for (let k: number = 0; k < pointCount; ++k) {
          const px: number = flat[3 * k]!;
          const py: number = flat[3 * k + 1]!;
          const pz: number = flat[3 * k + 2]!;
          points[k] = {
            x: tx + m00 * px + m01 * py + m02 * pz,
            y: ty + m10 * px + m11 * py + m12 * pz,
            z: tz + m20 * px + m21 * py + m22 * pz,
          };
        }
        const cell: IModelForm | null = convexCell(points);
        if (cell !== null) cells.push(cells.length ? cell : { ...cell, twigs });
      }
    }
  }
  if (cells.length < copyCount)
    tell("rule", `${copyCount - cells.length} of the ${copyCount} grown copies have no volume`);
  return cells;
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
