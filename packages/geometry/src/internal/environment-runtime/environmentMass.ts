import type {
  IAutoMovieEnvironmentMass, IAutoMovieMaterial, IAutoMovieModel, IAutoMovieModelPart,
  IAutoMoviePhysicalShape, IAutoMovieRigidTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { materialSound } from "../physical-material/materialSound";
import { environmentMaterial } from "./environmentMaterial";
import type { IModelForm } from "../model-form/IModelForm";
import { convexForm } from "../model-form/convexForm";
import { extrudedForms } from "../model-form/extrudedForms";
import { primitiveForm } from "../model-form/primitiveForm";
import { compose } from "../rigid-transforms/transform/compose";
import { of } from "../rigid-transforms/transform/of";
import { prepareAxisAngle } from "../rotation/quaternion";
import { environmentFrame } from "./environmentFrame";

export function environmentMass(
  id: string, { height, outline, finish }: IAutoMovieEnvironmentMass,
  rise: number = 0,
): { scene: IAutoMovieModel; shapes: IAutoMoviePhysicalShape[] } {
  const material: IAutoMovieMaterial = environmentMaterial(id, finish);
  if (height <= 0) throw new RangeError("Expected positive construction thickness");
  let forms: IModelForm[];
  let frame: IAutoMovieRigidTransform;
  if (outline.type === "rectangle") {
    const { x, z, width, depth } = outline;
    if (width <= 0 || depth <= 0) throw new RangeError("Expected positive construction spans");
    frame = environmentFrame({ x: x + width / 2, y: (height + rise) / 2, z: z + depth / 2 });
    if (rise) {
      const points: IAutoMovieVector3[] = [];
      for (const side of [-1, 1]) for (const end of [-1, 1]) for (const face of [-1, 1])
        points.push({ x: side * width / 2, y: (face * height + end * rise) / 2, z: end * depth / 2 });
      forms = [convexForm(points)];
    } else forms = [primitiveForm({ type: "box", width, depth, height })];
  } else {
    const point = ({ x, z }: Pick<IAutoMovieVector3, "x" | "z">) => ({ x, y: z });
    forms = extrudedForms({ type: "extrusion", outer: outline.vertices.map(point), depth: height,
      holes: (outline.holes ?? []).map((ring) => ring.map(point)) });
    frame = { position: { x: 0, y: height / 2, z: 0 }, rotation: prepareAxisAngle({ x: 1, y: 0, z: 0 })(90) };
  }
  const parts: IAutoMovieModelPart[] = [];
  const shapes: IAutoMoviePhysicalShape[] = [];
  for (const [index, form] of forms.entries()) {
    const name: string = String(index);
    const transform = compose(of(frame.position, frame.rotation), form.frame);
    parts.push({ id: name, name, material: id, geometry: form.geometry, transform, attachedBone: null });
    shapes.push({ ...form.solid!, id: name, transform: { position: transform.translation, rotation: transform.rotation } });
  }
  return { shapes, scene: { id, name: id, origin: "generated", parts, materials: [material],
    acoustic: materialSound(finish.material), asset: null, body: null, skeleton: null } };
}
