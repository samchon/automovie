import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieRigMass,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMoviePhysicsContentsWeighing,
  type AutoMoviePhysicsImpact,
} from "@automovie/physics";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { WORLD } from "../frame-moving/WORLD";
import { frameOfLink } from "../frame-moving/frameOfLink";
import { velocityOfLink } from "../frame-moving/velocityOfLink";
import type { ITimed } from "../leg-solving/ITimed";
import { weighRig } from "../leg-solving/weighRig";
import type { IImpactBody } from "./IImpactBody";

const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/**
 * Write a body as an impact takes it: its masses, its speeds and what its joints let move.
 *
 * A vessel weighs what it holds in the pose just before the impact. A link without a stated mass
 * weighs what `weighRig` assumes, and `assumed` tells it where the impact can move that link.
 *
 * A coordinate without a room, one that follows others, one that is firm, and one whose subtree
 * carries no mass or inertia keep their rates. One that stands at an end of its range moves only
 * away from it.
 *
 * @param isFirm Whether a coordinate stands firm.
 */
export function impactBody(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  one: IAutoMovieResolvedPose.IBody,
  isFirm: (coordinate: number) => boolean,
): IAutoMovieStagingResult<IImpactBody> {
  const { rig, fixed } = staging.bodies[one.body]!;
  const { distance, angle } = staging.staging.tolerance;
  const pose: IImpactBody["pose"] = {
    ...one,
    velocity: one.velocity ?? WORLD.velocity,
    rates: one.rates ?? new Float64Array(one.values.length),
  };
  const jointed: number[] = [];
  const derivative = new Int32Array(rig.links.length);
  for (const [link, { count }] of rig.links.entries())
    if (count > 0) {
      derivative[link] = jointed.length;
      jointed.push(link);
    }
  const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = passes.sweepTree(
    {
      rig,
      pose,
      want: { velocities: true, derivatives: Int32Array.from(jointed) },
    },
  );
  if (!swept.success) return swept;
  const { frames, velocities, derivatives } = swept.value;
  const vectorAt = (
    list: Float64Array,
    at: number,
    step: number = 1,
  ): IAutoMovieVector3 => ({
    x: list[at]!,
    y: list[at + step]!,
    z: list[at + 2 * step]!,
  });

  const weighed: ReturnType<typeof weighRig> = weighRig(passes, rig);
  const masses: readonly IAutoMovieRigMass[] = AutoMoviePhysicsContentsWeighing.weigh(
    {
      rig,
      masses: weighed.masses,
      read: (coordinate) => pose.values[coordinate]!,
    },
  );
  const links: readonly IImpactBody.ILink[] = masses.map((own, link) => {
    const { position: origin, rotation } = frameOfLink(frames, link);
    return {
      rotation,
      origin,
      mass: own.mass,
      centre: AutoMovieGeometryVector3.add(
        origin,
        AutoMovieGeometryQuaternion.rotateVector(rotation, own.centre),
      ),
      inertia: turnInertia(own, rotation),
      ...velocityOfLink(velocities!, link),
    };
  });

  const followers: ReadonlySet<number> = new Set(
    rig.couplings.flatMap((one) => ("follower" in one ? [one.follower] : [])),
  );
  // Subtrees occupy consecutive links. Count the links with mass or inertia
  // after weighing the contents in this pose, once for all axes.
  const massive = new Int32Array(links.length + 1);
  for (const [index, own] of links.entries())
    massive[index + 1] = massive[index]! +
      Number((own.mass ?? 0) > 0 || own.inertia.some((entry) => entry !== 0));
  const width: number = 6 + rig.coordinates.length;
  const joints: IImpactBody.IJoint[] = [];
  const freedoms: AutoMoviePhysicsImpact.IFreedom[] = [];
  for (
    const [coordinate, { link, least, most, unit }] of
    rig.coordinates.entries()
  ) {
    if (link === -1) continue;
    const matrix: Float64Array = derivatives![derivative[link]!]!;
    const way: IAutoMovieVector3 = vectorAt(matrix, 6 + coordinate, width);
    // The rows of a turn are in degrees, so its length is the share of the coordinate in the turn.
    const turn: IAutoMovieVector3 = vectorAt(
      matrix,
      3 * width + 6 + coordinate,
      width,
    );
    const turns: boolean = AutoMovieGeometryVector3.length(turn) > 0;
    const scale: number = AutoMovieGeometryVector3.length(turns ? turn : way);
    // Two axes that lie on each other can leave one of them without an effect.
    if (scale === 0) continue;
    const { origin } = links[link]!;
    const value: number = pose.values[coordinate]!;
    const near: number = unit === "deg" ? angle : distance;
    const last: number = rig.links[link]!.last;
    const isStiff: boolean = least === most ||
      followers.has(coordinate) ||
      isFirm(coordinate) ||
      massive[link] === massive[last + 1];
    // Tolerance bands may overlap. The nearest stop owns the direction,
    // and an interior point equally close to both is free to move either way.
    const lower = value - least;
    const upper = most - value;
    joints.push({ coordinate, scale });
    freedoms.push({
      link,
      last,
      turns,
      axis: AutoMovieGeometryVector3.scale(turns ? turn : way, 1 / scale),
      place: turns
        ? AutoMovieGeometryVector3.addScaled(
            origin,
            AutoMovieGeometryVector3.cross(turn, way),
            1 / (AutoMovieGeometryMath.radians(1) * (scale * scale)),
          )
        : origin,
      state: isStiff
        ? "stiff"
        : lower <= near && lower < upper
          ? "least"
          : upper <= near && upper < lower
            ? "most"
            : "free",
    });
  }
  return {
    success: true,
    value: {
      pose,
      links,
      joints,
      body: {
        body: one.body,
        root: fixed ? "keeps" : "answers",
        links,
        freedoms,
      },
      assumed: rig.mass === null
        ? assumedIn(rig, fixed ? freedoms : null, weighed.findings).map((
            finding,
          ) => ({ ...finding, segments: ["bodies", one.body] }))
        : [],
    },
  };
}

/**
 * Keep the assumed masses that count in an impact: with a fixed root, only those of links that a
 * free joint carries.
 *
 * @param freedoms Those of a fixed root, or `null` when the root answers and moves every link.
 */
function assumedIn(
  { rig, links }: IAutoMovieResolvedRig,
  freedoms: readonly AutoMoviePhysicsImpact.IFreedom[] | null,
  findings: ReturnType<typeof weighRig>["findings"],
): ReturnType<typeof weighRig>["findings"] {
  if (freedoms === null || findings.length === 0) return findings;
  const free = freedoms.filter(({ state }) => state !== "stiff");
  const carried: ReadonlySet<string> = new Set(
    links.flatMap(({ id }, link) =>
      free.some((one) => one.link <= link && link <= one.last) ? [id] : []),
  );
  // A finding on a link names it by its number in the declaration.
  return findings.filter(({ segments: [, number] }) =>
    typeof number === "number" && carried.has(rig.links[number]!.id));
}

/** An inertia in the axes of a link, seen in those of the world: xx, yy, zz, yz, zx, xy. */
function turnInertia(
  { moments, products }: IAutoMovieRigMass,
  rotation: IAutoMovieQuaternion,
): Float64Array {
  const inward: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
    rotation,
  );
  const axes: readonly IAutoMovieVector3[] = AXES.map((axis) =>
    AutoMovieGeometryQuaternion.rotateVector(inward, axis),
  );
  const spun: readonly IAutoMovieVector3[] = axes.map(({ x, y, z }) => ({
    x: moments.x * x + products.z * y + products.y * z,
    y: products.z * x + moments.y * y + products.x * z,
    z: products.y * x + products.x * y + moments.z * z,
  }));
  return Float64Array.from(
    [[0, 0], [1, 1], [2, 2], [1, 2], [2, 0], [0, 1]] as const,
    ([row, column]) => AutoMovieGeometryVector3.dot(axes[row]!, spun[column]!),
  );
}
