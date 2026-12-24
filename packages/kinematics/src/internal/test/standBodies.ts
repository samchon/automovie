import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { acceptStaged } from "./acceptStaged";
import type { relateBodies } from "./relateBodies";

/**
 * Curves of bodies that all stand still in the world, each stated in the frame of its
 * holder, so that a change of a holder is no jump.
 *
 * There is one entry for each phase in which a body exists.
 *
 * @param roots The root of each body. Absent, body `i` stands at `x = i` metres.
 */
export function standBodies(
  { staging, schedule }: relateBodies.IRelated,
  roots: readonly IAutoMovieRigidTransform[] = staging.bodies.map((_, index) => ({
    position: { x: index, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  })),
): readonly IAutoMovieResolvedPieces[] {
  const frames: readonly Float64Array[] = staging.bodies.map(({ rig }, body) => acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
    rig, want: {}, pose: { body, root: roots[body]!, values: Float64Array.from(rig.coordinates, (one) => one.rest), velocity: null, rates: null },
  })).frames);
  return acceptStaged(AutoMovieKinematicsHolderReading.read({ staging, schedule })).map(({ body, phase, holder }) => {
    const { interval } = schedule.phases[phase]!;
    const constant = (kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve => ({
      kind, width: kind === "place" ? 3 : 4, times: Float64Array.of(interval.start, interval.start < interval.end ? interval.end : interval.start + 1),
      coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
    });
    const { position, rotation } = holder < 0
      ? roots[body]!
      : AutoMovieGeometryRigidTransform.prepareRelative(linkFrame(frames, leaderOf(staging.statements[holder]!.frames, body)))(roots[body]!);
    const { rig } = staging.bodies[body]!;
    return {
      body, interval, holder,
      place: constant("place", [position.x, position.y, position.z]),
      attitude: constant("attitude", [rotation.x, rotation.y, rotation.z, rotation.w]),
      coordinates: rig.coordinates.map(() => null), still: Float64Array.from(rig.coordinates, (one) => one.rest),
    };
  });
}

function leaderOf([a, b]: readonly IAutoMovieResolvedFrame[], body: number): readonly [body: number, link: number] {
  const leader: IAutoMovieResolvedFrame = b!.type === "fixed" && b!.body === body ? a! : b!;
  if (leader.type !== "fixed") throw new Error("A holder has a frame on a link.");
  return [leader.body, leader.link];
}

function linkFrame(frames: readonly Float64Array[], [body, link]: readonly [body: number, link: number]): IAutoMovieRigidTransform {
  const [x, y, z, qx, qy, qz, qw] = Array.from(frames[body]!.subarray(7 * link, 7 * link + 7));
  return { position: { x: x!, y: y!, z: z! }, rotation: { x: qx!, y: qy!, z: qz!, w: qw! } };
}
