import type {
  AutoMovieHumanJointName,
  IAutoMovieCompilerRegistry,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";

/** Name the link that carries each part of the polygon figure. */
export function humanPolygonModules(
  body: Pick<IAutoMovieModelProducts.IHumanoid, "joints">,
  polygon: Pick<IAutoMovieModel, "parts">,
): IAutoMovieResult<
  IAutoMovieModelProducts["polygonModules"], IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMovieModelProducts["polygonModules"] | null
> {
  const carriers: ReadonlyMap<string, string> = new Map(
    body.joints.map((joint) => [joint.bone, joint.carrier]),
  );
  const modules: IAutoMovieModelProducts.IPolygonModule[] = [];
  const errors: ReturnType<typeof humanFinding>[] = [];
  for (const [index, { id, geometry }] of polygon.parts.entries()) {
    const carrier: string | undefined = carriers.get(id);
    if (
      carrier === undefined ||
      geometry.type !== "mesh" ||
      !geometry.mesh.indices
    ) {
      errors.push(
        humanFinding(
          "human.polygonModules",
          "unsupported",
          ["parts", index],
          "a mesh on a joint of the registered humanoid",
          `Unbound polygon module ${id}.`,
          id,
        ),
      );
      continue;
    }
    const { positions, indices } = geometry.mesh;
    modules.push({
      bone: id as AutoMovieHumanJointName,
      carrier,
      positions: Array.from(positions),
      indices: Array.from(indices),
    });
  }
  return errors.length > 0
    ? { success: false, value: modules.length ? modules : null, errors }
    : { success: true, value: modules };
}
