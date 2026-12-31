import type {
  IAutoMovieEnvironmentObject,
  IAutoMovieModelPlace,
  IAutoMovieSpace,
} from "@automovie/interface";

import { partFrameToTransform } from "../part-model/partFrameToTransform";
import { partPlanarRegion } from "../planar-region/partPlanarRegion";
import { prepareCompose } from "../rigid-transforms/rigidTransform";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentCopies } from "./environmentCopies";
import { environmentWay } from "./environmentWay";
import { layGround } from "./layGround";
import { supportArea } from "./supportArea";

/** Stand a model in its place, with the faces that carry others and the ways that it offers. */
export function environmentObject(
  builder: IEnvironmentBuilder, id: string, body: IAutoMovieEnvironmentObject, { frame, anchors }: IEnvironmentKind.IPlaced,
): () => void {
  const { attempt, publish, qualify, report } = builder;
  const world = prepareCompose(frame);
  for (const [name, own] of anchors) publish([id, name], world(own));
  const copies = environmentCopies(body.model);
  if (copies) {
    const at = ["entries", id, "content", "model"];
    if ("part" in body.model && body.model.course)
      throw new EnvironmentFault([...at, "course"], "An object cannot use both copies and a course.");
    const seen = new Set<string>();
    const models = new Map<typeof copies[number]["model"], ReturnType<typeof builder.lookup>>();
    const emit: (() => void)[] = [];
    for (const { key, frame: own, index, model: use } of copies) {
      const field = [...at, "copies", index];
      attempt(field, () => {
        if (!key || seen.has(key)) throw new EnvironmentFault([...field, "key"], "Missing or duplicate copy key");
        seen.add(key);
        if (!own) throw new EnvironmentFault([...field, "frame"], "A placed copy needs a frame");
        const transform = partFrameToTransform(own);
        const placed = world({ position: transform.translation, rotation: transform.rotation });
        const path = [id, key] as const;
        const model = models.get(use) ?? builder.lookup(id, use);
        models.set(use, model);
        publish(path, placed);
        builder.sites(path, placed, model);
        emit.push(() => builder.place(path, placed, model, body.prop, [index]));
      });
    }
    if (copies.length && (body.space || body.grounds?.length || body.ways?.length))
      report(new EnvironmentFault(at, "An object with copies needs separate spaces for its ground and ways."));
    return () => { for (const place of emit) place(); };
  }
  if (body.model && typeof body.model === "object" && "part" in body.model && body.model.course !== undefined) {
    report(
      new EnvironmentFault(
        ["entries", id, "content", "model", "course"],
        "An environment object placement cannot declare a course; declare copies or place the course inside an assembly.",
      ),
    );
    return () => {};
  }
  const model = builder.lookup(id, body.model);
  const owner: string = qualify([id]);
  const spaceId: string = body.space ? qualify([id, body.space.id]) : owner;
  const siteOf = (name: string): IAutoMovieModelPlace | undefined =>
    model.scene.affordances?.find((one) => one.id === name);
  // Only a floor way makes a named site into walkable ground.
  const crossed: readonly string[] = (body.ways ?? []).flatMap(({ points, support = "floor" }) =>
    support !== "floor" ? [] : points.flatMap((point) => {
      if (typeof point !== "string" || (body.anchors && Object.hasOwn(body.anchors, point))) return [];
      const site = siteOf(point);
      return site && supportArea(site) ? [point] : [];
    }),
  );
  const stated: readonly string[] = body.grounds ?? [];
  const grounds: readonly string[] = [
    ...stated,
    ...new Set(crossed.filter((name) => !stated.includes(name))),
  ];
  if (body.space || grounds.length) builder.landings.set(owner, spaceId);
  for (const name of grounds)
    builder.landings.set(qualify([id, name]), spaceId);
  return () => {
    const at = ["entries", id, "content"];
    builder.place([id], frame, model, body.prop);
    if (!body.space && !grounds.length && !body.ways?.length) return;
    const { surfaces = [], walkable = [] }: Partial<IAutoMovieSpace> = body.space ??
      {};
    if (walkable.some((key) => !surfaces.some((s) => s.id === key)))
      report(new EnvironmentFault([...at, "space", "walkable"], "Unresolved walkable surface"));
    const taken = new Set<string>(surfaces.map((surface) => surface.id));
    // The parts of the object are its body below the faces.
    const depth = model.scene.parts.length ? { depth: 0 } : {};
    const patches: IEnvironmentState.IPatch[] = [];
    function lay(
      ground: Omit<IEnvironmentState.IGround, "entryId" | "spaceId">,
    ): void {
      const whole: IEnvironmentState.IGround = {
        ...ground,
        ...depth,
        entryId: owner,
        spaceId,
      };
      const patch = layGround(whole, frame, model.scene.affordances ?? [], builder.layerFrame);
      // A joint can still bring a site down that stands upright now.
      if (patch) patches.push(patch);
      else if (!model.joints.length)
        throw new EnvironmentFault([], `The site stands upright and bears nothing: ${ground.surface.id}`);
      builder.state.grounds.push(whole);
    }
    for (const surface of surfaces) attempt([...at, "space", "surfaces", surface.id], () => {
      const flat = (ring: readonly { x: number; z: number }[]) => ring.map((
        { x, z },
      ) => ({ x, y: z }));
      const plan = partPlanarRegion({ outer: flat(surface.polygon), holes: (surface.holes ?? []).map(flat) }, surface.id);
      if (!plan.success)
        report(new EnvironmentFault([...at, "space", "surfaces", surface.id, "polygon"], plan.errors[0]!.reason));
      lay({ surface, walkable: walkable.includes(surface.id) });
    });
    for (const [i, name] of grounds.entries()) attempt([...at, "grounds", i], () => {
      const site = siteOf(name);
      const area = site ? supportArea(site) : null;
      if (!area)
        throw new EnvironmentFault([], (site ? "The site has no area: " : "Missing site ") + name);
      if (taken.size === taken.add(name).size)
        throw new EnvironmentFault([], "Duplicate ground " + name);
      lay({ site: name, walkable: true, surface: { id: name, kind: "site", polygon: [...area.outline],
        height: { kind: "constant", value: 0 }, ...(site?.load !== undefined && { load: site.load }) } });
    });
    builder.space(spaceId, body.space ? [id, body.space.id] : [id], patches);
    if (!body.ways?.length) return;
    const names = new Set<string>();
    for (const way of body.ways) attempt([...at, "ways", way.id], () => {
      if (names.size === names.add(way.id).size)
        throw new EnvironmentFault([], "Duplicate way " + way.id);
      environmentWay(builder, id, way, frame, model, anchors, spaceId);
    });
  };
}
