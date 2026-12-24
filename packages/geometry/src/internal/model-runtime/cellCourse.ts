import type {
  IAutoMovieModelShape,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { convexForm } from "../model-form/convexForm";
import { primitiveForm } from "../model-form/primitiveForm";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { add, length, scale, subtract } from "../vectors/vector3";
import type { ICellCourse } from "./ICellCourse";

/** Read the course through one cell of a part: from section to section, or along a bar. */
export function cellCourse(
  form: IModelForm,
  type: IAutoMovieModelShape["type"],
): ICellCourse {
  const ends: IModelForm.Ends | undefined = form.sections ?? form.ends;
  if (ends) {
    const [a, b] = ends;
    const size: number = length(subtract(b.centre, a.centre));
    if (!(size > 0))
      throw new RangeError("A part bends along sections that lie apart");
    const between = (p: IAutoMovieVector3, q: IAutoMovieVector3, way: number): IAutoMovieVector3 =>
      way === 0 ? p : way === size ? q : add(p, scale(subtract(q, p), way / size));
    return {
      from: a.centre,
      to: b.centre,
      length: size,
      at: (way) => between(a.centre, b.centre, way),
      cut: (near, far) => near === 0 && far === size
        ? form
        : convexForm([near, far].flatMap((way) =>
            a.points.map((point, i) => between(point, b.points[i]!, way)),
          )),
    };
  }
  const { geometry, frame } = form;
  if (geometry.type !== "primitive" || !slender(geometry.shape))
    throw new RangeError("Only a part with a course bends: a strut, path, bar, plate, box, cylinder, oval with flat ends or solid loft");
  const { shape } = geometry;
  // A bar has its length as the height, a plate as the depth, and a box wherever it is longest.
  const sizes: { width: number; height: number; depth: number } = shape.type === "box"
    ? shape
    : { width: 0, height: shape.height, depth: 0 };
  const along: keyof typeof sizes = type === "plate"
    ? "depth"
    : type !== "box" || sizes.height >= Math.max(sizes.width, sizes.depth)
      ? "height"
      : sizes.width >= sizes.depth ? "width" : "depth";
  const size: number = sizes[along];
  const local = (way: number): IAutoMovieVector3 => {
    const value: number = way - size / 2;
    return {
      x: along === "width" ? value : 0,
      y: along === "height" ? value : 0,
      z: along === "depth" ? value : 0,
    };
  };
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint({
    position: frame.translation,
    rotation: frame.rotation,
  });
  const at = (way: number): IAutoMovieVector3 => place(local(way));
  return {
    from: at(0),
    to: at(size),
    length: size,
    at,
    cut: (near, far) => near === 0 && far === size
      ? form
      : primitiveForm(
          { ...shape, [along]: far - near },
          compose(frame, { ...identity(), translation: local((near + far) / 2) }),
        ),
  };
}

function slender(
  shape: IAutoMoviePrimitiveShape,
): shape is Extract<IAutoMoviePrimitiveShape, { type: "box" | "cylinder" | "capsule" }> {
  return shape.type === "box" || shape.type === "cylinder" || shape.type === "capsule";
}
