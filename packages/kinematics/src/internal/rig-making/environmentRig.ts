import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySurfaceGroundOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionWorld,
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
 * A place that has the id of a link is called `<id>#contact`.
 *
 * Its materials bring the friction they measured, as those of a model do.
 */
export function environmentRig(
  id: string,
  world: IAutoMovieEnvironmentCollisionWorld,
  anchors: readonly IAutoMovieEnvironmentAnchor[],
  placements: readonly Pick<IAutoMovieEnvironment.IPlacement, "id" | "path" | "iterations">[] = [],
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
  const owners = new Map(placements.map(({ id: entryId, path, iterations }) => [entryId, { path, iterations }]));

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
        return [
          { id: solid, on: { type: "link", id: GROUND, frame: still }, surface: { type: "solid", solid }, ...named },
          ...(flat === null
            ? []
            : [{
                id: `${geometry.spaceId}/${geometry.surfaceId}#patch`,
                on: { type: "link" as const, id: GROUND, frame: flat.frame },
                surface: flat.surface,
                ...named,
              }]),
        ];
      }),
      ...anchors.map((anchor): IAutoMovieRigSite => ({
        id: anchor.path.join("/") === GROUND ? `${GROUND}#contact` : anchor.path.join("/"),
        on: { type: "link", id: GROUND, frame: anchor.frame },
        surface: { type: "point" },
      })),
    ];
    return {
      type: "rig",
      id,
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

  const orderedRides = orderRidingLinks(ridingPlaces, still);
  const linkIds = new Set<string>([GROUND, ...orderedRides.map(({ linkId }) => linkId)]);
  const findRiding = (path: readonly string[]): IRidingLink | undefined => {
    let best: IRidingLink | undefined;
    for (let i = 0; i < orderedRides.length; ++i) {
      const candidate = orderedRides[i]!;
      if (candidate.path.length > path.length) continue;
      let match = true;
      for (let s = 0; s < candidate.path.length; ++s) {
        if (candidate.path[s] !== path[s]) {
          match = false;
          break;
        }
      }
      if (match && (best === undefined || candidate.path.length > best.path.length))
        best = candidate;
    }
    return best;
  };

  const groundSolids: IAutoMovieRigSolid[] = [];
  const groundObstacles: (IAutoMovieStagingBody.IPlacement | null)[] = [];
  const sites: IAutoMovieRigSite[] = [];
  for (const shape of world.anchored) {
    const owner = owners.get(shape.entryId) ?? null;
    const ownerPath: readonly string[] =
      owner?.path ??
      (shape.geometry.kind === "ground"
        ? shape.geometry.spaceId.split("/")
        : shape.id.split("/"));
    const riding = findRiding(ownerPath);
    if (shape.geometry.kind === "ground") {
      const named: Pick<IAutoMovieRigSite, "material"> = {
        material: shape.material?.id ?? UNKNOWN,
      };
      const flat = AutoMovieGeometrySurfaceGroundOperations.flatGroundPatch(
        shape.geometry,
      );
      if (riding && flat !== null) {
        const localFrame = riding.toLocal(flat.frame);
        const mesh = triangulateFlatPatch(flat.surface.outline);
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
        const siteName = linkIds.has(shape.id) ? `${shape.id}#contact` : shape.id;
        sites.push(
          {
            id: siteName,
            on: { type: "link", id: riding.linkId, frame: localFrame },
            surface: flat.surface,
            ...named,
          },
          {
            id: `${shape.geometry.spaceId}/${shape.geometry.surfaceId}#patch`,
            on: { type: "link", id: riding.linkId, frame: localFrame },
            surface: flat.surface,
            ...named,
          },
        );
        continue;
      }
      if (riding) {
        // Non-flat or holed ground on a moving riding link cannot use static `terrain`
        // (forbidden on moving links) and must not silently demote to static ground.
        // Keep its site on the riding link without inventing arbitrary slab geometry.
        sites.push({
          id: linkIds.has(shape.id) ? `${shape.id}#contact` : shape.id,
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
          id: linkIds.has(shape.id) ? `${shape.id}#contact` : shape.id,
          on: { type: "link", id: GROUND, frame: still },
          surface: { type: "solid", solid: shape.id },
          ...named,
        },
        ...(flat === null
          ? []
          : [
              {
                id: `${shape.geometry.spaceId}/${shape.geometry.surfaceId}#patch`,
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

  for (const anchor of anchors) {
    const riding = findRiding(anchor.path);
    const rawId = anchor.path.join("/");
    sites.push({
      id: linkIds.has(rawId) ? `${rawId}#contact` : rawId,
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

function orderRidingLinks(
  ridingPlaces: readonly IEnvironmentRidingPlace[],
  still: IAutoMovieRigidTransform,
): readonly IRidingLink[] {
  const byKey = new Map<string, IEnvironmentRidingPlace>();
  for (const ride of ridingPlaces) {
    const key = ride.path.join("/");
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
    const parentKey = ride.parentPath ? ride.parentPath.join("/") : null;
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

/**
 * Triangulate a simple 2D polygon in the XZ plane into an open zero-thickness surface mesh
 * with upward (`+Y`) winding, handling both convex and concave outlines without artificial thickness.
 */
function triangulateFlatPatch(
  outline: readonly { readonly x: number; readonly z: number }[],
): { readonly positions: Float64Array; readonly indices: Uint32Array } | null {
  const n: number = outline.length;
  if (n < 3) return null;
  let signedArea2: number = 0;
  for (let i = 0; i < n; ++i) {
    const a = outline[i]!;
    const b = outline[(i + 1) % n]!;
    signedArea2 += a.x * b.z - b.x * a.z;
  }
  if (signedArea2 === 0) return null;
  // In Y-up right-handed coordinates, (x, 0, z) with normal +Y requires clockwise in (x, z),
  // i.e., cross2D = (bx - ax)*(cz - az) - (bz - az)*(cx - ax) < 0 so (b-a) x (c-a) has +Y > 0.
  const order: number[] =
    signedArea2 < 0
      ? Array.from({ length: n }, (_, i) => i)
      : Array.from({ length: n }, (_, i) => n - 1 - i);
  const positions: number[] = [];
  for (let i = 0; i < n; ++i) {
    const p = outline[i]!;
    positions.push(p.x, 0, p.z);
  }
  const crossY = (ia: number, ib: number, ic: number): number => {
    const a = outline[ia]!;
    const b = outline[ib]!;
    const c = outline[ic]!;
    return (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z);
  };
  const contains = (ia: number, ib: number, ic: number, ip: number): boolean => {
    return (
      crossY(ia, ib, ip) >= 0 &&
      crossY(ib, ic, ip) >= 0 &&
      crossY(ic, ia, ip) >= 0
    );
  };
  const indices: number[] = [];
  const ring: number[] = [...order];
  let guard: number = ring.length * ring.length + 4;
  while (ring.length > 3 && guard-- > 0) {
    let clipped = false;
    for (let i = 0; i < ring.length; ++i) {
      const prev = ring[(i + ring.length - 1) % ring.length]!;
      const curr = ring[i]!;
      const next = ring[(i + 1) % ring.length]!;
      if (!(crossY(prev, curr, next) > 0)) continue;
      let hasInside = false;
      for (let j = 0; j < ring.length; ++j) {
        const candidate = ring[j]!;
        if (candidate === prev || candidate === curr || candidate === next) continue;
        if (contains(prev, curr, next, candidate)) {
          hasInside = true;
          break;
        }
      }
      if (hasInside) continue;
      indices.push(prev, curr, next);
      ring.splice(i, 1);
      clipped = true;
      break;
    }
    if (!clipped) break;
  }
  if (ring.length === 3 && crossY(ring[0]!, ring[1]!, ring[2]!) > 0) {
    indices.push(ring[0]!, ring[1]!, ring[2]!);
  }
  return indices.length >= 3
    ? {
        positions: Float64Array.from(positions),
        indices: Uint32Array.from(indices),
      }
    : null;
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
