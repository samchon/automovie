import type {
  IAutoMovieEnvironment, IAutoMovieEnvironmentAnchor, IAutoMovieEnvironmentEnclosed,
  IAutoMovieEnvironmentEntry, IAutoMovieEnvironmentHostOpening, IAutoMoviePlanarRegion,
  IAutoMovieRigidTransform, IAutoMovieVector3,
} from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { detachModelData } from "../model-runtime/detachModelData";
import { placeInRing } from "../planar-outline/placeInRing";
import { combineHostPlans } from "./combineHostPlans";
import { prepareCompose, prepareLocalPoint, preparePoint, prepareRelative } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion";
import { addScaled, cross, distance, dot, mean, normalize, subtract } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IRoomFace } from "./IRoomFace";
import { applyHollowedHostCutouts } from "./applyHollowedHostCutouts";
import { clipHostSupports } from "./clipHostSupports";
import { collectLayoutHosts } from "./collectLayoutHosts";
import { cutHostOpening } from "./cutHostOpening";
import { environmentFrame } from "./environmentFrame";
import { environmentPatch } from "./environmentPatch";
import { groundShape } from "./groundShape";
import { hostPrisms } from "./hostPrisms";
import { measureFaceArea3d } from "./measureFaceArea3d";
import { prepareHollowedMatter } from "./prepareHollowedMatter";
import { prepareHostMatterIndex } from "./prepareHostMatterIndex";
import { routeLink } from "./routeLink";
import { subtractHostCells } from "./subtractHostCells";

type Point = IAutoMovieVector3;
type Path = IAutoMovieEnvironmentAnchor["path"];
type Mouth = NonNullable<Parameters<typeof prepareHollowedMatter>[0]["mouths"]>[number];

/** Resolve cuts before this occurrence is copied into its parent. */
export function lowerHostOpenings(
  builder: IEnvironmentBuilder, source: IEnvironmentInput["source"], root: IAutoMovieRigidTransform,
  entries: ReadonlyMap<string, IAutoMovieEnvironmentEntry>, frames: IPathTree<string, IAutoMovieRigidTransform>,
  spaces: IAutoMovieEnvironment.ISpace[], digest: (value: unknown) => string,
  placements: IAutoMovieEnvironment.IPlacement[],
): void {
  const { state, qualify, report } = builder;
  const regions = new Map(state.regions?.map((r) => [r.spaceId, r]));
  const regionIndex = new Map(state.regions?.map((r, i) => [r.spaceId, i]));
  const specs = new Map<string, IAutoMovieEnvironmentEnclosed>();
  const roughness = new Map<string, IAutoMovieEnvironmentEnclosed.IRoughness>();
  const hollows = new Map<string, Map<string, IEnvironmentRegionRecord>>();
  const known = new Map(spaces.map((s, i) => [s.id, i]));
  const hosts = new Set<string>();
  for (const [id, entry] of entries) {
    if (entry.type !== "place") continue;
    const body = entry.content;
    const owner = qualify([id]);
    if (body.type === "enclosed") {
      specs.set(owner, body);
      if (body.roughness) roughness.set(owner, body.roughness);
    }
    if (body.type !== "mass" && body.type !== "terrain") continue;
    hosts.add(owner);
    if (!body.hollows?.length) continue;
    const group = new Map<string, IEnvironmentRegionRecord>();
    for (const [i, path] of body.hollows.entries()) {
      const region = regions.get(qualify(path));
      if (region) group.set(region.spaceId, region);
      else report(new EnvironmentFault(["entries", id, "content", "hollows", i],
        "Unknown hollowing region " + JSON.stringify(path),
        { kind: "alternatives", values: [...regions.values()].map((r) => r.path.join("/")) }));
    }
    if (group.size) hollows.set(id, group);
  }
  if (!source.openings?.length && !hollows.size && !specs.size) return;
  const bodies = new Map(placements.map((p) => [p.id, p]));
  const mouths = new Map<string, Mouth[]>();
  const cutters = new Map<string, Point[][]>();
  const topCuts = new Map<string, IAutoMoviePlanarRegion[]>();
  const accepted = new Map<string, {
    readonly id: string;
    readonly plans: readonly IAutoMoviePlanarRegion[];
    readonly minX: number;
    readonly maxX: number;
    readonly minY: number;
    readonly maxY: number;
  }[]>();
  const faceCuts = new Map<string, IRoomFace["openings"][number][]>();
  const layouts = hollows.size || source.openings?.length || [...specs.values()].some((s) => s.openings?.length)
    ? collectLayoutHosts(state, entries, frames, qualify) : [];
  const index = prepareHostMatterIndex(layouts);
  const reverse = new Map<string, string | null>();
  const connections: (() => void)[] = [];
  const floorsCut = new Map<string, IAutoMoviePlanarRegion[]>();
  const byRoom = new Map(state.rooms.map((r) => [r.spaceId, r]));
  const xy = ({ x, z }: Point) => ({ x, y: z });
  for (const region of regions.values()) {
    const list = specs.get(region.spaceId)?.openings;
    if (list) lower(list, region);
  }
  if (source.openings) lower(detachModelData<IAutoMovieEnvironmentHostOpening[]>(source.openings));

  for (const [i, room] of state.rooms.entries()) {
    const space = spaces[known.get(room.spaceId)!];
    if (!space || !faceCuts.size) continue;
    const owner = space.path[0];
    const faces = room.faces.map((face) => {
      const key = JSON.stringify([owner, face.id]);
      const cuts = faceCuts.get(key) ?? (face.kind === "wall" ? undefined :
        faceCuts.get(JSON.stringify([owner, face.id.replace(/\/\d+$/, "")])));
      if (!cuts?.length) return face;
      const openings = cuts.flatMap((cut) => {
        const to = cut.to === room.spaceId ? reverse.get(cut.id) ?? null : cut.to;
        if (face.kind === "wall" || face.normal.y === 0) {
          const outline = cut.outline.map((p) => addScaled(p, face.normal, dot(face.normal, subtract(face.outline[0]!, p))));
          if (measureFaceArea3d(outline, face.normal) < 0) outline.reverse();
          return [{ ...cut, outline, to }];
        }
        const intersection = combineHostPlans([{ outer: face.outline.map(xy), holes: face.holes.map((h) => h.map(xy)) }],
          [{ outer: cut.outline.map(xy) }], "intersection");
        const base = face.outline[0]!;
        const n = face.normal;
        if (face.kind === "floor") {
          let rows = floorsCut.get(room.spaceId);
          if (!rows) floorsCut.set(room.spaceId, rows = []);
          rows.push(...intersection.value ?? []);
        }
        return (intersection.value ?? []).map(({ outer }) => {
          const outline = outer.map(({ x, y: z }) => ({ x, z,
            y: base.y - (n.x * (x - base.x) + n.z * (z - base.z)) / n.y }));
          if (measureFaceArea3d(outline, n) < 0) outline.reverse();
          return { ...cut, outline, to };
        });
      });
      return { ...face, openings: [...face.openings, ...openings] };
    });
    state.rooms[i] = { ...room, faces };
    byRoom.set(room.spaceId, state.rooms[i]!);
    const region = regions.get(room.spaceId);
    if (region) {
      const next = { ...region, faces };
      regions.set(room.spaceId, next);
      if (state.regions) state.regions[regionIndex.get(room.spaceId)!] = next;
    }
  }
  const floors = new Map<string, IEnvironmentState.IPatch[]>();
  clipHostSupports(state, spaces, floorsCut, digest);
  for (const connect of connections) connect();
  for (const patch of state.patches) {
    const { support } = patch;
    if (!regions.has(support.spaceId)) continue;
    let group = floors.get(support.spaceId);
    if (!group) floors.set(support.spaceId, group = []);
    group.push(patch);
  }

  const drawn = new Set<string>();
  for (const [id, entry] of entries) {
    if (entry.type !== "place") continue;
    const body = entry.content;
    if (body.type !== "terrain" && body.type !== "mass") continue;
    const group = hollows.get(id);
    const cuts = topCuts.get(id);
    if (!group && !cuts) continue;
    const owner = qualify([id]);
    const placement = bodies.get(body.type === "mass" ? qualify([id, "facade"]) : owner);
    if (!placement) continue;
    const patches: IEnvironmentState.IPatch[] = [];
    const host = index.byId.get(id);
    if (body.type === "mass" && host?.outline) {
      const plans = combineHostPlans([{ outer: host.outline, holes: host.holes }], cuts ?? [], "difference");
      const ring = (points: IAutoMoviePlanarRegion["outer"]) => points.map(({ x, y }) => ({ x, y: body.height, z: y }));
      for (const [i, plan] of (plans.value ?? []).entries())
        patches.push(environmentPatch(owner, owner, {
          id: "top/" + i, kind: "floor", polygon: ring(plan.outer), holes: plan.holes?.map(ring),
          height: { kind: "constant", value: body.height }, material: body.finish.material,
        }, placement.frame, true, false, undefined, builder.layerFrame));
    }
    if (group && placement.bounds) {
      const matched = [...group.keys()].map((key) => regions.get(key)!);
      const bounds = placement.bounds;
      const hollowed = prepareHollowedMatter({
        hostId: owner, hostBounds: body.type === "terrain" ?
          { min: { ...bounds.min, y: -Infinity }, max: bounds.max } : bounds,
        regions: matched, roughnessBySpaceId: roughness, mouths: mouths.get(id),
      });
      for (const fault of hollowed.faults) report(fault);
      const { floorLayers, surfaces, mouths: rims, unexpectedOpenEdges } = hollowed;
      state.hollows?.push({ floorLayers, surfaces, mouths: rims, unexpectedOpenEdges,
        get separations() { return hollowed.separations; } });
      patches.push(...applyHollowedHostCutouts(builder, id, matched, hollowed, specs, floors, drawn,
        body.type === "mass" ? cells(placement.id) : undefined,
        body.type === "mass" && body.outline.type === "polygon" && host?.outline
          ? { frame: placement.frame, plan: { outer: host.outline, holes: host.holes } }
          : undefined));
    }
    const at = known.get(owner);
    if (at === undefined) builder.space(owner, [id], patches);
    else {
      const existing = spaces[at]!;
      spaces[at] = { ...existing, surfaces: [...existing.surfaces, ...patches.map((p) => p.support.surfaceId)] };
      for (const patch of patches) {
        state.patches.push(patch);
        state.collisions.push(groundShape(patch, digest));
      }
    }
  }
  for (const [spaceId, region] of regions) {
    if (!specs.get(spaceId)?.sweep || drawn.has(spaceId)) continue;
    const shell = prepareHollowedMatter({ hostId: spaceId, hostBounds: region.bounds,
      regions: [region], roughnessBySpaceId: roughness });
    for (const fault of shell.faults) report(fault);
    applyHollowedHostCutouts(builder, null, [region], shell, specs, floors, drawn, undefined);
  }
  subtractHostCells(state, placements, cutters);

  function cells(id: string): Point[][] {
    let bucket = cutters.get(id);
    if (!bucket) cutters.set(id, bucket = []);
    return bucket;
  }

  function lower(list: readonly IAutoMovieEnvironmentHostOpening[], region?: IEnvironmentRegionRecord): void {
    const seen = new Set<string>();
    const entryId = region?.path[0] ?? source.id;
    const prefix = region ? ["entries", entryId, "content", "openings"] : ["openings"];
    for (const [i, raw] of list.entries()) {
      const at = [...prefix, i];
      if (seen.has(raw.id)) {
        report(new EnvironmentFault([...at, "id"], "Duplicate opening " + raw.id));
        continue;
      }
      seen.add(raw.id);
      const from = raw.from && qualify(raw.from);
      const to = raw.to && qualify(raw.to);
      let missing = false;
      for (const [side, key] of [["from", from], ["to", to]] as const)
        if (key !== null && !known.has(key) && !hosts.has(key)) {
          report(new EnvironmentFault([...at, side], "Unknown opening destination " + key));
          missing = true;
        }
      if (missing) continue;
      const opening = raw.host ? { ...raw, host: { ...raw.host,
        frame: prepareCompose(region?.frame ?? root)(raw.host.frame) } } : raw;
      const path: Path = region ? [region.path[0], "openings", opening.id] : ["openings", opening.id];
      const cut = builder.attempt([...at, "fill"], () => cutHostOpening({
        builder, entryId, opening, path, hosts: layouts, hostIndex: index, basePath: at,
      }));
      if (!cut) continue;
      for (const fault of cut.faults) report(fault);
      if (!cut.applied || !cut.frame || !cut.clipped?.length) continue;
      const host = index.byId.get(cut.hostId);
      const id = host?.owner;
      const group = id && hollows.get(id);
      const target = group ? ((from && group.get(from)) || (to && group.get(to))) : undefined;
      const frame = cut.frame;
      const world = preparePoint(frame);
      const half = ((opening.host && opening.cutDepth) ?? opening.host?.thickness ?? host?.thickness ?? 0) / 2;
      const key = qualify(path);
      reverse.set(key, from);
      let start = world({ x: 0, y: 0, z: -half });
      let end = world({ x: 0, y: 0, z: half });
      let width = cut.passage?.x ?? cut.width;
      let height = cut.passage?.y ?? cut.height;
      const prisms: Point[][] = [];
      const local = prepareLocalPoint(frame);
      const shaft = target && !opening.host && host?.type === "slab" ? target : undefined;
      const ceiling = shaft?.faces.find((face) => face.kind === "ceiling");
      const lid = ceiling?.outline ?? shaft?.openSides.find((side) => side.id === "top")?.outline;
      const plans = lid ? combineHostPlans(cut.clipped, [{
        outer: lid.map(local), holes: ceiling?.holes.map((ring) => ring.map(local)),
      }], "intersection").value : cut.clipped;
      if (!plans?.length || (shaft && !lid)) {
        report(new EnvironmentFault([...at, "outline"], "The shaft misses the named gallery"));
        continue;
      }
      const ring = plans[0]!.outer;
      const xs = ring.map((p) => p.x);
      const ys = ring.map((p) => p.y);
      const left = Math.min(...xs);
      const right = Math.max(...xs);
      const bottom = Math.min(...ys);
      const top = Math.max(...ys);
      const center = { x: (left + right) / 2, y: bottom, z: 0 };
      width = Math.min(width, right - left);
      height = Math.min(height, top - bottom);
      let anchor = prepareCompose(frame)(environmentFrame(center));
      if (target && opening.host?.type === "wall" && host?.type === "slab") {
        const side = target.openSides.find((s) => s.outline?.length === 4 &&
          distance(mean(s.outline), frame.position) <= Math.max(cut.width, cut.height) / 2);
        if (!side?.outline) {
          report(new EnvironmentFault([...at, "host"], "The bore misses the named region's open side"));
          continue;
        }
        const [a, b, , d] = side.outline;
        const across = normalize(subtract(b!, a!));
        const up = normalize(subtract(d!, a!));
        const out = normalize(cross(up, across));
        const w = distance(a!, b!);
        width = Math.min(width, w);
        height = Math.min(height, distance(a!, d!));
        const foot = addScaled(a!, across, w / 2);
        const outer = addScaled(foot, out, 2 * half);
        const exit = prepareLocalPoint(host.frame)(outer);
        const rounding = placeWeldDistance([outer, host.frame.position]);
        if (host.outline && placeInRing(exit, host.outline, rounding) === 1 &&
          !host.holes?.some((hole) => placeInRing(exit, hole, rounding) >= 0)) {
          report(new EnvironmentFault([...at, "host", "thickness"], "The bore stops inside the host"));
          continue;
        }
        const points = [foot, outer].flatMap((p) => [-width / 2, width / 2].flatMap((x) =>
          [0, height].map((y) => addScaled(addScaled(p, across, x), up, y))));
        prisms.push(points);
        start = outer;
        end = foot;
        anchor = { ...frame, position: foot };
      } else {
        const slab = id && entries.get(id);
        const roof = slab && slab.type === "place" && slab.content.type === "building" &&
          host?.faceId?.startsWith("roofs/") && host.placements?.[0];
        const roofBounds = roof && bodies.get(roof)?.bounds;
        const low = roofBounds ? Math.min(local(roofBounds.min).z, local(roofBounds.max).z) : -half;
        const high = roofBounds ? Math.max(local(roofBounds.min).z, local(roofBounds.max).z) : half;
        const base = lid?.map(local);
        const n = base && cross(subtract(base[1]!, base[0]!), subtract(base[2]!, base[0]!));
        const depth = ({ x, y }: { x: number; y: number }): number => base && n && n.z !== 0
          ? base[0]!.z - ((x - base[0]!.x) * n.x + (y - base[0]!.y) * n.y) / n.z : high;
        const middle = shaft ? { ...center, y: (bottom + top) / 2 } : center;
        start = world({ ...middle, z: low });
        end = world({ ...middle, z: depth(middle) });
        const mass = id && !shaft && !opening.host && slab && slab.type === "place" &&
          slab.content.type === "mass" ? bodies.get(qualify([id, "facade"])) : undefined;
        const solid = mass && preparePoint(mass.frame);
        for (const plan of plans) {
          const finish = (p: { x: number; y: number }) => world({ ...p, z: depth(p) });
          prisms.push(...hostPrisms(plan, (p) => solid
            ? [solid({ x: p.x, y: 2 * half, z: p.y }), solid({ x: p.x, y: 0, z: p.y })]
            : [world({ ...p, z: low }), finish(p)]));
          if (shaft && ceiling) {
            const faceKey = JSON.stringify([shaft.path[0], ceiling.id]);
            let bucket = faceCuts.get(faceKey);
            if (!bucket) faceCuts.set(faceKey, bucket = []);
            bucket.push({ id: key, outline: plan.outer.map(finish), to: qualify([id!]),
              placement: cut.model ? key : null });
          }
          if (host?.faceId && id) {
            const faceKey = JSON.stringify([id, host.faceId]);
            let bucket = faceCuts.get(faceKey);
            if (!bucket) faceCuts.set(faceKey, bucket = []);
            bucket.push({ id: key, outline: plan.outer.map((p) => world({ ...p, z: 0 })), to,
              placement: cut.model ? key : null });
          }
        }
        // Support and overlap belong to the actual host, even when an
        // opening supplies its own frame. Project along the cut direction
        // to the exterior skin before combining named apertures.
        let footprints = plans;
        if (host && opening.host && host.type !== "hillside") {
          const relative = prepareRelative(host.frame)(frame);
          const direction = rotateVector(relative.rotation, { x: 0, y: 0, z: 1 });
          const project = preparePoint(relative);
          const skin = (p: { x: number; y: number }) => {
            const q = project({ ...p, z: 0 });
            const t = (-host.thickness / 2 - q.z) / direction.z;
            return { x: q.x + t * direction.x, y: q.y + t * direction.y };
          };
          footprints = plans.map((p) => ({ outer: p.outer.map(skin), holes: p.holes?.map((h) => h.map(skin)) }));
        }
        if (host && host.type !== "hillside") {
          let previous = accepted.get(host.id);
          if (!previous) accepted.set(host.id, previous = []);
          let minX: number = Infinity;
          let maxX: number = -Infinity;
          let minY: number = Infinity;
          let maxY: number = -Infinity;
          for (const plan of footprints) {
            for (const pt of plan.outer) {
              if (pt.x < minX) minX = pt.x;
              if (pt.x > maxX) maxX = pt.x;
              if (pt.y < minY) minY = pt.y;
              if (pt.y > maxY) maxY = pt.y;
            }
          }
          for (const earlier of previous) {
            if (
              earlier.maxX < minX ||
              maxX < earlier.minX ||
              earlier.maxY < minY ||
              maxY < earlier.minY
            )
              continue;
            const common = combineHostPlans(earlier.plans, footprints, "intersection");
            if (common.value?.length)
              report(new EnvironmentFault([...at, "outline"],
                `Opening "${opening.id}" overlaps "${earlier.id}" on "${host.id}"`));
          }
          previous.push({ id: opening.id, plans: footprints, minX, maxX, minY, maxY });
        }
        if (id && slab && slab.type === "place" && slab.content.type === "mass") {
          let tops = topCuts.get(id);
          if (!tops) topCuts.set(id, tops = []);
          tops.push(...footprints);
        }
      }
      for (const placement of host?.placements ?? []) cells(placement).push(...prisms);
      if (target && id) {
        let list = mouths.get(id);
        if (!list) mouths.set(id, list = []);
        list.push({ id: opening.id, spaceId: target.spaceId, center: opening.host ? frame.position : end,
          radius: Math.sqrt(width * width + height * height) / 2 });
      }
      state.anchors.push({ path, frame: anchor });
      if (cut.model) {
        builder.place(path, anchor, cut.model, undefined, [], false, true);
        const passageWidth = cut.passage && height > 0
          ? Math.max(0, Math.min(width, cut.passage.x - 2 * Math.abs(cut.passage.z))) : 0;
        pathNode(state.fixtures, path).value = {
          id: key, entryId: key, frame: anchor, jointIds: cut.leaves.map((leaf) => leaf.id),
          stops: null, passageWidth,
        };
      }
      if (!cut.passage || width <= 0 || height <= 0) continue;
      const owner = id ? qualify([id]) : region?.spaceId ?? source.id;
      const first = from ?? owner;
      const second = to ?? owner;
      if (target && from === target.spaceId) [start, end] = [end, start];
      const mouth = target && id;
      const suffix = "/mouths/" + key.slice(key.lastIndexOf("/") + 1);
      const a = { id: mouth ? first + suffix : key, spaceId: first, kind: "opening" as const,
        width, height, frame: { ...anchor, position: start } };
      const b = { ...a, id: mouth ? second + suffix : key + "/to", spaceId: second,
        frame: { ...anchor, position: end } };
      connections.push(() => {
        if (host?.roomId && from && to) {
          // A floor and the ceiling beneath it are independent solids.
          const other = host.roomId === to ? from : to;
          const opposite = host.faceId?.endsWith("/floor") ? "ceiling" : "floor";
          const barrier = byRoom.get(other)?.faces.filter((f) => f.kind === opposite) ?? [];
          for (const face of barrier) {
            const obstacles = combineHostPlans([{ outer: face.outline.map(xy), holes: face.holes.map((h) => h.map(xy)) }],
              face.openings.map((o) => ({ outer: o.outline.map(xy) })), "difference").value;
            const aperture = { outer: ring.map((p) => xy(world({ ...p, z: 0 }))) };
            if (!obstacles || combineHostPlans(obstacles, [aperture], "intersection").value?.length) return;
          }
        }
        if (first === second) state.portals.push(a);
        else routeLink(state, key, a, b, [{ kind: start.y === end.y ? "level" : "grade",
          width, height, points: [start, end], availableStart: null, spaceId: second, surfaceId: null }],
          "both", cut.leaves.length ? key : null);
      });
    }
  }
}
