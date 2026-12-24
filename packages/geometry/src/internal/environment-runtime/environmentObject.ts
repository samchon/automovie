import type { IAutoMovieEnvironmentObject } from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import { environmentPatch } from "./environmentPatch";
import { environmentWay } from "./environmentWay";

/** Stand a model in its place, with the faces that carry others and the ways that it offers. */
export function environmentObject(
  builder: IEnvironmentBuilder, id: string, body: IAutoMovieEnvironmentObject, { frame, anchors }: IEnvironmentKind.IPlaced,
): () => void {
  const { attempt, publish, qualify, report } = builder;
  const world = prepareCompose(frame);
  for (const [name, own] of anchors) publish([id, name], world(own));
  const model = builder.lookup(id, body.model);
  const owner: string = qualify([id]);
  const spaceId: string = body.space ? qualify([id, body.space.id]) : owner;
  if (body.space) builder.landings.set(owner, spaceId);
  return () => {
    const at = ["entries", id, "content"];
    builder.place([id], frame, model, body.prop);
    if (body.space) {
      const { surfaces, walkable } = body.space;
      if (walkable.some((key) => !surfaces.some((s) => s.id === key)))
        report(new EnvironmentFault([...at, "space", "walkable"], "Unresolved walkable surface"));
      const patches = surfaces.flatMap((surface) => attempt([...at, "space", "surfaces", surface.id], () =>
        // The parts of the object are its body below the face.
        [{ ...environmentPatch(owner, spaceId, surface, frame, walkable.includes(surface.id)),
          ...(model.scene.parts.length ? { depth: 0 } : {}) }]) ?? []);
      builder.space(spaceId, [id, body.space.id], patches);
    }
    if (!body.ways?.length) return;
    if (!body.space) builder.space(spaceId, [id], []);
    const names = new Set<string>();
    for (const way of body.ways) attempt([...at, "ways", way.id], () => {
      if (names.size === names.add(way.id).size)
        throw new EnvironmentFault([], "Duplicate way " + way.id);
      environmentWay(builder, id, way, frame, model, anchors, spaceId);
    });
  };
}
