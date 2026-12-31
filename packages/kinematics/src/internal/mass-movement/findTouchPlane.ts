import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearance,
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceReading,
} from "@automovie/physics";

import type { IPreparedTouch } from "./IPreparedTouch";
import type { ISitePlace } from "./ISitePlace";
import type { ITouchPlane } from "./ITouchPlane";
import { turnUpTo } from "./turnUpTo";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

const WORLD: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Find where two surfaces touch of which neither is flat, and in which direction, or say why
 * it cannot be told.
 *
 * Two lines touch at their nearest points. The direction is that of the gap between them, or
 * the one square to both where they cross. Where a solid takes part, the reading of
 * clearances gives both nearest points and the direction in which the two part soonest. A
 * point or a sharp edge has none by itself, so it is read as a round body whose radius is the
 * tolerance.
 *
 * @param tolerance Metres up to which two heights count as one.
 */
export function findTouchPlane(
  bearer: ISitePlace,
  borne: ISitePlace,
  tolerance: number,
  prepared?: IPreparedTouch,
): ITouchPlane | string {
  if (bearer.solid || borne.solid)
    return readSolids(bearer, borne, tolerance, prepared);

  const up: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(bearer.at)(UP);
  let [least, below, above, normal]: [number, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = [
    Infinity,
    WORLD.position,
    WORLD.position,
    up,
  ];
  for (const one of listEdges(bearer))
    for (const other of listEdges(borne)) {
      const { pointA, pointB, distance: far } = AutoMovieGeometryMath.closestPointsBetweenSegments(...one, ...other);
      if (far >= least) continue;
      [least, below, above] = [far, pointA, pointB];
      const [along, beside]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
        AutoMovieGeometryVector3.subtract(one[1], one[0]),
        AutoMovieGeometryVector3.subtract(other[1], other[0]),
      ];
      const square: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(along, beside);
      if (far > tolerance) normal = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(pointB, pointA), 1 / far);
      else if (AutoMovieGeometryVector3.length(square) > PARALLEL * AutoMovieGeometryVector3.length(along) * AutoMovieGeometryVector3.length(beside))
        normal = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.normalize(square), AutoMovieGeometryVector3.dot(square, up) < 0 ? -1 : 1);
      else normal = up;
    }
  return {
    normal,
    below: AutoMovieGeometryVector3.addScaled(below, normal, radiusOf(bearer)),
    above: AutoMovieGeometryVector3.addScaled(above, normal, -radiusOf(borne)),
    slack: 0,
  };
}

/** Sine of the angle below which two edges count as parallel. */
const PARALLEL: number = 1e-6;

/** Share of its radius by which the prism that stands for a cylinder in a reading may lie outside of it. */
const PRISM: number = 0.0012;

function readSolids(
  bearer: ISitePlace,
  borne: ISitePlace,
  tolerance: number,
  prepared?: IPreparedTouch,
): ITouchPlane | string {
  const read = prepared && !prepared.once && bearer.solid && borne.solid
    ? readPair(prepared, bearer.solid, borne.solid)
    : readOnce(bearer, borne, tolerance, prepared?.select ?? AutoMoviePhysicsClearancePreparing.prepare);
  if (!read.success) return read.errors.map(({ reason }) => reason).join(" ");
  const { normal, pointA, pointB } = read.value[0]!;
  // What was made round for the reading is brought back to its own size.
  const [low, high]: readonly number[] = [bearer, borne].map(
    (side) => (side.solid
      ? 0
      : Math.max(radiusOf(side), tolerance) - radiusOf(side)),
  );
  return {
    normal,
    below: AutoMovieGeometryVector3.addScaled(pointA, normal, -low!),
    above: AutoMovieGeometryVector3.addScaled(pointB, normal, high!),
    slack: Math.max(
      ...[bearer, borne].map(({ solid }) => (solid?.shape.kind === "cylinder" ? PRISM * solid.shape.radius : 0)),
    ),
  };
}

/** Only the link frames change between poses of two declared solids. */
function readPair(
  prepared: IPreparedTouch,
  a: ISitePlace.ISolid,
  b: ISitePlace.ISolid,
): ReturnType<typeof AutoMoviePhysicsClearanceReading.read> {
  if (!prepared.pair || prepared.pair.bearer !== a.shape || prepared.pair.borne !== b.shape) {
    const { value: bodies } = prepared.select({
      links: [a, b].map(({ shape }) => ({ parent: -1, line: null, solids: [shape] })),
    });
    prepared.pair = {
      bearer: a.shape,
      borne: b.shape,
      read: AutoMoviePhysicsClearance.prepare({
        bodies,
        pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
      }),
    };
  }
  return prepared.pair.read(placesOf(
    a.shape.kind === "terrain" ? WORLD : a.at,
    b.shape.kind === "terrain" ? WORLD : b.at,
  ));
}

function readOnce(
  bearer: ISitePlace,
  borne: ISitePlace,
  tolerance: number,
  prepare: IPreparedTouch["select"],
): ReturnType<typeof AutoMoviePhysicsClearanceReading.read> {
  const sides = [bearer, borne].map(
    (
      { at, site, solid },
    ): { readonly solids: readonly IAutoMovieRigSolid[]; readonly at: IAutoMovieRigidTransform } => {
      if (solid)
        return { solids: [solid.shape], at: solid.shape.kind === "terrain" ? WORLD : solid.at };
      const [id, material]: readonly [string, string] = [
        site?.id ?? "frame",
        site?.material ?? "",
      ];
      const radius: number = Math.max(radiusOf({ at, site, solid }), tolerance);
      if (site?.surface.type !== "line")
        return { solids: [{ kind: "sphere", id, material, transform: WORLD, radius }], at };
      return {
        at: WORLD,
        solids: listEdges({ at, site, solid }).map(([from, to], index) => {
          const length: number = AutoMovieGeometryVector3.distance(from, to);
          const transform: IAutoMovieRigidTransform = {
            position: AutoMovieGeometryVector3.mean([from, to]),
            rotation: length
              ? turnUpTo(AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(to, from), 1 / length))
              : WORLD.rotation,
          };
          return length
            ? {
                kind: "capsule",
                id: `${id}-${index}`,
                material,
                transform,
                radius,
                halfLength: length / 2,
              }
            : {
                kind: "sphere",
                id: `${id}-${index}`,
                material,
                transform,
                radius,
              };
        }),
      };
    },
  );
  // Of a broken solid what is left bears here. The preparation of all solids tells what is wrong with it.
  // A substitute line is made in the world at this pose. Only the original
  // rig solids can share a tree or a convex form with the next pose.
  const temporary = !bearer.solid
    ? sides[0]
    : !borne.solid
      ? sides[1]
      : undefined;
  const { value: bodies } = prepare(
    {
      links: sides.map(({ solids }) => ({ parent: -1, line: null, solids })),
    },
    temporary ? new Set(temporary.solids) : undefined,
  );
  return AutoMoviePhysicsClearanceReading.read({
    bodies,
    pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
    places: placesOf(sides[0]!.at, sides[1]!.at),
  });
}

function placesOf(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): Float64Array {
  return Float64Array.of(
    a.position.x, a.position.y, a.position.z, a.rotation.x, a.rotation.y, a.rotation.z, a.rotation.w,
    b.position.x, b.position.y, b.position.z, b.rotation.x, b.rotation.y, b.rotation.z, b.rotation.w,
  );
}

/** Radius of a round line, metres. */
function radiusOf({ site }: ISitePlace): number {
  return site?.surface.type === "line" ? site.surface.radius : 0;
}

/** The edges of a line in the world. */
function listEdges(
  { at, site }: ISitePlace,
): readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[] {
  if (site?.surface.type !== "line") return [[at.position, at.position]];
  const { points, closed } = site.surface;
  const places: readonly IAutoMovieVector3[] = points.map(AutoMovieGeometryRigidTransform.preparePoint(at));
  return places.slice(closed ? 0 : 1).map((place, index) => [
    closed ? places.at(index - 1)! : places[index]!,
    place,
  ]);
}
