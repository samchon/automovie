import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
} from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import type { IEnvironmentState } from "./IEnvironmentState";
import { stationPathKey } from "./resolveSpaceStations";

/**
 * Include a layout that has already been resolved in the world frame and
 * qualified with the environment id. Only literal path tables remain local.
 */
export function appendSpaceLayout(
  state: IEnvironmentState,
  placements: IAutoMovieEnvironment.IPlacement[],
  spaces: IAutoMovieEnvironment.ISpace[],
  prefix: readonly string[],
  child: IEnvironmentState,
  iterations: readonly number[] = [],
): void {
  type Path = IAutoMovieEnvironmentAnchor["path"];
  const at = (path: Path): Path => prefix.length
    ? [prefix[0]!, ...prefix.slice(1), ...path]
    : path;
  for (const row of child.layout.placements)
    placements.push({ ...row, path: at(row.path),
      iterations: iterations.length ? [...iterations, ...row.iterations] : row.iterations });
  for (const row of child.layout.spaces)
    spaces.push({ ...row, path: at(row.path) });
  for (const anchor of child.anchors)
    state.anchors.push({ ...anchor, path: at(anchor.path) });
  for (const row of child.instances)
    state.instances.push({ ...row, path: at(row.path) });
  if (child.instanceModels?.length && state.instanceModels)
    state.instanceModels.push(...child.instanceModels);
  const { mechanism } = state;
  for (const joint of child.mechanism.joints)
    mechanism.joints.push({ ...joint, thing: at(joint.thing) });
  for (const slide of child.mechanism.slides)
    mechanism.slides.push({ ...slide, car: at(slide.car) });
  for (const way of child.mechanism.ways)
    mechanism.ways.push({ path: at(way.path) });
  mechanism.laws.push(...child.mechanism.laws);
  state.sweeps.leaves.push(...child.sweeps.leaves);
  state.sweeps.obstacles.push(...child.sweeps.obstacles);
  include(state.fixtures, child.fixtures);
  include(state.hosts, child.hosts);
  include(state.tracks, child.tracks);
  state.patches.push(...child.patches);
  state.grounds.push(...child.grounds);
  for (const shape of child.collisions) state.collisions.push(shape);
  state.drawings.push(...child.drawings);
  state.terrain.push(...child.terrain);
  for (const water of child.waters ?? []) state.waters?.push({ ...water, path: at(water.path) });
  state.lights.push(...child.lights);
  state.sets.push(...child.sets);
  state.props.push(...child.props);
  state.portals.push(...child.portals);
  for (const link of child.links) {
    if (!prefix.length || !link.sections.some((section) => section.sites?.length)) {
      state.links.push(link);
      continue;
    }
    state.links.push({
      ...link,
      sections: link.sections.map((section) =>
        section.sites?.length
          ? { ...section, sites: section.sites.map((ref) => ({ ...ref, thing: at(ref.thing) })) }
          : section,
      ),
    });
  }
  state.layers.push(...child.layers);
  state.rooms.push(...child.rooms);
  if (child.hollows?.length) state.hollows?.push(...child.hollows);
  if (state.regions) for (const region of child.regions ?? [])
    state.regions.push({
      ...region, path: at(region.path), inside: region.inside ? at(region.inside) : null,
      declarationIndex: state.regions.length,
    });
  if (child.spaceLinks?.length && state.spaceLinks) {
    for (const link of child.spaceLinks) {
      state.spaceLinks.push({
        ...link,
        id: prefix.length ? stationPathKey([...prefix, link.id]) : link.id,
        from: at(link.from),
        to: at(link.to),
        ...(link.control ? { control: at(link.control) } : {}),
      });
    }
  }
  state.mounts.push(...child.mounts);

  function include<T>(root: IPathTree<string, T>, local: IPathTree<string, T>): void {
    if (!local.next.size) return;
    const target = pathNode(root, prefix);
    for (const [name, branch] of local.next) target.next.set(name, branch);
  }
}
