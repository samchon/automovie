import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPose } from "../frame-moving/readPose";
import type { IStop } from "../joint-keeping/IStop";
import type { ITimed } from "../leg-solving/ITimed";
import { inertiaOfMasses } from "../mass-leading/inertiaOfMasses";
import { massCentre } from "../mass-leading/massCentre";
import { sweepMassValues } from "../mass-leading/sweepMassValues";
import { findPieces } from "../pose-joining/findPieces";
import { impactGroup } from "./impactGroup";
import { impactsAt } from "./impactsAt";
import type { prepareIncoming } from "./prepareIncoming";
import { pushesOfStop } from "./pushesOfStop";
import { strikesAt } from "./strikesAt";

/**
 * Tell how each impact changes the turning of a root, by the second of the impact.
 *
 * The joints go on as they went, so the body takes the momentum as one stiff thing. A push at the end
 * of a contact is none: until then the contact turns the body as it has to leave.
 */
export function struckTurnings(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  incoming?: ReturnType<typeof prepareIncoming>,
): ReadonlyMap<number, IStruckTurning> {
  const { passes, staging } = timed;
  const { addScaled, cross, dot, scale, subtract } = AutoMovieGeometryVector3;
  const found: Map<number, IStruckTurning> = new Map();
  const events = incoming?.strikes ?? strikesAt(timed);
  const framePieces = events.size > 1 ? findPieces.reader(pieces) : undefined;
  for (const [second, strikes] of events) {
    if (
      !strikes.some(({ kind }) => kind !== "end") ||
      !impactGroup(timed, strikes.filter(({ kind }) => kind !== "end")).reached.has(body)
    )
      continue;
    // Use the same momentum and centre as the push that moved this mass.
    const met = incoming?.at?.(second);
    const { gains, turnings } = (met?.answer ?? impactsAt(timed, pieces, strikes)).value;
    // A stated angular velocity overrides the increment even for zero linear impulse.
    const angular = turnings.get(body);
    if (angular !== undefined) {
      found.set(second, { change: { x: 0, y: 0, z: 0 }, angular });
      continue;
    }
    const gain: IStop | undefined = gains.find((one) => one.body === body);
    if (gain === undefined) continue;
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces: met?.pieces ?? pieces,
      ...(framePieces && (!met || met.pieces === pieces) && { framePieces }),
      bodies: [body],
      second,
      side: "left",
    });
    if (!pose.success || pose.value.bodies.length === 0) continue;
    // Sweep the left pose once to supply both the joined centre (preserving zero-mass semantics)
    // and the rigid inertia tensor without duplicating tree sweeps (#8143).
    const swept = sweepMassValues(passes, staging, pose.value.bodies, "inertia", (one) => one.inertia!);
    if (!swept.success) continue;
    const mass = massCentre(swept.value);
    const inertia: Float64Array = inertiaOfMasses(
      swept.value,
      pose.value.bodies,
      body,
    );
    const moment: IAutoMovieVector3 = pushesOfStop(gain).reduce(
      (sum, { impulse, at }) =>
        addScaled(sum, cross(subtract(at, mass.centre), impulse), 1),
      { x: 0, y: 0, z: 0 },
    );
    const { rotation } = pose.value.bodies[0]!.root;
    const own: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(rotation),
      moment,
    );
    const [xx, yy, zz, yz, zx, xy] = inertia as unknown as readonly [number, number, number, number, number, number];
    const [x, y, z]: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = [
      { x: xx, y: xy, z: zx },
      { x: xy, y: yy, z: yz },
      { x: zx, y: yz, z: zz },
    ];
    const whole: number = dot(x, cross(y, z));
    // A body without an extent, or whose determinant overflowed, has no turning that a push could change.
    const invertible: boolean = whole > 0 && whole < Infinity;
    if (!invertible) continue;
    const change: IAutoMovieVector3 = scale(
      {
        x: dot(own, cross(y, z)),
        y: dot(own, cross(z, x)),
        z: dot(own, cross(x, y)),
      },
      AutoMovieGeometryMath.degrees(1) / whole,
    );
    const turns: boolean = Math.abs(change.x) < Infinity &&
      Math.abs(change.y) < Infinity && Math.abs(change.z) < Infinity;
    if (!turns) continue;
    found.set(second, {
      change: AutoMovieGeometryQuaternion.rotateVector(rotation, change),
      angular: null,
    });
  }
  return found;
}

/** How an impact changes the turning of a root. */
interface IStruckTurning {
  /** What it adds, degrees per second in the world. */
  readonly change: IAutoMovieVector3;

  /** What the turning is afterwards where that is stated, else `null`. */
  readonly angular: IAutoMovieVector3 | null;
}
