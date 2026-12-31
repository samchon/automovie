import type {
  IAutoMovieBuildTextGeometry,
  IAutoMovieConstraintError,
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieResult,
} from "@automovie/interface";

import { extrudePlanarRegion } from "../planar-region/extrudePlanarRegion";
import { shapeText } from "./shapeText";

/** Lay a text out and raise its ink from the face into closed solids. */
export function buildRaisedLettering(
  props: IAutoMovieBuildTextGeometry.IRaisedProps,
): IAutoMovieResult<
  IAutoMovieMesh,
  IAutoMovieConstraintError | IAutoMovieGeometryError,
  IAutoMovieMesh | null
> {
  const { depth }: IAutoMovieBuildTextGeometry.IRaisedProps = props;
  if (depth <= 0)
    return {
      success: false,
      value: null,
      errors: [
        {
          domain: "constraint",
          kind: "range",
          severity: "error",
          path: "$input.depth",
          value: depth,
          expected: "A positive relief depth",
          reason: `Raised lettering depth must be positive, not ${depth}`,
          fix: "State how far the letters rise from the face, in metres.",
        },
      ],
    };
  const { placed, errors } = shapeText(props, (region) =>
    extrudePlanarRegion({ ...region, depth }),
  );
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (const { x, y, forms } of placed)
    for (const mesh of forms) {
      const base: number = positions.length / 3;
      for (let at: number = 0; at < mesh.positions.length; at += 3) {
        // A symmetric prism has only two levels. Use their signs even
        // when half the authored depth rounds to signed zero.
        const level: number = mesh.positions[at + 2]!;
        positions.push(
          x + mesh.positions[at]!,
          y + mesh.positions[at + 1]!,
          level < 0 || Object.is(level, -0) ? 0 : depth,
        );
      }
      for (const component of mesh.normals!) normals.push(component);
      for (const coordinate of mesh.uvs!) uvs.push(coordinate);
      for (const index of mesh.indices!) indices.push(base + index);
    }
  const value: IAutoMovieMesh = {
    positions,
    normals,
    uvs,
    indices,
    skin: null,
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value: indices.length === 0 ? null : value, errors };
}
