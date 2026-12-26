import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { ovalBody } from "../profile-loft/ovalBody";
import type { IJointedBuild } from "./IJointedBuild";
import { jointedCopies } from "./jointedCopies";

/** Share a local profile between the two mirrored occurrences of a body. */
export function drawJointedBodies<D extends string>(
  build: IJointedBuild,
  size: IAutoMovieModelDeclaration.IExpression<D>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] {
  return build.bodies.flatMap((body) => {
    if (body.shape.type !== "ellipsoid") return [];
    const [x, y, z] = body.shape.radii;
    const form = ovalBody(scaled(x, size), scaled(y, size), scaled(z, size));
    return jointedCopies(body).map(({ prefix }) => ({ part: prefix + body.id, form }));
  });
}
