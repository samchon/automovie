import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieResolvedPose } from "@automovie/interface";
import { AutoMoviePhysicsBodyParting } from "@automovie/physics";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMassState } from "../mass-leading/IMassState";
import { joinActions } from "../mass-leading/joinActions";
import { joinInertias } from "../mass-leading/joinInertias";
import { sweepMassValues } from "../mass-leading/sweepMassValues";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";

/**
 * Tell what the bodies that a change begins do not have of those that it ends, all of each side
 * together.
 *
 * Mass, common centre and inertia come first. Only when they agree, the speeds are compared, because
 * otherwise the first difference explains the second one. Pieces of one stiff body then agree by
 * themselves. A joint that moved in the old body and is gone in the new one does not.
 *
 * @param unknown Bodies with incomplete masses on either side, in declaration order.
 * @param after Products from the new bodies' sample sweeps, or null if incomplete.
 */
export function tellReplaced(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  change: number,
  before: readonly IAutoMovieResolvedPose.IBody[],
  unknown: readonly string[],
  after: {
    readonly actions: readonly AutoMovieKinematicsTreeSweep.IAction[];
    readonly inertias: readonly AutoMovieKinematicsTreeSweep.IInertia[];
  } | null,
): void {
  const tell = (finding: IPasses.IFinding): void => passes.tell(
    placeFinding(staging, change, finding),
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
  const actions: AutoMovieKinematicsTreeSweep.IAction[] = [];
  const ended = sweepMassValues(passes, staging, before, "actionInertia", (one) => {
    actions.push(one.action!);
    return one.inertia!;
  });
  if (!ended.success) {
    ended.errors.forEach(tell);
    return;
  }
  if (after === null) return;
  const whole: AutoMoviePhysicsBodyParting.IMass = joinInertias(ended.value);

  // The new bodies state their own movement, so only what they are made of is asked.
  const compared: ReturnType<typeof AutoMoviePhysicsBodyParting.compare> =
    AutoMoviePhysicsBodyParting.compare({
      whole,
      pieces: after.inertias.map(inertiaOf),
    });
  if (!compared.success) {
    compared.errors.forEach(tell);
    return;
  }

  // Two speeds agree when what differs in one second is no more than an error of a place.
  const old: IMassState = joinActions(actions);
  const now: IMassState = joinActions(after.actions);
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
  { mass, centre, turning }: AutoMovieKinematicsTreeSweep.IInertia,
): AutoMoviePhysicsBodyParting.IMass {
  const degree: number = AutoMovieGeometryMath.radians(1);
  const read = (row: number, column: number): number => turning[row * 3 + column]! / degree;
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
