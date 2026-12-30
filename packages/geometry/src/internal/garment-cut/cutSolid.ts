import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSolid,
  IAutoMovieModelEllipticArc,
  IAutoMovieModelReader,
  IAutoMovieTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { modelForms } from "../model-form/modelForms";
import { restExtent } from "../model-runtime/restExtent";
import { compose } from "../rigid-transforms/transform/compose";
import { of } from "../rigid-transforms/transform/of";
import { turnXYZ } from "../rotation/quaternion/turnXYZ";

/**
 * Build a solid of a garment in the frame of its site.
 *
 * Its line runs through the middle of its bounds along the longest of them and never leaves
 * them: as round as the least bound allows, and at most half as thick as it is long.
 *
 * @param tell Takes what of the shape could not be followed. The rest of it is built.
 */
export function cutSolid(
  { id, site, shape, offset, turn, mass, density, material }: IAutoMovieGarmentSolid,
  tell: (
    finding: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  ) => void,
  amount: (value: IAutoMovieGarmentDeclaration.Amount) => number,
): IAutoMovieGarmentCut.ISolid {
  function vertex(
    point: IAutoMovieGarmentSolid.IVertex | IAutoMovieModelEllipticArc,
  ): IAutoMovieVector2 | IAutoMovieModelEllipticArc {
    return "center" in point ? point : { x: amount(point.x), y: amount(point.y) };
  }
  const built: ReturnType<typeof modelForms> = modelForms({
    shape: shape.type === "extrusion" ? {
      ...shape,
      outer: shape.outer.map(vertex),
      holes: shape.holes?.map((hole) => hole.map(vertex)),
    } : shape,
    physical: true,
  });
  if (!built.success) built.errors.forEach(tell);
  if (!built.value?.length) throw new RangeError(`Solid ${id} has no shape`);
  const volume: number = built.value.reduce(
    (sum: number, form): number => sum + form.volume,
    0,
  );
  const resolvedMass: number = mass !== undefined
    ? mass > 0 && mass < Infinity
      ? mass
      : 0
    : density !== undefined && density > 0 && density < Infinity
      ? volume * density
      : 0;
  const placed: IAutoMovieTransform = of(
    { x: amount(offset?.x ?? 0), y: amount(offset?.y ?? 0), z: amount(offset?.z ?? 0) },
    turnXYZ(turn ?? {}),
  );
  const forms: IAutoMovieGarmentCut.ISolidForm[] = built.value.map(
    ({ geometry, frame }) => ({
      geometry,
      transform: compose(placed, frame),
    }),
  );
  const { min, max } = restExtent(forms);
  const half = (axis: Axis): number => (max[axis] - min[axis]) / 2;
  const order: Axis[] = [...AXES].sort((a, b) => half(b) - half(a));
  const [longest, , least] = order as [Axis, Axis, Axis];
  const radius: number = Math.min(half(least), half(longest) / 2);
  const end = (sign: number): IAutoMovieVector3 => {
    const point: IAutoMovieVector3 = {
      x: (min.x + max.x) / 2,
      y: (min.y + max.y) / 2,
      z: (min.z + max.z) / 2,
    };
    point[longest] += sign * (half(longest) - radius);
    return point;
  };
  return {
    id,
    site,
    mass: resolvedMass,
    ...(material && { material }),
    forms,
    line: [end(-1), end(1)],
    radius,
  };
}

type Axis = "x" | "y" | "z";

const AXES: readonly Axis[] = ["x", "y", "z"];
