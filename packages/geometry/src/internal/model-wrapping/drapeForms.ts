import type {
  IAutoMovieModelAnchor, IAutoMovieModelShapeDrape, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { primitiveForm } from "../model-form/primitiveForm";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { compose } from "../rigid-transforms/transform/compose";
import { facing } from "../rigid-transforms/transform/facing";
import { addScaled, dot, length, normalize, subtract } from "../vectors/vector3";
import type { IWrapSection } from "./IWrapSection";
import { sampleRun } from "./sampleRun";
import { wrapSection } from "./wrapSection";

export function drapeForms(
  shape: IAutoMovieModelShapeDrape,
  part: (id: string) => IModelPlacement,
  anchor: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
): readonly IModelForm[] {
  if (!(shape.width > 0 && shape.thickness > 0 && shape.length > 0))
    throw new RangeError("Specify positive pad width, thickness and run");
  const plane: IAutoMovieTransform = anchor(shape.plane);
  const cut: IWrapSection = wrapSection(shape, part(shape.round), plane);
  const out: IAutoMovieVector3 = cut.direction(shape.out);
  const sign: number = Math.sign(out.x * cut.toward.z - out.z * cut.toward.x);
  if (!sign) throw new RangeError("Specify which way the pad runs from its starting ray");
  const ring: readonly IAutoMovieVector3[] = sign > 0 ? cut.ring : [...cut.ring].reverse();
  // The first bounding half-plane met by the ray fixes the starting edge.
  let start: number = -1;
  let distance: number = Infinity;
  for (let i: number = 0; i < ring.length; ++i) {
    const p: IAutoMovieVector3 = ring[i]!;
    const d: IAutoMovieVector3 = subtract(ring[(i + 1) % ring.length]!, p);
    const normal: IAutoMovieVector3 = { x: sign * d.z, y: 0, z: -sign * d.x };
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
  for (let i: number = 1; i <= ring.length; ++i)
    path.push(ring[(start + i) % ring.length]!);
  path.push(first);
  const points: IAutoMovieVector3[] = sampleRun(path, shape.segments, shape.length);
  const forms: IModelForm[] = [];
  // trimesh b185452cfbb1 trimesh/creation.py:777-839,1198-1229,
  // tests/test_creation.py:9-25,92-111. Here +X follows the chord and
  // the box's inner face lies on the support over its entire width.
  for (let i: number = 0; i < shape.segments; ++i) {
    const a: IAutoMovieVector3 = points[i]!;
    const d: IAutoMovieVector3 = subtract(points[i + 1]!, a);
    const span: number = length(d);
    if (!(span > 0)) throw new RangeError("Increase the pad segment count to separate its endpoints");
    const normal: IAutoMovieVector3 = normalize({ x: sign * d.z, y: 0, z: -sign * d.x });
    let support: number = -Infinity;
    for (const p of cut.slab) support = Math.max(support, dot(normal, p));
    const mid: IAutoMovieVector3 = addScaled(a, d, 0.5);
    const center: IAutoMovieVector3 = addScaled(mid, normal, support - dot(normal, mid) + shape.thickness / 2);
    forms.push(primitiveForm({
      type: "box", width: span, height: shape.thickness, depth: shape.width,
    }, compose(plane, facing(center, normal, d))));
  }
  return forms;
}
