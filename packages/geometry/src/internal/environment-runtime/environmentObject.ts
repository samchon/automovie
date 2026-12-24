import type { IAutoMovieAffordance, IAutoMovieEnvironmentObject, IAutoMovieSpace } from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import { environmentPatch } from "./environmentPatch";
import { environmentWay } from "./environmentWay";
import { supportArea } from "./supportArea";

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
  const siteOf = (name: string): IAutoMovieAffordance | undefined =>
    model.scene.affordances?.find((one) => one.id === name);
  // A way leads over the sites that it names, so those with an area are ground like the stated ones.
  const crossed: readonly string[] = (body.ways ?? []).flatMap(({ points }) => points.flatMap((point) => {
    if (typeof point !== "string" || body.anchors?.[point]) return [];
    const site = siteOf(point);
    return site && supportArea(site) ? [point] : [];
  }));
  const stated: readonly string[] = body.grounds ?? [];
  const grounds: readonly string[] = [...stated, ...new Set(crossed.filter((name) => !stated.includes(name)))];
  if (body.space || grounds.length) builder.landings.set(owner, spaceId);
  for (const name of grounds) builder.landings.set(qualify([id, name]), spaceId);
  return () => {
    const at = ["entries", id, "content"];
    builder.place([id], frame, model, body.prop);
    if (!body.space && !grounds.length && !body.ways?.length) return;
    const { surfaces = [], walkable = [] }: Partial<IAutoMovieSpace> = body.space ?? {};
    if (walkable.some((key) => !surfaces.some((s) => s.id === key)))
      report(new EnvironmentFault([...at, "space", "walkable"], "Unresolved walkable surface"));
    const taken = new Set<string>(surfaces.map((surface) => surface.id));
    const patches = [
      ...surfaces.flatMap((surface) => attempt([...at, "space", "surfaces", surface.id], () =>
        [environmentPatch(owner, spaceId, surface, frame, walkable.includes(surface.id))]) ?? []),
      ...grounds.flatMap((name, i) => attempt([...at, "grounds", i], () => {
        const site = siteOf(name);
        const area = site ? supportArea(site) : null;
        if (!area) throw new EnvironmentFault([], (site ? "The site has no area: " : "Missing site ") + name);
        if (taken.size === taken.add(name).size) throw new EnvironmentFault([], "Duplicate ground " + name);
        return [environmentPatch(owner, spaceId, { id: name, kind: "site", polygon: [...area.outline],
          height: { kind: "constant", value: 0 }, ...(site?.load !== undefined && { load: site.load }) }, world(area.frame), true)];
      }) ?? []),
    ];
    // The parts of the object are its body below the faces.
    builder.space(spaceId, body.space ? [id, body.space.id] : [id],
      model.scene.parts.length ? patches.map((patch) => ({ ...patch, depth: 0 })) : patches);
    if (!body.ways?.length) return;
    const names = new Set<string>();
    for (const way of body.ways) attempt([...at, "ways", way.id], () => {
      if (names.size === names.add(way.id).size)
        throw new EnvironmentFault([], "Duplicate way " + way.id);
      environmentWay(builder, id, way, frame, model, anchors, spaceId);
    });
  };
}
