import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsBodyParting } from "@automovie/physics";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMassState } from "../mass-leading/IMassState";
import { joinMasses } from "../mass-leading/joinMasses";
import { sweepMasses } from "../mass-leading/sweepMasses";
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
  const [ended, begun] = [before, after].map((bodies) =>
    sweepMasses(passes, staging, bodies),
  ) as [ReturnType<typeof sweepMasses>, ReturnType<typeof sweepMasses>];
  for (const swept of [ended, begun])
    if (!swept.success) swept.errors.forEach(tell);
  if (!ended.success || !begun.success) return;
  const old: IMassState = joinMasses(ended.value, before);
  const now: IMassState = joinMasses(begun.value, after);
  const whole: AutoMoviePhysicsBodyParting.IMass = joinInertias(
    ended.value.map(inertiaOf),
  );

  const parted: ReturnType<typeof AutoMoviePhysicsBodyParting.part> = AutoMoviePhysicsBodyParting.part(
    {
      whole: {
        ...whole,
        linear: old.velocity,
        angular: before[0]?.velocity?.angular ?? ZERO,
      },
      pieces: begun.value.map((one, index) => ({
        ...inertiaOf(one),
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
  const { inertia } = whole;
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
}

/** The mass of one body about its own centre as it turns with its root. */
function inertiaOf(
  { mass, centre, turning }: AutoMovieKinematicsTreeSweep.IMass,
): AutoMoviePhysicsBodyParting.IMass {
  const width: number = turning.length / 3;
  // Three turns of the root in degrees stand behind its three shifts.
  const read = (row: number, column: number): number => turning[row * width +
    3 +
    column]! /
    AutoMovieGeometryMath.radians(1);
  return {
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
  };
}

/** Several masses as one that stands still in itself. */
function joinInertias(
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
