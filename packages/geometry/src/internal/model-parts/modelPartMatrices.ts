import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieGeometryMatrix4 } from "../../math/algebra/AutoMovieGeometryMatrix4";
import { linkPlace } from "../rig-pose/linkPlace";
import { linkTurn } from "../rig-pose/linkTurn";
import { prepareRigPoser } from "../rig-pose/prepareRigPoser";

/** The place of each part at rest: its own transform, carried by the link that it hangs on. */
export function modelPartMatrices(
  model: IAutoMovieModel,
): Map<IAutoMovieModelPart, number[] | null> {
  const result: Map<IAutoMovieModelPart, number[] | null> = new Map();
  let links: Map<string, number[]> | undefined;
  for (const part of model.parts) {
    const local = part.transform;
    const frame: number[] | null = local === null
      ? null
      : AutoMovieGeometryMatrix4.compose(
          local.translation,
          local.rotation,
          local.scale,
        );
    const carrier: number[] | null =
      part.attachedBone !== null && model.rig ? link(part.attachedBone) : null;
    result.set(
      part,
      !carrier
        ? frame
        : frame
          ? AutoMovieGeometryMatrix4.multiply(carrier, frame)
          : carrier.slice(),
    );
  }
  return result;

  function link(name: string): number[] | null {
    if (!links) {
      const { rig, rest: { frames } } = prepareRigPoser(model.rig!);
      links = new Map(rig.links.map(({ id }, index) => [
        id,
        AutoMovieGeometryMatrix4.compose(
          linkPlace(frames, index),
          linkTurn(frames, index),
          { x: 1, y: 1, z: 1 },
        ),
      ]));
    }
    return links.get(name) ?? null;
  }
}
