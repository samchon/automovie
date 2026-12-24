import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentCollisionWorld,
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieModelSubstance,
  IAutoMovieRigLink,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMadeRig } from "./IMadeRig";
import { modelMaterials } from "./modelMaterials";

/**
 * Make the rig of an environment: one link that never moves, with a solid for each fixed
 * thing and a site for each named place.
 *
 * Its mass is unknown, because nobody weighs what is fixed. Things that can be moved are
 * bodies of their own and are left out.
 *
 * A ground is met by its rule. A flat one without holes gives a patch too, with the id
 * `<space>/<surface>#patch`, so that a place on it can be named. A place that has the
 * id of the link is called `<id>#contact`.
 *
 * Its materials bring the friction they measured, as those of a model do.
 */
export function environmentRig(
  id: string,
  world: IAutoMovieEnvironmentCollisionWorld,
  anchors: readonly IAutoMovieEnvironmentAnchor[],
): IMadeRig {
  const still: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieGeometryQuaternion.identity(),
  };
  const substances: Readonly<Record<string, IAutoMovieModelSubstance>> = Object.fromEntries(
    world.anchored.flatMap(({ material }): readonly (readonly [string, IAutoMovieModelSubstance])[] =>
      material === null ? [] : [[material.id, material]]),
  );
  const links: readonly IAutoMovieRigLink[] = [
    { id: GROUND, mass: null, solids: world.anchored.map(solidOf) },
  ];
  const sites: readonly IAutoMovieRigSite[] = [
      ...world.anchored.flatMap((
        { id: solid, material, geometry },
      ): readonly IAutoMovieRigSite[] => {
        if (geometry.kind !== "ground") return [];
        const named: Pick<IAutoMovieRigSite, "material"> = { material: material?.id ?? UNKNOWN };
        const flat: Pick<IAutoMovieRigSite, "on" | "surface"> | null = flatGround(geometry);
        return [
          { id: solid, on: { type: "link", id: GROUND, frame: still }, surface: { type: "solid", solid }, ...named },
          ...(flat === null ? [] : [{ id: `${geometry.spaceId}/${geometry.surfaceId}#patch`, ...flat, ...named }]),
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
    links,
    sites,
    materials: modelMaterials({ substances, outcome: null, restitution: null, yields: {} }, links, [], sites),
  };
}

/** The one link of an environment. */
const GROUND: string = "ground";

/** The material of all things that state none. */
const UNKNOWN: string = "unknown";

function solidOf(
  { id, material, frame, geometry }: IAutoMovieEnvironmentCollisionShape,
): IAutoMovieRigSolid {
  const named: Pick<IAutoMovieRigSolid, "id" | "material"> = {
    id,
    material: material?.id ?? UNKNOWN,
  };
  if (geometry.kind === "ground")
    return { ...named, kind: "terrain", ground: geometry };
  if (geometry.kind === "hull")
    return { ...named, kind: "hull", points: [...geometry.points], transform: frame };
  return { ...geometry, ...named, transform: frame };
}

/** The patch of a ground whose rule is one plane, with its frame in the middle of its bounds. */
function flatGround(
  ground: IAutoMovieEnvironmentGroundGeometry,
): Pick<IAutoMovieRigSite, "on" | "surface"> | null {
  const { rule, boundary, holes } = ground;
  if (holes.length > 0 || (rule.kind !== "constant" &&
    rule.kind !== "plane"))
    return null;
  const [slopeX, slopeZ] = rule.kind === "plane"
    ? [rule.slopeX, rule.slopeZ]
    : [0, 0];
  const height = ({ x, z }: IAutoMovieEnvironmentPlanPoint): number =>
    (rule.kind === "plane" ? rule.originHeight : rule.value) +
      slopeX * x +
      slopeZ * z;
  const x: number = middle(boundary.map((corner) => corner.x));
  const z: number = middle(boundary.map((corner) => corner.z));
  const frame: IAutoMovieRigidTransform = {
    position: { x, y: height({ x, z }), z },
    rotation: AutoMovieGeometryRotationOperations.shortestArcBetween(
      { x: 0, y: 1, z: 0 },
      { x: 0 - slopeX, y: 1, z: 0 - slopeZ },
    ),
  };
  const back = AutoMovieGeometryQuaternion.inverse(frame.rotation);
  return {
    on: { type: "link", id: GROUND, frame },
    surface: {
      type: "patch",
      outline: boundary.map((corner) => {
        const own = AutoMovieGeometryQuaternion.rotateVector(back, {
          x: corner.x - x,
          y: height(corner) - frame.position.y,
          z: corner.z - z,
        });
        return { x: own.x, z: own.z };
      }),
    },
  };
}

function middle(values: readonly number[]): number {
  return (Math.min(...values) + Math.max(...values)) / 2;
}
