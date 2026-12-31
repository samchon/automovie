import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Lay the straight pieces by which each bone gives heat to the skin.
 *
 * A bone runs from its own joint to the joint of each bone that rides it, and through the
 * stated points to its end. A piece stops short of the joint that it runs to, so what lies
 * around the outside of a joint, such as a heel, a knuckle or the tip of an elbow, is nearest
 * to the bone that turns there. A bone that no other rides and that states no end reaches from
 * its joint half of the way to the skin along each of its rest axes, except back towards the
 * bone that it rides. One with a stated end lies along its own way alone, so a finger does not
 * reach across to the next one.
 *
 * The law reads the tree of the joints and the skin alone, so a hand, a hoof and a paw are
 * the same to it.
 *
 * @param rest The resolved bones of the rest pose.
 * @param parents The bone that each bone rides, or `null` for the root.
 * @param given Bones whose skin moves by a law of its own, each with the bone to which its
 *   heat goes.
 * @param ends The points through which a bone runs from its joint to its end, metres.
 * @param branches Additional straight pieces of a bone's own skeleton, such as ribs, that
 *   carry no child joint, metres.
 * @param depth The way from a point to the skin along a direction, or `null` where the
 *   direction meets none.
 * @returns The pieces of each bone. A bone in `given` has none.
 */
export function skinBoneBars({ rest, parents, given, ends, branches, depth }: {
  readonly rest: readonly IAutoMovieResolvedBone[];
  readonly parents: ReadonlyMap<string, string | null>;
  readonly given: ReadonlyMap<string, string>;
  readonly ends: ReadonlyMap<string, readonly IAutoMovieVector3[]>;
  readonly branches?: ReadonlyMap<string, readonly IBar[]>;
  readonly depth: (
    from: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ) => number | null;
}): ReadonlyMap<string, readonly IBar[]> {
  const places: ReadonlyMap<string, IAutoMovieVector3> = new Map(
    rest.map((one): [string, IAutoMovieVector3] => [
      one.bone,
      one.worldPosition,
    ]),
  );
  const bars: Map<string, IBar[]> = new Map(
    rest
      .filter(({ bone }) => !given.has(bone))
      .map(({ bone }): [string, IBar[]] => [bone, []]),
  );
  const ridden: Set<string> = new Set();
  for (const { bone, worldPosition: place } of rest) {
    const parent: string | null = parents.get(bone) ?? null;
    if (parent !== null && !given.has(bone)) {
      ridden.add(parent);
      lay(parent, places.get(parent)!, place, 1 - JOINT_GAP);
    }
  }
  for (const { bone, worldPosition: place } of rest) {
    (ends.get(bone) ?? []).forEach((to, i, way): void =>
      lay(bone, i === 0 ? place : way[i - 1]!, to, 1),
    );
    for (const [from, to] of branches?.get(bone) ?? []) lay(bone, from, to, 1);
  }
  for (const { bone, worldPosition: place, worldRotation } of rest) {
    if (given.has(bone) || ridden.has(bone) || ends.get(bone)?.length) continue;
    const parent: IAutoMovieVector3 | undefined = places.get(
      parents.get(bone) ?? "",
    );
    const back: IAutoMovieVector3 | null = parent === undefined
      ? null
      : AutoMovieGeometryVector3.subtract(parent, place);
    for (const axis of AXES)
      for (const sign of [1, -1]) {
        const way: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
          AutoMovieGeometryQuaternion.rotateVector(worldRotation, axis),
          sign,
        );
        if (back !== null && AutoMovieGeometryVector3.dot(way, back) > BACKWARD * AutoMovieGeometryVector3.length(back))
          continue;
        const far: number | null = depth(place, way);
        if (far !== null) lay(bone, place, AutoMovieGeometryVector3.addScaled(place, way, far), 0.5);
      }
  }
  // A bone that no direction leads to the skin still pulls from its joint.
  for (const { bone, worldPosition: place } of rest) {
    const own: IBar[] | undefined = bars.get(bone);
    if (own?.length === 0) own.push([place, place]);
  }
  return bars;

  /** Lay a share of a straight way as a piece of the bone to which its heat goes. */
  function lay(
    bone: string,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    share: number,
  ): void {
    if (AutoMovieGeometryVector3.distance(from, to) > 0)
      bars.get(given.get(bone) ?? bone)!.push([
        from,
        AutoMovieGeometryVector3.addScaled(from, AutoMovieGeometryVector3.subtract(to, from), share),
      ]);
  }
}

type IBar = readonly [IAutoMovieVector3, IAutoMovieVector3];

/** The share of a piece by which it stops short of the joint that it runs to. */
const JOINT_GAP: number = 0.01;

/** The cosine from which an axis counts as leading back, that of 45 degrees. */
const BACKWARD: number = Math.SQRT1_2;

const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];
