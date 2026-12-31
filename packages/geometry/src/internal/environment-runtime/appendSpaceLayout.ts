import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
} from "@automovie/interface";

import type { IEnvironmentState } from "./IEnvironmentState";
import { includeSpacePaths } from "./includeSpacePaths";
import { stationPathKey } from "./stationPathKey";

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
  prototypes?: Set<string>,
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
  if (child.instanceModels?.length && state.instanceModels) {
    const seen = prototypes ?? new Set(state.instanceModels.map(({ key }) => key));
    for (const row of child.instanceModels) {
      if (seen.has(row.key)) continue;
      seen.add(row.key);
      state.instanceModels.push(row);
    }
  }
  // Material ids are qualified, so those of one building never name another's.
  if (child.buildingFinish) {
    state.buildingFinish ??= new Map();
    for (const id of child.buildingFinish.keys()) state.buildingFinish.set(id, true);
  }
  const { mechanism } = state;
  for (const joint of child.mechanism.joints)
    mechanism.joints.push({ ...joint, thing: at(joint.thing) });
  for (const slide of child.mechanism.slides)
    mechanism.slides.push({ ...slide, car: at(slide.car) });
  for (const way of child.mechanism.ways)
    mechanism.ways.push({ path: at(way.path) });
  for (const row of child.mechanism.laws) mechanism.laws.push(row);
  for (const row of child.sweeps.leaves) state.sweeps.leaves.push(row);
  for (const row of child.sweeps.obstacles) state.sweeps.obstacles.push(row);
  // Fixtures were exposed with the anchors before drafting parent passages.
  includeSpacePaths(state.hosts, prefix, child.hosts);
  includeSpacePaths(state.tracks, prefix, child.tracks);
  for (const row of child.patches) state.patches.push(row);
  for (const row of child.grounds) state.grounds.push(row);
  for (const shape of child.collisions) state.collisions.push(shape);
  for (const row of child.drawings) state.drawings.push(row);
  for (const row of child.terrain) state.terrain.push(row);
  for (const water of child.waters ?? []) state.waters?.push({ ...water, path: at(water.path) });
  for (const row of child.lights) state.lights.push(row);
  for (const row of child.sets) state.sets.push(row);
  for (const row of child.props) state.props.push(row);
  for (const row of child.portals) state.portals.push(row);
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
  for (const row of child.layers) state.layers.push(row);
  for (const row of child.rooms) state.rooms.push(row);
  if (state.hollows && child.hollows)
    for (const row of child.hollows) state.hollows.push(row);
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
  for (const row of child.mounts) state.mounts.push(row);
}
