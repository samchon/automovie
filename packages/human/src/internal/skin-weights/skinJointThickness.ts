import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Measure how thick the segment is that turns at each joint.
 *
 * A segment runs from its joint to the middle of the joints that ride it and of its stated
 * end. Its thickness is the mean way from the middle of that line to the skin, square to
 * the line to four sides. A bone that nothing rides and that states no end turns no segment
 * of a known direction, so its joint is not listed.
 *
 * The law reads the tree of the joints and the skin alone, so an arm on a trunk, a leg on a
 * pelvis and a boom on a cab are the same to it.
 *
 * @param rest The resolved bones of the rest pose.
 * @param parents The bone that each bone rides, or `null` for the root.
 * @param given Bones whose skin moves by a law of its own. They turn no segment.
 * @param ends The points through which a bone runs from its joint to its end, metres.
 * @param depth The way from a point to the skin along a direction, or `null` where the
 *   direction meets none.
 * @returns The joints with their thickness and with how the blend may widen away from them. The
 *   root turns against nothing and has none.
 */
export function skinJointThickness({ rest, parents, given, ends, depth }: {
  readonly rest: readonly IAutoMovieResolvedBone[];
  readonly parents: ReadonlyMap<string, string | null>;
  readonly given: { has(bone: string): boolean };
  readonly ends: ReadonlyMap<string, readonly IAutoMovieVector3[]>;
  readonly depth: (
    from: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ) => number | null;
}): readonly IJoint[] {
  const turning: readonly IAutoMovieResolvedBone[] = rest.filter(
    ({ bone }) => !given.has(bone),
  );
  const children = new Map<string, IAutoMovieVector3[]>();
  for (const { bone, worldPosition } of turning) {
    const parent = parents.get(bone);
    if (parent === undefined || parent === null) continue;
    const group = children.get(parent);
    if (group) group.push(worldPosition);
    else children.set(parent, [worldPosition]);
  }
  return turning.flatMap(({ bone, worldPosition: at }): IJoint[] => {
    if ((parents.get(bone) ?? null) === null) return [];
    const radius: number | null = thicknessOf(bone, at);
    return radius === null ? [] : [{ at, radius, growth: GROWTH }];
  });

  /** The mean way from the middle of a bone's segment to the skin around it. */
  function thicknessOf(bone: string, at: IAutoMovieVector3): number | null {
    const end: IAutoMovieVector3 | undefined = ends.get(bone)?.at(-1);
    const far: readonly IAutoMovieVector3[] = [
      ...(children.get(bone) ?? []),
      ...(end === undefined ? [] : [end]),
    ];
    if (far.length === 0) return null;
    const line: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.mean(far), at);
    if (AutoMovieGeometryVector3.length(line) <= 0) return null;
    const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(at, line, 0.5);
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.cross(line, leastAlong(line)),
    );
    const beside: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(line, across));
    const ways: readonly number[] = [across, beside]
      .flatMap((way) => [depth(middle, way), depth(middle, AutoMovieGeometryVector3.scale(way, -1))])
      .filter((way): way is number => way !== null && way > 0);
    return ways.length === 0
      ? null
      : ways.reduce((sum, way) => sum + way, 0) / ways.length;
  }
}

/** The axis that a line follows least. */
function leastAlong({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  const [a, b, c]: readonly [number, number, number] = [
    Math.abs(x),
    Math.abs(y),
    Math.abs(z),
  ];
  if (a <= b && a <= c) return { x: 1, y: 0, z: 0 };
  return b <= c ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 };
}

/** A joint between two bones, and the thickness of the one that turns there. */
interface IJoint {
  readonly at: IAutoMovieVector3;
  readonly radius: number;
  readonly growth: number;
}

/**
 * How much wider the blend may get for each metre from a joint. Own: at one quarter, the share
 * of a limb falls to a fifth of itself within twice the thickness of the limb.
 */
const GROWTH: number = 0.25;
