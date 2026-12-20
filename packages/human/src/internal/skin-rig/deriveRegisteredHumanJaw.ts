import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

import { humanSkeletonMathFromAxisAngle } from "../kinematics/skeleton-math/humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import type { IHumanJawRig } from "./IHumanJawRig";
import { humanJawAngles } from "./humanJawAngles";
import { humanJawCircle } from "./humanJawCircle";
import { humanJawFlexion } from "./humanJawFlexion";

/**
 * Register one neutral mandible and its maximum opening in figure mm.
 * A fixed effective centre reproduces the two observations exactly. The
 * intervening arc is an approximation (Mehl et al., 2025, Fig. 4).
 * https://pmc.ncbi.nlm.nih.gov/articles/PMC12553608/
 */
export function deriveRegisteredHumanJaw(
  mouth: Pick<IAutoMovieHumanOralAnatomy, "teeth">,
  registration: IAutoMovieHumanPreparedSkinJaw.IRegistration,
  nativePivot?: AutoMovieVector3Tuple,
): IHumanJawRig {
  const { head, opening, leftCondyle, rightCondyle, occlusalForward }: typeof registration = registration;
  const maximum: number = head.mouthOpening;
  const lateral: number = head.mandibularLaterotrusion;
  if (registration.type !== "central-edge-ruler-v2" ||
      !opening.observation.trim() ||
      (opening.source !== "measured" && opening.source !== "estimated") ||
      !(maximum >= 5 && maximum <= 90 && lateral >= 0 && lateral <= 25) ||
      opening.separation !== maximum)
    throw new RangeError("The opening endpoint and head limits must belong to the same observation.");

  // Accumulate the two edges in one pass. Duplicate names must never make
  // the sum look complete when the opposite side is absent.
  const upper: AutoMovieVector3Tuple = [0, 0, 0];
  const lower: AutoMovieVector3Tuple = [0, 0, 0];
  let seen: number = 0;
  for (const tooth of mouth.teeth) {
    let bit: number;
    switch (tooth.name) {
      case "upper.left.centralIncisor":
        bit = 1;
        break;
      case "upper.right.centralIncisor":
        bit = 2;
        break;
      case "lower.left.centralIncisor":
        bit = 4;
        break;
      case "lower.right.centralIncisor":
        bit = 8;
        break;
      default:
        continue;
    }
    if (
      (seen &
      bit) ||
      tooth.jaw !== (bit < 4 ? "upper" : "lower") ||
      tooth.crown.kind !== "incisor"
    )
      throw new Error(`Expected exactly one registered ${tooth.name}.`);
    seen |= bit;
    const edge: AutoMovieVector3Tuple = bit < 4 ? upper : lower;
    for (let i: number = 0; i < 3; ++i)
      edge[i] =
        edge[i]! + 0.5 * (tooth.neck[i]! +
        tooth.axis[i]! * tooth.crown.height);
  }
  if (seen !== 15) {
    const name: string = !(seen & 1)
      ? "upper.left"
      : !(seen & 2)
        ? "upper.right"
        : !(seen & 4)
          ? "lower.left"
          : "lower.right";
    throw new Error(`Expected exactly one registered ${name}.centralIncisor.`);
  }
  const neutral: number = V.distance(upper, lower);
  if (!(maximum > neutral))
    throw new RangeError("Maximum incisal separation must exceed rest separation.");
  const centre: AutoMovieVector3Tuple = V.scale(
    V.add(leftCondyle, rightCondyle),
    0.5,
  );
  const right: AutoMovieVector3Tuple | null = V.unit(
    V.sub(rightCondyle, leftCondyle),
  );
  const up: AutoMovieVector3Tuple | null = right &&
    V.unit(V.cross(right, occlusalForward));
  // The sagittal intersection divides by right.z. Bound the amplification
  // of roundoff to retain at least half the binary64 significand.
  if (!right || !up || !(right[2] > Math.sqrt(Number.EPSILON) && up[1] > 0))
    throw new RangeError("Invalid condyle axis or occlusal direction.");
  const forward: AutoMovieVector3Tuple = V.cross(up, right);
  if (!(forward[0] > 0)) throw new RangeError("Reversed jaw frame.");
  const axes: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] =
    [forward, up, right];
  const arm: AutoMovieVector3Tuple = V.sub(lower, centre);
  const [dx, dy]: typeof opening.slide = opening.slide;
  const slide: AutoMovieVector3Tuple = V.combine([
    [dx, forward],
    [dy, up],
  ]);
  const angle: number = humanJawFlexion(
    humanJawCircle(axes, arm, V.sub(upper, V.add(centre, slide))),
    maximum,
  );
  // (I - R)d = slide, with positive opening about -right. The inverse
  // has diagonal 1/2 and off-diagonal entries ±cot(angle / 2)/2.
  const halfCot: number = 0.5 / Math.tan(angle / 2);
  const offset: AutoMovieVector3Tuple = V.combine([
    [dx / 2 + halfCot * dy, forward],
    [dy / 2 - halfCot * dx, up],
  ]);
  const pivot: AutoMovieVector3Tuple = V.add(centre, offset);
  // Compare with the survey's millimetre-to-metre conversion before
  // binding any targets. Multiplying by 0.001 can round differently.
  if (nativePivot && pivot.some((value: number, i: number): boolean => value / 1000 !== nativePivot[i]))
    throw new RangeError("The calibrated jaw hinge differs from the registered bind pivot.");
  const lever: AutoMovieVector3Tuple = V.sub(lower, pivot);
  const metric: ReturnType<typeof humanJawCircle> =
    humanJawCircle(axes, lever, V.sub(upper, pivot));
  const flexionLimit: number = angle * (180 / Math.PI);
  const rotation: AutoMovieQuaternionTuple =
    humanSkeletonMathFromAxisAngle(V.scale(right, -1), flexionLimit);
  const opened: AutoMovieVector3Tuple = V.add(
    pivot,
    humanSkeletonMathRotate(rotation, lever),
  );
  if (!(angle > metric.phase && angle - metric.phase <= Math.PI &&
        V.dot(V.sub(upper, opened), up) > 0))
    throw new RangeError("Opening must finish below the upper incisors on the increasing branch.");
  const channels: IHumanJawRig.IChannel[] = [
    {
      channel: "jawOpen",
      flexion: flexionLimit,
      abduction: 0,
      twist: 0,
      rotation,
      residual: [0, 0, 0],
      incisorShift: V.scale(V.sub(opened, lower), 0.001),
    },
  ];

  // A displacement limit alone cannot identify condylar or incisal
  // guidance. Only the observed rigid channels are available.
  function excursion(
    channel: "jawLeft" | "jawRight" | "jawForward",
    endpoint: IAutoMovieHumanPreparedSkinJaw.IExcursion,
  ): number {
    const q: AutoMovieQuaternionTuple = endpoint.rotation;
    if (!(Math.abs(Math.hypot(...q) - 1) <= 64 * Number.EPSILON))
      throw new RangeError("A jaw excursion needs a unit rotation.");
    const [flexion, abduction, twist]: ReturnType<typeof humanJawAngles> = humanJawAngles(
      q,
      axes,
    );
    if (channel !== "jawForward" &&
        !((channel === "jawLeft" ? -abduction : abduction) > 0))
      throw new RangeError("A lateral excursion needs a guided condylar turn.");
    if (!(flexion >= 0 && flexion <= flexionLimit))
      throw new RangeError("Excursion flexion exceeds the opening range.");
    const shift: AutoMovieVector3Tuple = V.add(
      V.sub(humanSkeletonMathRotate(q, arm), arm),
      endpoint.slide,
    );
    const residual: AutoMovieVector3Tuple = V.add(
      V.sub(humanSkeletonMathRotate(q, offset), offset),
      endpoint.slide,
    );
    const distance: number = channel === "jawForward"
      ? V.dot(shift, axes[0])
      : V.dot(shift, axes[2]) * (channel === "jawLeft" ? -1 : 1);
    if (!(Number.isFinite(distance) && distance > 0))
      throw new RangeError("The observed jaw excursion must move in the requested direction.");
    if (channel === "jawForward") {
      // Playback rotates a linearly blended rest target. For its path
      // P + R(t)(lever + t d), |R'| <= w, |R''| <= w², |d| = |residual|.
      // Linear interpolation error is bounded by max |path''| / 8.
      // Project that tube onto the normal to the incisal chord to certify
      // clearance at the upper edge, including arbitrarily small turns.
      const rest: AutoMovieVector3Tuple = V.sub(upper, lower);
      const overjet: number = V.dot(rest, axes[0]);
      const w: number = (flexion +
        Math.abs(abduction) +
        Math.abs(twist)) *
        (Math.PI /
        180);
      const d: number = V.norm(residual);
      const error: number = w * (w * (V.norm(lever) + d) + 2 * d) / 8;
      const rise: number = V.dot(shift, axes[1]);
      if (overjet >= -error && overjet <= distance + error &&
          !(rise * overjet + error * Math.hypot(rise, distance) <=
            V.dot(rest, axes[1]) * distance))
        throw new RangeError("Protrusion crosses the upper incisal edge without clearance.");
    }
    channels.push({
      channel,
      flexion,
      abduction,
      twist,
      rotation: [...q],
      residual: V.scale(residual, 0.001),
      incisorShift: V.scale(shift, 0.001),
    });
    return distance;
  }
  let left: number = 0;
  let rightward: number = 0;
  if (registration.lateral) {
    left = excursion("jawLeft", registration.lateral.left);
    rightward = excursion("jawRight", registration.lateral.right);
    const precision: number = 128 * Number.EPSILON * V.norm(arm);
    if (
      !(lateral > 0 &&
      Math.abs(Math.max(left, rightward) - lateral) <= precision)
    )
      throw new RangeError("The lateral endpoints must agree with the registered limit.");
    if (Math.abs(left - lateral) <= precision) left = lateral;
    if (Math.abs(rightward - lateral) <= precision) rightward = lateral;
  }
  const protrusion: number = registration.protrusion
    ? excursion("jawForward", registration.protrusion)
    : 0;
  return {
    pivot: nativePivot ?? V.scale(pivot, 0.001),
    incisor: V.scale(lower, 0.001),
    facialJaw: V.scale(centre, 0.001),
    headTurn: Math.atan2(forward[1], forward[0]) * (180 / Math.PI),
    reach: metric.reach * 0.001,
    flexionLimit,
    channels,
    registration: {
      axes,
      metric: {
        type: registration.type,
        observation: opening.observation,
        source: opening.source,
        maximum,
        neutral,
        travel: 2 * metric.reach * Math.sin(angle / 2),
        flexionLimit,
        protrusion,
        lateral: registration.lateral ? lateral : 0,
        left,
        right: rightward,
        ...metric,
      },
    },
  };
}
