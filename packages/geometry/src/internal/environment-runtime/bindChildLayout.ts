import type { IAutoMovieModel } from "@automovie/interface";

import type { IEnvironmentState } from "./IEnvironmentState";
import { mapEnvironmentFixtures } from "./mapEnvironmentFixtures";

/**
 * Bind a compatible local layout to a second occurrence. Only qualified IDs
 * change. Room names, authored paths and published model labels stay literal.
 */
export function bindChildLayout(
  state: IEnvironmentState,
  from: string,
  to: string,
  layoutId: string,
): IEnvironmentState {
  function qualify(id: string): string {
    return to + id.slice(from.length);
  }
  function optional(id: string | null): string | null {
    return id === null ? null : qualify(id);
  }

  // Built solids use their placement as the scene and material ID. Authored
  // models can bear those same strings without belonging to this namespace.
  const generated: Set<string> = new Set();
  const placements = state.layout.placements.map((row) => {
    if (row.model === null) generated.add(row.id);
    const { release } = row;
    const id: string = qualify(row.id);
    if (!release) return { ...row, id };
    const layer: string = qualify(release.layer);
    return {
      ...row,
      id,
      release: "spaceId" in release
        ? { ...release, layer, spaceId: optional(release.spaceId) }
        : { ...release, layer, from: qualify(release.from), to: optional(release.to) },
    };
  });
  function builtModel(source: IAutoMovieModel, id: string): IAutoMovieModel {
    // Only labels belong to the occurrence. Keep the local meshes and
    // transforms shared until a public reader takes its own copy.
    return {
      ...source,
      id,
      name: id,
      parts: source.parts.map((part) => ({ ...part, material: id })),
      materials: source.materials.map((material) => ({ ...material, id, name: id })),
    };
  }

  return {
    ...state,
    layout: {
      ...state.layout,
      id: layoutId,
      placements,
      spaces: state.layout.spaces.map((space) => ({
        ...space, id: qualify(space.id), surfaces: space.surfaces.map(qualify),
      })),
    },
    ...(state.landings && {
      landings: new Map([...state.landings].map(([id, space]) => [qualify(id), qualify(space)])),
    }),
    ...(state.extents && {
      extents: new Map([...state.extents].map(([id, extent]) => [qualify(id), extent])),
    }),
    ...(state.buildingFinish && {
      buildingFinish: new Map([...state.buildingFinish.keys()].map((id) => [qualify(id), true] as const)),
    }),
    fixtures: mapEnvironmentFixtures(state.fixtures, (fixture) => ({
      ...fixture, id: qualify(fixture.id), entryId: qualify(fixture.entryId),
    })),
    patches: state.patches.map((patch) => ({
      ...patch,
      support: {
        ...patch.support,
        entryId: qualify(patch.support.entryId),
        spaceId: qualify(patch.support.spaceId),
        surfaceId: qualify(patch.support.surfaceId),
      },
    })),
    collisions: state.collisions.map((shape) => {
      const entryId: string = qualify(shape.entryId);
      if (shape.geometry.kind === "ground") {
        const spaceId: string = qualify(shape.geometry.spaceId);
        const surfaceId: string = qualify(shape.geometry.surfaceId);
        return {
          ...shape, entryId, id: JSON.stringify([entryId, spaceId, surfaceId, "ground"]),
          geometry: { ...shape.geometry, spaceId, surfaceId },
        };
      }
      const [, part, index] = JSON.parse(shape.id) as [string, string, number];
      return { ...shape, entryId, id: JSON.stringify([entryId, part, index]) };
    }),
    drawings: state.drawings.map((draw) => {
      const placement: string = qualify(draw.placement);
      return { ...draw, placement, model: generated.has(draw.placement) ? builtModel(draw.model, placement) : draw.model };
    }),
    portals: state.portals.map((portal) => ({
      ...portal, id: qualify(portal.id), spaceId: qualify(portal.spaceId),
    })),
    links: state.links.map((link) => ({
      ...link,
      connectorId: qualify(link.connectorId),
      from: qualify(link.from),
      to: qualify(link.to),
      fixtureId: optional(link.fixtureId),
      sections: link.sections.map((section) => ({
        ...section, spaceId: qualify(section.spaceId), surfaceId: optional(section.surfaceId),
      })),
    })),
    layers: state.layers.map((layer) => ({
      ...layer,
      id: qualify(layer.id),
      units: layer.units.map((unit) => ({ ...unit, id: qualify(unit.id), spaces: unit.spaces.map(qualify) })),
      spaces: layer.spaces.map((space) => ({
        ...space,
        id: space.parent === null ? qualify(space.id) : space.id,
        parent: optional(space.parent),
        ...(space.surfaces && { surfaces: space.surfaces.map(qualify) }),
      })),
      elements: layer.elements.map((element) =>
        element.kind === "facade" ? { ...element, space: qualify(layer.id) } : element),
    })),
    rooms: state.rooms.map((room) => ({
      ...room, spaceId: qualify(room.spaceId),
      faces: room.faces.map((face) => ({
        ...face, behind: optional(face.behind),
        openings: face.openings.map((opening) => ({ ...opening, to: optional(opening.to) })),
      })),
    })),
    mounts: state.mounts.map((mount) => ({ ...mount, node: qualify(mount.node), wall: qualify(mount.wall) })),
    sweeps: {
      ...state.sweeps,
      obstacles: state.sweeps.obstacles.map((obstacle) => {
        const node: string = qualify(obstacle.node);
        return {
          ...obstacle, node,
          box: obstacle.box && !generated.has(obstacle.node) ? { ...obstacle.box, id: node } : obstacle.box,
        };
      }),
    },
  };
}
