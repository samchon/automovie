import type {
  IAutoMoviePropSpec,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import { placedExtent } from "../family/placedExtent";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { restExtent } from "../model-runtime/restExtent";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import { rotateVector } from "../rotation/quaternion";
import { distance, dot } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IBorneThing } from "./IBorneThing";
import type { IEnvironmentState } from "./IEnvironmentState";
import { affordanceContact } from "./affordanceContact";
import { collisionIndex } from "./collisionIndex";
import { contactMisfit } from "./contactMisfit";
import { lineProbes } from "./lineProbes";
import { prepareSupportProbes } from "./prepareSupportProbes";
import { shareGroundRules } from "./shareGroundRules";
import { supportLoads } from "./supportLoads";

/** Measure how staged props bear, weigh, hang and keep clear. Each stands as staged either way. */
export function environmentProps(
  state: IEnvironmentState,
  report: (fault: EnvironmentFault) => void,
  origins: ReadonlyMap<string, readonly string[]> = new Map(),
): void {
  type Box = IAutoMovieWorldBounds;
  type V = IAutoMovieVector3;
  const axes = ["x", "y", "z"] as const;
  const errors: EnvironmentFault[] = [];
  const placements = new Map(state.layout.placements.map((p) => [p.id, p]));
  const staged = new Map(state.props.map((prop) => [prop.node, stage(prop)]));
  const contacts = new Map<string, Set<string>>();
  const borne = new Map<string, IBorneThing>();
  const eps = placeWeldDistance(
    [...staged.values()].flatMap(({ box }) => [box.min, box.max]),
  );
  const near = collisionIndex(
    [...staged].map(([node, { box }]) => ({ node, bounds: box })),
  );
  /** What a surface that something is declared to stand on holds up, and where. */
  const grounds = new Map<IEnvironmentState.IPatch, {
    readonly probes: ReturnType<typeof prepareSupportProbes>;
    readonly height: (p: V) => number;
  }>();
  const groundOf = shareGroundRules();
  for (const [id, row] of staged) {
    const { prop, path, box, transform } = row;
    const placement = prop.placement;
    if (!placement) continue;
    const exclusions = new Set<string>();
    for (const c of placement.clearance) {
      const at = [...path, "clearance", c.id];
      if (!c.id.trim() || exclusions.has(c.id))
        errors.push(new EnvironmentFault(at, "Blank or repeated clearance id"));
      exclusions.add(c.id);
      if (!valid(c)) {
        errors.push(
          new EnvironmentFault(at, "A clearance needs positive spans"),
        );
        continue;
      }
      const keep = placedExtent(c, transform);
      for (const { node, bounds } of near(keep)) if (
        node !== id &&
        overlap(keep, bounds)
      )
        errors.push(new EnvironmentFault(at, 'clearance "' + c.id + '" intersects staged prop "' + node + '"'));
    }
    const seen: IPathTree<string, true> = { next: new Map() };
    const links = new Set<string>();
    contacts.set(id, links);
    const bearers: IBorneThing.IBearer[] = [];
    borne.set(id, {
      mass: prop.model.body?.mass ?? 0,
      area: (box.max.x - box.min.x) * (box.max.z - box.min.z),
      bearers,
    });
    const environments = new Set<string>();
    for (const [index, relation] of placement.relations.entries()) {
      const { kind, target } = relation;
      const at = [...path, "relations", index];
      // A prop stands in one space and fills one opening, whichever they are.
      const stated = pathNode(
        seen,
        kind === "in-space" || kind === "fill-opening"
          ? [kind]
          : [
              kind,
              ...Object.entries(target).sort(([a], [b]) => a.localeCompare(b)).flat(),
            ],
      );
      if (stated.value)
        errors.push(new EnvironmentFault(at, "Repeated prop relation"));
      stated.value = true;
      if ((relation.site !== undefined || relation.free) &&
        (target.kind !== "prop-affordance" ||
          kind !== "attached" && (kind !== "suspended" ||
          relation.free)))
        errors.push(new EnvironmentFault(at, "Only a prop attached to or suspended from another prop meets it by a site"));
      if (target.kind === "prop-affordance") {
        const host = staged.get(target.prop);
        const site = host?.prop.model.affordances?.find(
          (item) => item.id === target.affordance,
        );
        if (
          !host ||
          host === row ||
          !site ||
          kind !== "on-support" && kind !== "attached" && kind !== "suspended"
        ) {
          errors.push(
            new EnvironmentFault(
              at,
              "Select an affordance on another staged prop",
            ),
          );
          continue;
        }
        links.add(target.prop);
        bearers.push({
          id: target.prop + "/" + site.id,
          host: target.prop,
          at,
          most: site.load ?? null,
          pressure: null,
        });
        const pose = compose(host.transform, site.frame);
        if (kind !== "on-support") {
          if (relation.site === undefined) continue;
          const own = prop.model.affordances?.find(
            (item) => item.id === relation.site,
          );
          if (!own)
            errors.push(new EnvironmentFault([...at, "site"], "Name an affordance of the prop itself"));
          else {
            const { place, turn } = contactMisfit(
              compose(transform, own.frame),
              pose,
              relation.free,
              distance(box.min, box.max),
            );
            if (place > eps || kind === "attached" && turn > eps)
              errors.push(new EnvironmentFault(at, kind === "attached" && turn > eps ?
                "The site is turned against the cited one by " + turn + " m over the prop's size" :
                "The site lies " + place + " m from the cited one"));
          }
          continue;
        }
        const world = preparePoint({
          position: pose.translation,
          rotation: pose.rotation,
        });
        const { points, normal: outward, lift } = affordanceContact(site);
        const placed = points.map((p) =>
          world({
            x: p.x * pose.scale.x,
            y: p.y * pose.scale.y,
            z: p.z * pose.scale.z,
          }),
        );
        if (outward === null) {
          // Every stretch of a bent line may carry it.
          const probes = placed.length < 2
            ? lineProbes(box, placed)
            : placed.slice(1).flatMap((p, i) =>
                lineProbes(box, [placed[i]!, p]),
              );
          bearing(at, probes, (p) => p.y + lift);
          continue;
        }
        const normal = rotateVector(pose.rotation, outward);
        if (!normal.y) continue;
        const face = prepareVertices("x", "z")(placed);
        const h = dot(normal, placed[0]!);
        bearing(
          at,
          prepareSupportProbes(face, [])(box),
          (p) => (h - normal.x * p.x - normal.z * p.z) / normal.y,
        );
        continue;
      }
      const building = state.layers.find((b) => b.id === target.environment);
      environments.add(target.environment);
      if (!building) {
        errors.push(
          new EnvironmentFault(at, "Unknown building " + target.environment),
        );
        continue;
      }
      if (
        kind === "in-space" &&
        target.kind === "space" &&
        building.spaces.some((
        s,
      ) => s.id === target.space)
      ) {
        const spaces = new Set([target.space]);
        for (const s of building.spaces)
          if (s.parent && spaces.has(s.parent)) spaces.add(s.id);
        const cells = building.spaces.filter((s) => spaces.has(s.id)).flatMap(
          (s) => s.cells,
        );
        if (cells.length && corners(box).some((p) => !cells.some((cell) =>
          cell.planes.every(({ normal, offset }) => dot(normal, p) <= offset + eps))))
          errors.push(new EnvironmentFault(at, "Footprint leaves " + target.space));
        continue;
      }
      if (kind === "on-support" && target.kind === "surface") {
        const patch = state.patches.find(
          (p) => p.support.entryId === building.id && p.support.surfaceId === target.surface,
        );
        if (patch) {
          const { boundary, holes, surfaceId, load, pressure } = patch.support;
          bearers.push({ id: surfaceId, host: null, at, most: load, pressure });
          let ground = grounds.get(patch);
          if (!ground) {
            const { height } = groundOf(patch.rule);
            ground =
              { probes: prepareSupportProbes(boundary, holes, patch.rule), height: (
              p,
            ) => height(p.x, p.z) };
            grounds.set(patch, ground);
          }
          bearing(at, ground.probes(box), ground.height);
          continue;
        }
      }
      if (kind === "fill-opening" && target.kind === "opening") {
        const opening = building.openings.find((o) => o.id === target.opening);
        if (opening) {
          const extent = placements.get(building.id + "/" + opening.id)?.bounds;
          if (
            extent &&
            axes.some((k) => box.min[k] < extent.min[k] - eps || box.max[k] > extent.max[k] + eps)
          )
            errors.push(new EnvironmentFault(at, "Footprint exceeds opening fill"));
          continue;
        }
      }
      if (kind === "against-boundary" && target.kind === "boundary" &&
        building.boundaries.some((b) => b.id === target.boundary)) continue;
      if ((kind === "attached" ||
        kind === "suspended") && target.kind === "element" &&
        building.elements.some((e) => e.id === target.element)) continue;
      errors.push(
        new EnvironmentFault(
          at,
          "Missing or incompatible building target for " + kind,
        ),
      );
    }
    if (environments.size > 1)
      errors.push(new EnvironmentFault(path, "Placement cites multiple buildings"));

    function bearing(
      at: (string | number)[],
      points: V[],
      height: (p: V) => number,
    ): void {
      if (!points.length)
        errors.push(new EnvironmentFault(at, "No overlap with support"));
      else {
        const top = points.reduce((v, p) => Math.max(v, height(p)), -Infinity);
        const gap = box.min.y - top;
        if (Math.abs(gap) > eps)
          errors.push(new EnvironmentFault(at, "Support gap is " + gap + " m"));
      }
    }
  }
  errors.push(...supportLoads(borne));
  const pending = new Set<string>();
  const visited = new Set<string>();
  for (const id of contacts.keys()) visit(id);
  for (const [id, a] of staged) if (a.prop.placement) for (
    const { node: other, bounds } of
    near(a.box)
  ) {
    if (
      id === other ||
      staged.get(other)!.prop.placement && id > other ||
      contacts.get(id)?.has(other) ||
      contacts.get(other)?.has(id)
    )
      continue;
    if (overlap(a.box, bounds))
      errors.push(new EnvironmentFault(a.path, "Occupancy intersects staged prop " + other));
  }
  for (const fault of errors) report(fault);

  function visit(id: string): void {
    if (pending.has(id))
      errors.push(new EnvironmentFault(staged.get(id)!.path, "Cyclic prop contact at " + id));
    if (visited.has(id)) return;
    pending.add(id);
    visited.add(id);
    for (const other of contacts.get(id) ?? []) visit(other);
    pending.delete(id);
  }

  function stage(prop: IAutoMoviePropSpec) {
    const { frame, path: occurrence } = placements.get(prop.node)!;
    const origin = origins.get(prop.node);
    const local = origin ? occurrence.slice(origin.length - 2) : occurrence;
    const path = [
      ...origin ?? [],
      "entries",
      local[0]!,
      "content",
      ...local.slice(1),
      "prop",
      "placement",
    ];
    const transform = of(frame.position, frame.rotation);
    const footprint = prop.placement?.footprint;
    if (footprint && !valid(footprint))
      errors.push(new EnvironmentFault([...path, "footprint"], "Expected positive spans"));
    const box = footprint && valid(footprint)
      ? placedExtent(footprint, transform)
      : prop.model.parts.length
        ? restExtent(
            prop.model.parts.map((part) => ({
              geometry: part.geometry,
              transform: compose(transform, part.transform ?? identity()),
            })),
          )
        : { min: frame.position, max: frame.position };
    return { box, path, transform, prop };
  }

  function valid(box: Box): boolean {
    return axes.every((k) => box.min[k] < box.max[k]);
  }
  function overlap(a: Box, b: Box): boolean {
    return axes.every(
      (k) => Math.min(a.max[k], b.max[k]) > Math.max(a.min[k], b.min[k]),
    );
  }
  function corners({ min, max }: Box): V[] {
    const points: V[] = [];
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (
      const z of
      [min.z, max.z]
    )
      points.push({ x, y, z });
    return points;
  }
}
