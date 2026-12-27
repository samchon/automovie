import type { IAutoMovieEnvironmentMass } from "@automovie/interface";

import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import { buildingLayer } from "./buildingLayer";
import { environmentMass } from "./environmentMass";
import { environmentOutline } from "./environmentOutline";

/** Stand a mass in its place, with the ground that it covers. */
export function layMass(
  builder: IEnvironmentBuilder, id: string, body: IAutoMovieEnvironmentMass, { frame }: IEnvironmentKind.IPlaced,
): () => void {
  builder.footprints.set(id, [
    environmentOutline(body.outline, frame).boundary,
  ]);
  return () => {
    if (body.height <= 0)
      throw new EnvironmentFault(["entries", id, "content", "height"], "Expected positive height");
    const owner: string = builder.qualify([id]);
    const { scene, shapes } = environmentMass(
      builder.qualify([id, "facade"]),
      body,
      (reason) =>
        builder.report(
          new EnvironmentFault(["entries", id, "content", "outline"], reason),
        ),
    );
    builder.built([id, "facade"], frame, scene, shapes, body.finish.material);
    const layer = buildingLayer(owner);
    layer.elements.push({ id: "facade", kind: "facade", space: owner });
    builder.state.layers.push(layer);
  };
}
