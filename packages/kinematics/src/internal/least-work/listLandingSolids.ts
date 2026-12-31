import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { listSolids } from "../motion-measuring/listSolids";
import type { ILandingSolid } from "./ILandingSolid";

const STANDS: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

/**
 * List every solid of some bodies with a box around it.
 *
 * Solids of one link share one frame, so where the link is has to be read once.
 *
 * @returns `null` where one is a graded ground, whose rule states no greatest height, and where none has a face
 *   that {@link findLandingFace} can name.
 */
export function listLandingSolids(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  onto: Iterable<number>,
): readonly ILandingSolid[] | null {
  const found: ILandingSolid[] = [];
  for (const body of onto) {
    const links: Map<number, IAutoMovieResolvedFrameFixed> = new Map();
    for (const { solid, link } of listSolids(bodies[body]!.rig)) {
      const box: ILandingSolid["box"] | null = boxOf(solid);
      if (box === null) return null;
      const inWorld: boolean = solid.kind === "terrain";
      const number: number = inWorld ? -1 : link;
      const frame: IAutoMovieResolvedFrameFixed = links.get(number) ??
        { type: "fixed", body: inWorld ? -1 : body, link: number, site: -1, transform: STANDS };
      links.set(number, frame);
      found.push({ link: frame, solid, box });
    }
  }
  return found.some(({ solid }): boolean => hasFaces(solid)) ? found : null;
}

function hasFaces(solid: IAutoMovieRigSolid): boolean {
  if (solid.kind === "terrain") return solid.ground.rule.kind !== "heightfield";
  return solid.kind !== "hull" && solid.kind !== "mesh";
}

function boxOf(solid: IAutoMovieRigSolid): ILandingSolid["box"] | null {
  if (solid.kind === "terrain") return boxOfGround(solid.ground);
  const { transform } = solid;
  if (solid.kind === "box") return { at: transform, half: solid.halfExtents };
  if (solid.kind === "mesh") return around(transform, function* () {
    for (let at: number = 0; at < solid.positions.length; at += 3)
      yield { x: solid.positions[at]!, y: solid.positions[at + 1]!, z: solid.positions[at + 2]! };
  });
  if (solid.kind === "hull") return around(transform, () => solid.points);
  const { radius } = solid;
  const length: number = solid.kind === "sphere"
    ? radius
    : solid.kind === "capsule"
      ? solid.halfLength + radius
      : solid.halfLength;
  return { at: transform, half: { x: radius, y: length, z: radius } };
}

function boxOfGround(
  { rule, boundary }: Extract<IAutoMovieRigSolid, { readonly kind: "terrain" }>["ground"],
): ILandingSolid["box"] | null {
  if (rule.kind === "graded") return null;
  let heights: readonly number[];
  if (rule.kind === "constant") heights = [rule.value];
  else if (rule.kind === "plane")
    heights = boundary.map(({ x, z }) => rule.originHeight + rule.slopeX * x + rule.slopeZ * z);
  else heights = rule.samples;
  // A height between samples is a mean of them, so the extremes of both lists bound the face.
  let [least, most]: [number, number] = [Infinity, -Infinity];
  for (const height of heights) {
    least = Math.min(least, height);
    most = Math.max(most, height);
  }
  return around(STANDS, () => boundary.flatMap(({ x, z }) => [{ x, y: least, z }, { x, y: most, z }]));
}

/** The box along the axes of a transform around some points in them. */
function around(
  transform: IAutoMovieRigidTransform,
  points: () => Iterable<IAutoMovieVector3>,
): ILandingSolid["box"] {
  const least: [number, number, number] = [Infinity, Infinity, Infinity];
  const most: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const { x, y, z } of points())
    for (const [axis, value] of [x, y, z].entries()) {
      least[axis] = Math.min(least[axis]!, value);
      most[axis] = Math.max(most[axis]!, value);
    }
  const [x, y, z]: readonly number[] = least.map((from: number, axis: number): number => (from + most[axis]!) / 2);
  const half: readonly number[] = least.map((from: number, axis: number): number => (most[axis]! - from) / 2);
  return {
    at: {
      position: AutoMovieGeometryRigidTransform.prepareCompose(transform)({
        position: { x: x!, y: y!, z: z! },
        rotation: STANDS.rotation,
      }).position,
      rotation: transform.rotation,
    },
    half: { x: half[0]!, y: half[1]!, z: half[2]! },
  };
}
