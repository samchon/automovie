import type {
  IAutoMovieAffordance, IAutoMovieModelSite, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";
import { facing } from "../rigid-transforms/transform/facing";
import { rotateVector } from "../rotation/quaternion";
import { add, cross, dot, length, normalize, scale, subtract } from "../vectors/vector3";
import type { IModelPlacement } from "./IModelPlacement";
import { modelPartName } from "./modelPartName";
import { partSpan } from "./partSpan";
import type { placeModel } from "./placeModel";

export function modelSite(
  site: IAutoMovieModelSite, layout: ReturnType<typeof placeModel>, owners: ReadonlyMap<string, string>,
): IAutoMovieAffordance {
  const { at, to, rides, extent, outline, cover, bears, length: span, width, depth, aperture, radius, ...spec } = site;
  let limbLength: number | undefined;
  let limbAperture: number | undefined;
  let frame: IAutoMovieTransform = layout.anchor(at, (length, aperture) => {
    limbLength = length;
    limbAperture = aperture;
  });
  const part: string | null = modelPartName(at.part);
  const owner = rides !== undefined ? rides : part && owners.get(part);
  let distance: number | undefined;
  if (to) {
    const end: IAutoMovieVector3 = layout.anchor(to).translation;
    const x: IAutoMovieVector3 = subtract(end, frame.translation);
    const y: IAutoMovieVector3 = rotateVector(frame.rotation, { x: 0, y: 1, z: 0 });
    distance = length(x);
    frame = facing(scale(add(end, frame.translation), 0.5), normalize(cross(x, cross(y, x))), x);
  }
  const result: IAutoMovieAffordance = { ...spec, frame, extent: extent ? [...extent] : null,
    ...(owner ? { rides: owner } : {}) };
  if (span !== undefined || distance !== undefined) result.length = span === undefined ? distance! : size(span, "x");
  if (width !== undefined) result.width = size(width, "x");
  if (depth !== undefined) result.depth = size(depth, "z");
  if (aperture !== undefined) result.aperture = size(aperture, "z");
  if (site.kind === "handle" || site.kind === "bar") {
    if (limbLength !== undefined) result.length ??= limbLength;
    if (limbAperture !== undefined && result.aperture === undefined) {
      if (site.grip === "precision" || site.grip === "lateral")
        throw new RangeError("Specify the aperture for a precision or lateral grip");
      result.aperture = limbAperture;
    }
    const support = part === null ? undefined : layout.placed.get(part);
    if (support?.element.shape.type === "torus" && result.length === undefined) {
      const shape = support.element.shape;
      const angle = shape.arc ? shape.arc.to - shape.arc.from : 360;
      const turns = shape.winds?.turns ?? 1;
      const half = angle * Math.PI / 360 * turns / support.forms.length;
      result.length = 2 * shape.radius * (shape.radii === "face" ? Math.tan(half) : Math.sin(half));
    }
  }
  if (radius !== undefined) result.radius = size(radius, "z") / (typeof radius === "object" && "part" in radius ? 2 : 1);
  if (outline && outline !== "face") result.outline = [...outline];
  if (cover || bears) throw new RangeError(`Unresolved cover or strength at ${site.id}`);
  if (outline === "face" || (site.kind === "stack-top" && !extent)) {
    if (!part) throw new RangeError("A support face must name its carrying part");
    const [x0, x1] = interval(part, "x");
    const [z0, z1] = interval(part, "z");
    const face: IAutoMovieVector3[] = [{ x: x0, y: 0, z: z0 }, { x: x0, y: 0, z: z1 },
      { x: x1, y: 0, z: z1 }, { x: x1, y: 0, z: z0 }];
    const shapes = layout.placed.get(part)!.forms;
    if (shapes.length !== 1 || shapes[0]!.solid?.kind !== "box")
      throw new RangeError("A nonrectangular support needs its exact face outline");
    if (site.kind === "stack-top") result.extent = face;
    else {
      result.outline = face;
      result.width ??= x1 - x0;
      result.depth ??= z1 - z0;
    }
  }
  return result;

  function size(value: IAutoMovieModelSite.Size, axis: "x" | "z"): number {
    if (typeof value === "number") return value;
    if ("between" in value) return length(subtract(layout.anchor(value.between[0]).translation,
      layout.anchor(value.between[1]).translation));
    if ("through" in value) return interval(value.through, "y")[1];
    const [min, max] = interval(value.part, axis);
    return max - min;
  }

  function interval(id: string, axis: "x" | "y" | "z"): [number, number] {
    const piece: IModelPlacement | undefined = layout.placed.get(id);
    if (!piece) throw new RangeError(`Unknown site support ${id}`);
    const direction: IAutoMovieVector3 = rotateVector(frame.rotation, {
      x: Number(axis === "x"), y: Number(axis === "y"), z: Number(axis === "z"),
    });
    let low: number = Infinity;
    let high: number = -Infinity;
    for (const form of piece.forms) {
      const [a, b] = partSpan(form.geometry, compose(piece.frame, form.frame), direction);
      low = Math.min(low, a);
      high = Math.max(high, b);
    }
    const zero: number = dot(direction, frame.translation);
    return [low - zero, high - zero];
  }
}
