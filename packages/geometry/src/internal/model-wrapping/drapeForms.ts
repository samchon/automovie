import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeDrape,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { primitiveForm } from "../model-form/primitiveForm";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { facing } from "../rigid-transforms/transform/facing";
import {
  multiply,
  normalize as normalizeQuaternion,
} from "../rotation/quaternion";
import { addScaled, dot, subtract } from "../vectors/vector3";
import type { IWrapSection } from "./IWrapSection";
import type { TellWrap } from "./TellWrap";
import { countBars } from "./countBars";
import { runLength } from "./runLength";
import { sampleRun } from "./sampleRun";
import { wrapSection } from "./wrapSection";

export function drapeForms(
  shape: IAutoMovieModelShapeDrape,
  part: (id: string) => IModelPlacement,
  anchor: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
  tell: TellWrap,
): readonly IModelForm[] {
  if (shape.width <= 0 || shape.thickness <= 0 || shape.length <= 0)
    throw new RangeError("Specify positive pad width, thickness and run");
  const count: number = countBars(shape.segments, tell);
  const cut: IWrapSection = wrapSection(shape, part, anchor, {
    margin: 0,
    half: shape.width / 2,
    flat: false,
  });
  if (!cut.slab.length)
    throw new RangeError("The pad's width misses its support");
  const out: IAutoMovieVector3 | null = cut.direction(shape.out);
  if (!out)
    throw new RangeError("A pad starts in a direction in its plane, and `out` is square to it");
  const toward: IAutoMovieVector3 | null = cut.direction(shape.toward);
  let sign: number = toward
    ? Math.sign(out.x * toward.z - out.z * toward.x)
    : 0;
  if (!sign) {
    tell(
      "undecided",
      "toward",
      "This direction does not say to which side the pad runs from its start. It runs to the first.",
    );
    sign = 1;
  }
  const { ring, normals } = cut;
  // The first bounding half-plane met by the ray fixes the starting edge.
  let start: number = -1;
  let distance: number = Infinity;
  for (let i: number = 0; i < ring.length; ++i) {
    const p: IAutoMovieVector3 = ring[i]!;
    const normal: IAutoMovieVector3 = normals[i]!;
    const rate: number = dot(out, normal);
    if (rate <= 0) continue;
    const t: number = dot(normal, subtract(p, cut.center)) / rate;
    if (t < distance) {
      start = i;
      distance = t;
    }
  }
  if (start < 0) throw new RangeError("The pad's starting ray misses the cut");
  const first: IAutoMovieVector3 = addScaled(cut.center, out, distance);
  const path: IAutoMovieVector3[] = [first];
  const next: number = sign > 0 ? start + 1 : start;
  for (let i: number = 0; i < ring.length; ++i)
    path.push(ring[(next + i * sign + ring.length) % ring.length]!);
  path.push(first);
  const round: number = runLength(path, false);
  if (shape.length > round)
    tell("range", "length", `The part is ${round} m round. The pad goes round it once.`, shape.length);
  const points: IAutoMovieVector3[] = sampleRun(
    path,
    count,
    shape.length > round ? undefined : shape.length,
  );
  const slabCount: number = cut.slab.length;
  const slabX: Float64Array = new Float64Array(slabCount);
  const slabZ: Float64Array = new Float64Array(slabCount);
  for (let k: number = 0; k < slabCount; ++k) {
    const p: IAutoMovieVector3 = cut.slab[k]!;
    slabX[k] = p.x;
    slabZ[k] = p.z;
  }
  const placePoint: (p: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint({
    position: cut.plane.translation,
    rotation: cut.plane.rotation,
  });
  const planeRot: IAutoMovieQuaternion = cut.plane.rotation;
  const halfThickness: number = shape.thickness / 2;
  const forms: IModelForm[] = new Array<IModelForm>(count);
  let prevNx: number = Infinity;
  let prevNz: number = Infinity;
  let prevSupport: number = -Infinity;
  let prevRot: IAutoMovieQuaternion = planeRot;
  // trimesh b185452cfbb1 trimesh/creation.py:777-839,1198-1229,
  // tests/test_creation.py:9-25,92-111. Here +X follows the chord and
  // the box's inner face lies on the support over its entire width.
  for (let i: number = 0; i < count; ++i) {
    const a: IAutoMovieVector3 = points[i]!;
    const b: IAutoMovieVector3 = points[i + 1]!;
    const dx: number = b.x - a.x;
    const dz: number = b.z - a.z;
    const ax: number = dx < 0 ? -dx : dx;
    const az: number = dz < 0 ? -dz : dz;
    const max: number = ax > az ? ax : az;
    const span: number =
      max === 0
        ? 0
        : max > 1e-150 && max < 1e150
          ? Math.sqrt(dx * dx + dz * dz)
          : Math.hypot(dx, dz);
    const nx: number = span === 0 ? 0 : (sign * dz) / span;
    const nz: number = span === 0 ? 0 : (-sign * dx) / span;
    if (nx !== prevNx || nz !== prevNz) {
      let support: number = -Infinity;
      for (let k: number = 0; k < slabCount; ++k) {
        const proj: number = nx * slabX[k]! + nz * slabZ[k]!;
        if (proj > support) support = proj;
      }
      prevSupport = support;
      const localRot: IAutoMovieQuaternion = facing(
        { x: 0, y: 0, z: 0 },
        { x: nx, y: 0, z: nz },
        { x: dx, y: 0, z: dz },
      ).rotation;
      prevRot = normalizeQuaternion(multiply(planeRot, localRot));
      prevNx = nx;
      prevNz = nz;
    }
    const midX: number = a.x + dx * 0.5;
    const midZ: number = a.z + dz * 0.5;
    const offset: number = prevSupport - (nx * midX +
      nz * midZ) +
      halfThickness;
    const center: IAutoMovieVector3 = {
      x: midX + nx * offset,
      y: a.y,
      z: midZ + nz * offset,
    };
    const worldPos: IAutoMovieVector3 = placePoint(center);
    forms[i] = primitiveForm(
      { type: "box", width: span, height: shape.thickness, depth: shape.width },
      {
        translation: worldPos,
        rotation: { x: prevRot.x, y: prevRot.y, z: prevRot.z, w: prevRot.w },
        scale: { x: 1, y: 1, z: 1 },
      },
    );
  }
  return forms;
}
