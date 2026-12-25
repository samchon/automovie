import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsBodyParting } from "@automovie/physics";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMassState } from "../mass-leading/IMassState";
import { massAt } from "../mass-leading/massAt";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Tell what the bodies that a change begins do not have of those that it ends, all of each side
 * together.
 *
 * Mass, common centre and inertia come first. Only when they agree, the speeds are compared, because
 * otherwise the first difference explains the second one. Pieces of one stiff body then agree by
 * themselves. A joint that moved in the old body and is gone in the new one does not.
 *
 * A mass that no rig states is compared with nothing.
 */
export function tellReplaced(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  change: number,
  before: readonly IAutoMovieResolvedPose.IBody[],
  after: readonly IAutoMovieResolvedPose.IBody[],
): void {
  const tell = (finding: IPasses.IFinding): void => passes.tell(
    placeFinding(staging, change, finding),
  );
  const unknown: readonly string[] = [...before, ...after].flatMap(
    ({ body }) => {
      const { id, rig } = staging.bodies[body]!;
      return rig.mass === null ? [id] : [];
    },
  );
  if (unknown.length > 0) {
    tell(
      stagingFinding({
        kind: "missing",
        severity: "warning",
        segments: [],
        value: unknown.join(", "),
        expected: "Rigs that state the mass of every link and every loose part",
        reason: `Nobody states the whole mass of ${unknown.map((id) => `"${id}"`).join(" and ")}. So it is not known whether the change keeps the mass and the momentum of what ends.`,
        fix: "State the masses in the rigs.",
      }),
    );
    return;
  }
  const [old, now]: readonly [IMassState | null, IMassState | null] = [
    stateOf(before),
    stateOf(after),
  ];
  const [whole, pieces] = [massesOf(before), massesOf(after)];
  if (old === null || now === null || whole === null || pieces === null) return;

  const parted: ReturnType<typeof AutoMoviePhysicsBodyParting.part> = AutoMoviePhysicsBodyParting.part(
    {
      whole: {
        ...joinMasses(whole),
        linear: old.velocity,
        angular: before[0]?.velocity?.angular ?? ZERO,
      },
      pieces: pieces.map((one, index) => ({
        ...one,
        origin: after[index]!.root.position,
      })),
    },
  );
  if (!parted.success) {
    parted.errors.forEach(tell);
    return;
  }

  // Two speeds agree when what differs in one second is no more than an error of a place.
  const { distance, angle } = staging.staging.tolerance;
  const speed: number = AutoMovieGeometryVector3.distance(
    now.velocity,
    old.velocity,
  );
  if (speed > distance)
    tell(
      stagingFinding({
        kind: "missed",
        segments: ["begins"],
        value: speed,
        expected: "Bodies that have the momentum of what ends",
        reason: `The common centre goes on ${speed} m/s faster or slower than before, so ${speed * old.mass} kg m/s are lost or won at this second.`,
        fix: "Give the new bodies the joints that moved in the old one, or let those come to rest before the change.",
      }),
    );
  const { inertia } = joinMasses(whole);
  const greatest: number = Math.max(inertia[0]!, inertia[1]!, inertia[2]!);
  const missing: number = AutoMovieGeometryVector3.distance(
    now.turning,
    old.turning,
  );
  // The turning speed that this angular momentum gives at least.
  if (greatest > 0 && AutoMovieGeometryMath.degrees(missing / greatest) > angle)
    tell(
      stagingFinding({
        kind: "missed",
        segments: ["begins"],
        value: missing,
        expected: "Bodies that have the angular momentum of what ends",
        reason: `${missing} kg m² per second about the common centre are lost or won at this second.`,
        fix: "Give the new bodies the joints that moved in the old one, or let those come to rest before the change.",
      }),
    );

  function stateOf(
    bodies: readonly IAutoMovieResolvedPose.IBody[],
  ): IMassState | null {
    const state: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      { bodies },
      bodies.map(({ body }) => body),
    );
    if (!state.success) state.errors.forEach(tell);
    return state.success ? state.value : null;
  }

  function massesOf(
    bodies: readonly IAutoMovieResolvedPose.IBody[],
  ): readonly AutoMoviePhysicsBodyParting.IMass[] | null {
    const masses: AutoMoviePhysicsBodyParting.IMass[] = [];
    for (const pose of bodies) {
      const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = passes.sweepTree(
        {
          rig: staging.bodies[pose.body]!.rig,
          pose,
          want: { mass: true },
        },
      );
      // `massAt` has told it already.
      if (!swept.success) return null;
      const { mass, centre, turning } = swept.value.mass!;
      const width: number = turning.length / 3;
      // Three turns of the root in degrees stand behind its three shifts.
      const read = (row: number, column: number): number => turning[row * width +
        3 +
        column]! /
        AutoMovieGeometryMath.radians(1);
      masses.push({
        mass,
        centre,
        inertia: Float64Array.of(
          read(0, 0),
          read(1, 1),
          read(2, 2),
          read(1, 2),
          read(2, 0),
          read(0, 1),
        ),
      });
    }
    return masses;
  }
}

/** Several masses as one that stands still in itself. */
function joinMasses(
  masses: readonly AutoMoviePhysicsBodyParting.IMass[],
): AutoMoviePhysicsBodyParting.IMass {
  const mass: number = masses.reduce((sum, one) => sum + one.mass, 0);
  const centre: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    masses.reduce(
      (sum, one) =>
        AutoMovieGeometryVector3.addScaled(sum, one.centre, one.mass),
      ZERO,
    ),
    mass > 0 ? 1 / mass : 0,
  );
  const inertia: Float64Array = new Float64Array(6);
  for (const one of masses) {
    const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      one.centre,
      centre,
    );
    [y * y + z * z, z * z + x * x, x * x + y * y, -y * z, -z * x, -x * y].forEach(
      (far, index): void => {
        inertia[index]! += one.inertia[index]! + one.mass * far;
      },
    );
  }
  return { mass, centre, inertia };
}
