import type {
  IAutoMoviePropSpec, IAutoMovieVector3, IAutoMovieWorldBounds,
} from "@automovie/interface";

import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import { placedExtent } from "../family/placedExtent";
import { restExtent } from "../model-runtime/restExtent";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import { rotateVector } from "../rotation/quaternion";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { dot } from "../vectors/vector3";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { supportProbes } from "./supportProbes";

export function environmentProps(state: IEnvironmentState): void {
  type Box = IAutoMovieWorldBounds;
  type V = IAutoMovieVector3;
  const axes = ["x", "y", "z"] as const;
  const errors: EnvironmentFault[] = [];
  const placements = new Map(state.layout.placements.map((p) => [p.id, p]));
  const staged = new Map(state.props.map((prop) => [prop.node, stage(prop)]));
  const contacts = new Map<string, Set<string>>();
  const eps = placeWeldDistance([...staged.values()].flatMap(({ box }) => [box.min, box.max]));
  for (const [id, row] of staged) {
    const { prop, path, box, transform } = row;
    const placement = prop.placement;
    if (!placement) continue;
    const exclusions = new Set<string>();
    for (const c of placement.clearance) {
      const at = [...path, "clearance", c.id];
      if (!c.id.trim() || exclusions.has(c.id)) errors.push(new EnvironmentFault(at, "Blank or repeated clearance id"));
      exclusions.add(c.id);
      if (!valid(c)) {
        errors.push(new EnvironmentFault(at, "A clearance needs positive spans"));
        continue;
      }
      const keep = placedExtent(c, transform);
      for (const [node, other] of staged) if (node !== id && overlap(keep, other.box))
        errors.push(new EnvironmentFault(at, 'clearance "' + c.id + '" intersects staged prop "' + node + '"'));
    }
    const seen: IPathTree<string, true> = { next: new Map() };
    const links = new Set<string>();
    contacts.set(id, links);
    const environments = new Set<string>();
    for (const [index, relation] of placement.relations.entries()) {
      const { kind, target } = relation;
      const at = [...path, "relations", index];
      // A prop stands in one space and fills one opening, whichever they are.
      const stated = pathNode(seen, kind === "in-space" || kind === "fill-opening" ? [kind] :
        [kind, ...Object.entries(target).sort(([a], [b]) => a.localeCompare(b)).flat()]);
      if (stated.value) errors.push(new EnvironmentFault(at, "Repeated prop relation"));
      stated.value = true;
      if (target.kind === "prop-affordance") {
        const host = staged.get(target.prop);
        const site = host?.prop.model.affordances?.find((item) => item.id === target.affordance);
        const expected = kind === "on-support" ? "stack-top" : kind === "attached" ? "socket" : kind === "suspended" ? "hook" : null;
        if (!host || host === row || !site || !expected || site.kind !== expected) {
          errors.push(new EnvironmentFault(at, "Select a compatible affordance on another staged prop"));
          continue;
        }
        links.add(target.prop);
        if (kind !== "on-support") continue;
        const pose = compose(host.transform, site.frame);
        const normal = rotateVector(pose.rotation, { x: 0, y: 1, z: 0 });
        if (!normal.y || !site.extent) continue;
        const world = preparePoint({ position: pose.translation, rotation: pose.rotation });
        const face = prepareVertices("x", "z")(site.extent.map((p) =>
          world({ x: p.x * pose.scale.x, y: 0, z: p.z * pose.scale.z })));
        const h = dot(normal, pose.translation);
        bearing(at, supportProbes(box, face, []), (p) => (h - normal.x * p.x - normal.z * p.z) / normal.y);
        continue;
      }
      const building = state.buildings.find((b) => b.id === target.environment);
      environments.add(target.environment);
      if (!building) {
        errors.push(new EnvironmentFault(at, "Unknown building " + target.environment));
        continue;
      }
      if (kind === "in-space" && target.kind === "space" && building.spaces.some((s) => s.id === target.space)) {
        const spaces = new Set([target.space]);
        for (const s of building.spaces) if (s.parent && spaces.has(s.parent)) spaces.add(s.id);
        const cells = building.spaces.filter((s) => spaces.has(s.id)).flatMap((s) => s.cells);
        if (cells.length && corners(box).some((p) => !cells.some((cell) =>
          cell.planes.every(({ normal, offset }) => dot(normal, p) <= offset + eps))))
          errors.push(new EnvironmentFault(at, "Footprint leaves " + target.space));
        continue;
      }
      if (kind === "on-support" && target.kind === "surface") {
        const patch = state.patches.find((p) => p.support.entryId === building.id && p.support.surfaceId === target.surface);
        if (patch) {
          const { boundary, holes } = patch.support;
          const ground = prepareGroundRule(patch.rule);
          bearing(at, supportProbes(box, boundary, holes), (p) => ground.height(p.x, p.z));
          continue;
        }
      }
      if (kind === "fill-opening" && target.kind === "opening") {
        const opening = building.openings.find((o) => o.id === target.opening);
        if (opening) {
          const extent = placements.get(building.id + "/" + opening.id)?.bounds;
          if (extent && axes.some((k) => box.min[k] < extent.min[k] - eps || box.max[k] > extent.max[k] + eps))
            errors.push(new EnvironmentFault(at, "Footprint exceeds opening fill"));
          continue;
        }
      }
      if (kind === "against-boundary" && target.kind === "boundary" &&
        building.boundaries.some((b) => b.id === target.boundary)) continue;
      if ((kind === "attached" || kind === "suspended") && target.kind === "element" &&
        building.elements.some((e) => e.id === target.element)) continue;
      errors.push(new EnvironmentFault(at, "Missing or incompatible building target for " + kind));
    }
    if (environments.size > 1) errors.push(new EnvironmentFault(path, "Placement cites multiple buildings"));

    function bearing(at: (string | number)[], points: V[], height: (p: V) => number): void {
      if (!points.length) errors.push(new EnvironmentFault(at, "No overlap with support"));
      else {
        const top = points.reduce((v, p) => Math.max(v, height(p)), -Infinity);
        const gap = box.min.y - top;
        if (Math.abs(gap) > eps) errors.push(new EnvironmentFault(at, "Support gap is " + gap + " m"));
      }
    }
  }
  const pending = new Set<string>();
  const visited = new Set<string>();
  for (const id of contacts.keys()) visit(id);
  for (const [id, a] of staged) if (a.prop.placement) for (const [other, b] of staged) {
    if (id === other || b.prop.placement && id > other || contacts.get(id)?.has(other) || contacts.get(other)?.has(id)) continue;
    if (overlap(a.box, b.box)) errors.push(new EnvironmentFault(a.path, "Occupancy intersects staged prop " + other));
  }
  if (errors.length) throw new AggregateError(errors);

  function visit(id: string): void {
    if (pending.has(id)) errors.push(new EnvironmentFault(staged.get(id)!.path, "Cyclic prop contact at " + id));
    if (visited.has(id)) return;
    pending.add(id);
    visited.add(id);
    for (const other of contacts.get(id) ?? []) visit(other);
    pending.delete(id);
  }

  function stage(prop: IAutoMoviePropSpec) {
    const { frame, path: occurrence } = placements.get(prop.node)!;
    const path = ["entries", occurrence[0], "content", ...occurrence.slice(1), "prop", "placement"];
    const transform = of(frame.position, frame.rotation);
    const footprint = prop.placement?.footprint;
    if (footprint && !valid(footprint)) errors.push(new EnvironmentFault([...path, "footprint"], "Expected positive spans"));
    const box = footprint && valid(footprint) ? placedExtent(footprint, transform) : prop.model.parts.length ?
      restExtent(prop.model.parts.map((part) => ({ geometry: part.geometry,
        transform: compose(transform, part.transform ?? identity()) }))) : { min: frame.position, max: frame.position };
    return { box, path, transform, prop };
  }

  function valid(box: Box): boolean {
    return axes.every((k) => box.min[k] < box.max[k]);
  }
  function overlap(a: Box, b: Box): boolean {
    return axes.every((k) => Math.min(a.max[k], b.max[k]) > Math.max(a.min[k], b.min[k]));
  }
  function corners({ min, max }: Box): V[] {
    const points: V[] = [];
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z])
      points.push({ x, y, z });
    return points;
  }
}
