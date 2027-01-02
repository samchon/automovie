import {
  AutoMovieGeometryPlanarAreaOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySurfaceGroundOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionWorld,
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieModelSubstance,
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieStagingBody,
} from "@automovie/interface";

import type { IEnvironmentRidingPlace } from "./IEnvironmentRidingPlace";
import type { IMadeRig } from "./IMadeRig";
import { anchoredSolid } from "./anchoredSolid";
import { modelMaterials } from "./modelMaterials";
import { siteNames } from "./siteNames";

/**
 * Make the rig of an environment: a static ground link for fixed things and, when riding places
 * are supplied, parent-before-child moving links for spaces carried by moving parts or ports.
 *
 * Its mass is unknown, because nobody weighs what is fixed. Things that can be moved as their own
 * staged bodies are left out.
 *
 * A ground is met by its rule on the static link. A flat one without holes gives a patch too,
 * with the id `<space>/<surface>#patch`, so that a place on it can be named. A flat ground on a
 * moving riding link carries its patch sites and an open zero-thickness surface mesh in that link's frame.
 * A place sharing a link id appends `#contact` until the site id is free.
 *
 * Its materials bring the friction they measured, as those of a model do.
 */
export function environmentRig(
  id: string,
  world: IAutoMovieEnvironmentCollisionWorld,
  anchors: readonly IAutoMovieEnvironmentAnchor[],
  placements: readonly Pick<IAutoMovieEnvironment.IPlacement, "id" | "path" | "iterations" | "release">[] = [],
  ridingPlaces: readonly IEnvironmentRidingPlace[] = [],
): IMadeRig {
  const still: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieGeometryQuaternion.identity(),
  };
  const substances: Readonly<Record<string, IAutoMovieModelSubstance>> = Object.fromEntries(
    world.anchored.flatMap(
      (
        { material },
      ): readonly (readonly [string, IAutoMovieModelSubstance])[] =>
        material === null ? [] : [[material.id, material]],
    ),
  );
  const owners = new Map<string, IAutoMovieStagingBody.IPlacement>();
  const releases: NonNullable<IMadeRig["releases"]>[number][] = [];
  for (const { id: entryId, path, iterations, release } of placements) {
    const placement = { path, iterations };
    owners.set(entryId, placement);
    if (release?.mass) releases.push({ placement, mass: release.mass });
  }

  const published = anchors.map((anchor) => environmentPathId(anchor.path));
  const orderedRides = orderRidingLinks(ridingPlaces, still);
  const linkIds = new Set<string>([GROUND, ...orderedRides.map(({ linkId }) => linkId)]);
  const names = siteNames(linkIds, published);
  const publishedPoints = Object.fromEntries(Array.from(names, ([path, site]) => [site, path]));
  const reserved = new Set([...linkIds, ...names.values()]);
  const surfaces = new Map<string, NonNullable<IMadeRig["surfaces"]>[string]>();
  const ambiguous = new Set<string>();
  function reserve(name: string): string {
    while (reserved.has(name)) name += "#contact";
    reserved.add(name);
    return name;
  }
  function bindSurface(geometry: IAutoMovieEnvironmentGroundGeometry, solid: string, flat: boolean) {
    const frame = `${geometry.spaceId}/${geometry.surfaceId}`;
    const ground = reserve(solid);
    const patch = flat ? reserve(`${frame}#patch`) : undefined;
    if (surfaces.delete(frame)) ambiguous.add(frame);
    else if (!ambiguous.has(frame)) surfaces.set(frame, { solid, ground, ...(patch !== undefined && { patch }) });
    return { ground, patch };
  }
  if (ridingPlaces.length === 0) {
    const links: readonly IAutoMovieRigLink[] = [
      {
        id: GROUND,
        mass: null,
        solids: world.anchored.map((shape) => anchoredSolid(shape, UNKNOWN)),
      },
    ];
    const sites: readonly IAutoMovieRigSite[] = [
      ...world.anchored.flatMap((
        { id: solid, material, geometry },
      ): readonly IAutoMovieRigSite[] => {
        if (geometry.kind !== "ground") return [];
        const named: Pick<IAutoMovieRigSite, "material"> = { material: material?.id ?? UNKNOWN };
        const flat: AutoMovieGeometrySurfaceGroundOperations.IFlatGroundPatch | null =
          AutoMovieGeometrySurfaceGroundOperations.flatGroundPatch(geometry);
        const { ground, patch } = bindSurface(geometry, solid, flat !== null);
        return [
          { id: ground, on: { type: "link", id: GROUND, frame: still }, surface: { type: "solid", solid }, ...named },
          ...(flat === null
            ? []
            : [{
                id: patch!,
                on: { type: "link" as const, id: GROUND, frame: flat.frame },
                surface: flat.surface,
                ...named,
              }]),
        ];
      }),
      ...anchors.map((anchor, index): IAutoMovieRigSite => {
        const rawId = published[index]!;
        return {
          id: names.get(rawId)!,
          on: { type: "link", id: GROUND, frame: anchor.frame },
          surface: { type: "point" },
        };
      }),
    ];
    return {
      type: "rig",
      id,
      publishedPoints,
      ...(surfaces.size && { surfaces: Object.fromEntries(surfaces) }),
      ...(releases.length && { releases }),
      ...(owners.size > 0 && {
        obstacles: world.anchored.map(({ entryId }) => owners.get(entryId) ?? null),
      }),
      links,
      sites,
      materials: modelMaterials(
        { substances, outcome: null, restitution: null, yields: {} },
        links,
        [],
        sites,
      ),
    };
  }

  interface RideNode {
    ride?: IRidingLink;
    children: Map<string, RideNode>;
  }
  const rides: RideNode = { children: new Map() };
  for (const ride of orderedRides) {
    let node = rides;
    for (const part of ride.path) {
      let next = node.children.get(part);
      if (!next) {
        next = { children: new Map() };
        node.children.set(part, next);
      }
      node = next;
    }
    node.ride ??= ride;
  }
  const findRiding = (path: readonly string[]): IRidingLink | undefined => {
    let node = rides;
    let best = node.ride;
    for (const part of path) {
      const next = node.children.get(part);
      if (!next) break;
      node = next;
      if (node.ride) best = node.ride;
    }
    return best;
  };

  const groundSolids: IAutoMovieRigSolid[] = [];
  const groundObstacles: (IAutoMovieStagingBody.IPlacement | null)[] = [];
  const sites: IAutoMovieRigSite[] = [];
  for (const shape of world.anchored) {
    const owner = owners.get(shape.entryId) ?? null;
    // Placement paths already address the ride tree. Geometry's unowned
    // ground uses escaped segments under an optional environment prefix.
    let riding: IRidingLink | undefined;
    if (owner) riding = findRiding(owner.path);
    else if (shape.geometry.kind === "ground") {
      const path = shape.geometry.spaceId.split("/").map((part) =>
        part.replaceAll("%2F", "/").replaceAll("%25", "%"),
      );
      riding = path[0] === id && path.length > 1
        ? findRiding(path.slice(1)) ?? findRiding(path)
        : findRiding(path);
    } else riding = findRiding(shape.id.split("/"));
    if (shape.geometry.kind === "ground") {
      const named: Pick<IAutoMovieRigSite, "material"> = {
        material: shape.material?.id ?? UNKNOWN,
      };
      const { geometry } = shape;
      const holes = geometry.holes;
      // A patch names a hole-free contact. On a moving link we also need
      // the outer plane for collision, even if no such patch can be named.
      const flat = AutoMovieGeometrySurfaceGroundOperations.flatGroundPatch(
        riding && holes.length ? { ...geometry, holes: [] } : geometry,
      );
      const { ground, patch } = bindSurface(geometry, shape.id, flat !== null && holes.length === 0);
      if (riding && flat !== null) {
        const localFrame = riding.toLocal(flat.frame);
        const mesh = triangulateFlatPatch(flat, geometry);
        if (mesh !== null) {
          riding.solids.push({
            id: shape.id,
            material: named.material!,
            kind: "mesh",
            positions: mesh.positions,
            indices: mesh.indices,
            closed: false,
            transform: localFrame,
          });
          riding.obstacles.push(owner);
        }
        if (holes.length) {
          // Preserve the original site frame for existing goals. Publishing
          // the projected outer ring as a patch would falsely allow planting
          // a foot in the opening, even with the correct collision mesh.
          sites.push({
            id: ground,
            on: { type: "link", id: riding.linkId, frame: riding.toLocal(shape.frame) },
            surface: { type: "point" },
            ...named,
          });
          continue;
        }
        sites.push(
          {
            id: ground,
            on: { type: "link", id: riding.linkId, frame: localFrame },
            surface: flat.surface,
            ...named,
          },
          {
            id: patch!,
            on: { type: "link", id: riding.linkId, frame: localFrame },
            surface: flat.surface,
            ...named,
          },
        );
        continue;
      }
      if (riding) {
        // Non-flat ground on a moving riding link cannot use static `terrain`
        // (forbidden on moving links) and must not silently demote to static ground.
        // Keep its site on the riding link without inventing arbitrary slab geometry.
        sites.push({
          id: ground,
          on: { type: "link", id: riding.linkId, frame: riding.toLocal(shape.frame) },
          surface: { type: "point" },
          ...named,
        });
        continue;
      }
      groundSolids.push(anchoredSolid(shape, UNKNOWN));
      groundObstacles.push(owner);
      sites.push(
        {
          id: ground,
          on: { type: "link", id: GROUND, frame: still },
          surface: { type: "solid", solid: shape.id },
          ...named,
        },
        ...(flat === null
          ? []
          : [
              {
                id: patch!,
                on: { type: "link" as const, id: GROUND, frame: flat.frame },
                surface: flat.surface,
                ...named,
              },
            ]),
      );
      continue;
    }
    if (riding) {
      riding.solids.push(
        anchoredSolid({ ...shape, frame: riding.toLocal(shape.frame) }, UNKNOWN),
      );
      riding.obstacles.push(owner);
    } else {
      groundSolids.push(anchoredSolid(shape, UNKNOWN));
      groundObstacles.push(owner);
    }
  }

  for (const [index, anchor] of anchors.entries()) {
    const riding = findRiding(anchor.path);
    const rawId = published[index]!;
    sites.push({
      id: names.get(rawId)!,
      on: riding
        ? { type: "link", id: riding.linkId, frame: riding.toLocal(anchor.frame) }
        : { type: "link", id: GROUND, frame: anchor.frame },
      surface: { type: "point" },
    });
  }

  const links: readonly IAutoMovieRigLink[] = [
    { id: GROUND, mass: null, solids: groundSolids },
    ...orderedRides.map(({ linkId, solids }): IAutoMovieRigLink => ({
      id: linkId,
      mass: null,
      solids,
    })),
  ];
  const joints: readonly IAutoMovieRigJoint[] = orderedRides.map(
    ({ linkId, parentId, jointFrame }): IAutoMovieRigJoint => ({
      id: `${linkId}#ride`,
      parent: parentId,
      child: linkId,
      frame: jointFrame,
      motion: { type: "axes", axes: RIDE_AXES },
    }),
  );

  return {
    type: "rig",
    id,
    publishedPoints,
    ...(surfaces.size && { surfaces: Object.fromEntries(surfaces) }),
    ...(releases.length && { releases }),
    ...(owners.size > 0 && {
      obstacles: groundObstacles,
      linkObstacles: [
        groundObstacles,
        ...orderedRides.map(({ obstacles }) => obstacles),
      ],
    }),
    links,
    ...(joints.length > 0 && { joints }),
    sites,
    materials: modelMaterials(
      { substances, outcome: null, restitution: null, yields: {} },
      links,
      [],
      sites,
    ),
  };
}

interface IRidingLink {
  readonly path: readonly [string, ...string[]];
  readonly linkId: string;
  readonly parentId: string;
  readonly restWorld: IAutoMovieRigidTransform;
  readonly jointFrame: IAutoMovieRigidTransform;
  readonly toLocal: (
    transform: IAutoMovieRigidTransform,
  ) => IAutoMovieRigidTransform;
  readonly solids: IAutoMovieRigSolid[];
  readonly obstacles: (IAutoMovieStagingBody.IPlacement | null)[];
}

/** Keep anchor and link IDs stable when a neighboring place starts riding. */
function environmentPathId(path: readonly string[]): string {
  return path.map((name) => name.replaceAll("%", "%25").replaceAll("/", "%2F")).join("/");
}

function orderRidingLinks(
  ridingPlaces: readonly IEnvironmentRidingPlace[],
  still: IAutoMovieRigidTransform,
): readonly IRidingLink[] {
  const byKey = new Map<string, IEnvironmentRidingPlace>();
  for (const ride of ridingPlaces) {
    const key = environmentPathId(ride.path);
    if (!byKey.has(key)) byKey.set(key, ride);
  }
  const resolved = new Map<string, IRidingLink>();
  const visiting = new Set<string>();
  const ordered: IRidingLink[] = [];
  const visit = (key: string): IRidingLink | undefined => {
    const existing = resolved.get(key);
    if (existing !== undefined) return existing;
    if (visiting.has(key)) return undefined;
    const ride = byKey.get(key);
    if (ride === undefined) return undefined;
    visiting.add(key);
    const parentKey = ride.parentPath ? environmentPathId(ride.parentPath) : null;
    const parent = parentKey !== null && byKey.has(parentKey)
      ? visit(parentKey)
      : undefined;
    visiting.delete(key);
    if (parentKey !== null && byKey.has(parentKey) && parent === undefined)
      return undefined;
    const parentWorld = parent ? parent.restWorld : still;
    const baseWorld = ride.carrierWorldFrame ?? parentWorld;
    const restWorld =
      ride.worldFrame ??
      AutoMovieGeometryRigidTransform.prepareCompose(baseWorld)(ride.restOffset);
    const jointFrame =
      ride.worldFrame || ride.carrierWorldFrame
        ? AutoMovieGeometryRigidTransform.prepareRelative(parentWorld)(restWorld)
        : ride.restOffset;
    const linkId = key === GROUND ? `${GROUND}#ride` : key;
    const entry: IRidingLink = {
      path: ride.path,
      linkId,
      parentId: parent ? parent.linkId : GROUND,
      restWorld,
      jointFrame,
      toLocal: AutoMovieGeometryRigidTransform.prepareRelative(restWorld),
      solids: [],
      obstacles: [],
    };
    resolved.set(key, entry);
    ordered.push(entry);
    return entry;
  };
  for (const key of byKey.keys()) visit(key);
  return ordered;
}

/** Geometry winds its triangles counterclockwise in XY. Reflect Z to face +Y in XZ. */
function triangulateFlatPatch(
  flat: AutoMovieGeometrySurfaceGroundOperations.IFlatGroundPatch,
  geometry: IAutoMovieEnvironmentGroundGeometry,
): { readonly positions: Float64Array; readonly indices: Uint32Array } | null {
  const outline = flat.surface.outline;
  const holes: { x: number; y: number }[][] = [];
  if (geometry.holes.length) {
    // Every ring has its own centre. Express their vertices in the outer
    // frame before triangulation, including the height change on a slope.
    const own = AutoMovieGeometryRigidTransform.prepareRelative(flat.frame);
    for (const boundary of geometry.holes) {
      const hole = AutoMovieGeometrySurfaceGroundOperations.flatGroundPatch({
        ...geometry,
        boundary,
        holes: [],
      });
      if (hole === null) return null;
      const point = AutoMovieGeometryRigidTransform.preparePoint(own(hole.frame));
      holes.push(hole.surface.outline.map(({ x, z }) => {
        const at = point({ x, y: 0, z });
        return { x: at.x, y: -at.z };
      }));
    }
  }
  const region = AutoMovieGeometryPlanarAreaOperations.triangulateRegion(
    outline.map(({ x, z }) => ({ x, y: -z })),
    holes,
    geometry.key,
  );
  if (!region.success) return null;
  const positions = new Float64Array(3 * region.value.points.length);
  region.value.points.forEach(({ x, y }, i) => {
    positions[3 * i] = x;
    positions[3 * i + 2] = -y;
  });
  return { positions, indices: Uint32Array.from(region.value.triangles) };
}

/** The six rigid-body axes of a moving riding-place link. */
const RIDE_AXES: readonly IAutoMovieRigAxis[] = [
  { id: "x", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 },
  { id: "y", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 },
  { id: "z", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 },
  { id: "rx", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 },
  { id: "ry", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 },
  { id: "rz", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 },
];

/** The static root link of an environment. */
const GROUND: string = "ground";

/** The material of all things that state none. */
const UNKNOWN: string = "unknown";
