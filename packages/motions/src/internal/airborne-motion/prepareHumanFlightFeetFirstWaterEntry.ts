import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { turnHumanPosture } from "../body-kinematics/turnHumanPosture";
import { FEET_FIRST_WATER_BODY } from "./FEET_FIRST_WATER_BODY";
import { FEET_FIRST_WATER_FEET } from "./FEET_FIRST_WATER_FEET";
import { FEET_FIRST_WATER_PLANTS } from "./FEET_FIRST_WATER_PLANTS";
import type { FeetFirstFootSocket } from "./FeetFirstFootSocket";
import type { IFeetFirstWaterEntry } from "./IFeetFirstWaterEntry";
import type { IFeetFirstWaterPatch } from "./IFeetFirstWaterPatch";
import type { IFeetFirstWaterPath } from "./IFeetFirstWaterPath";
import type { IMeasuredFeetFirstFlight } from "./IMeasuredFeetFirstFlight";
import type { PrepareFeetFirstWaterPath } from "./PrepareFeetFirstWaterPath";
import { feetFirstWaterRefusal } from "./feetFirstWaterRefusal";
import { prepareFeetFirstWaterMarkers } from "./prepareFeetFirstWaterMarkers";
import { prepareHumanFlightIncoming } from "./prepareHumanFlightIncoming";

/** Measure the first foot marker of a held direct shape on a bounded water patch. */
export function prepareHumanFlightFeetFirstWaterEntry(
  context: IAutoMovieMotionHumanActionContext,
  props: IFeetFirstWaterEntry,
  supportHeight: number,
  preparePath: PrepareFeetFirstWaterPath,
): IMeasuredFeetFirstFlight {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const { release, support, water }: IFeetFirstWaterEntry = props;
  const { height, x, z }: IFeetFirstWaterPatch = water;
  const bound: typeof AutoMovieMotionHumanRefusal.Bound =
    AutoMovieMotionHumanRefusal.Bound;
  bound.least("release", release, 0, "s");
  const gravity: number = bound.above(
    "gravity",
    props.gravity ?? AutoMovieEngineGravity.STANDARD,
    0,
    "m/s²",
  );
  const width: number = x[1] - x[0];
  const depth: number = z[1] - z[0];
  if (width <= 0 || depth <= 0)
    throw feetFirstWaterRefusal("parameter", "water", water, "the water patch needs positive X and Z spans");
  if (Object.values(props.shape.limbs).some((goal) => goal !== undefined) ||
      Object.values(props.shape.digits ?? {}).some((goal) => goal !== undefined))
    throw feetFirstWaterRefusal("parameter", "shape", "goal", "the entry shape needs direct joint angles");

  const markers: ReturnType<typeof prepareFeetFirstWaterMarkers> = prepareFeetFirstWaterMarkers(
    body,
  );
  const bonesAt: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    markers.bones,
  );
  const placed: IAutoMovieResolvedBones = bonesAt(entry.pose);
  for (const [side, socket] of FEET_FIRST_WATER_PLANTS) {
    const sole: IAutoMovieVector3 = markers.socket(placed, socket);
    if (!entry.feet[side].planted || supportHeight <= height ||
        Math.abs(sole.y - supportHeight) > AutoMovieEngineFilmTolerance.SITE)
      throw feetFirstWaterRefusal("base", socket, sole.y - supportHeight, "both displayed soles must start planted on the declared level support above water");
  }

  const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(
    body,
  );
  const incoming: ReturnType<typeof prepareHumanFlightIncoming> = prepareHumanFlightIncoming(
    context,
    release,
  );
  const takeoff: IAutoMovieMotionHumanPosture = incoming.posture;
  const atRelease: IAutoMovieResolvedBones = bonesAt(assemble(takeoff).pose);
  const origin: IAutoMovieVector3 = atRelease[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  if (markers.height(atRelease) <= height)
    throw feetFirstWaterRefusal("reach", "release", release, "a displayed marker is already at or below water when the flight starts");
  const velocity: IAutoMovieVector3 = { ...releaseVelocity() };

  // Only the top-level angles, root and turn change, so a shallow copy keeps
  // the shape intact; a deep copy cannot carry a goal family's readers.
  const direct: IAutoMovieMotionHumanPosture = { ...props.shape };
  const { rotation }: ReturnType<typeof turnHumanPosture> = turnHumanPosture(
    direct,
  );
  if (direct.rotation !== undefined) Object.assign(direct, humanPostureHeadingAngles(rotation));
  delete direct.rotation;
  direct.root = { x: 0, y: 0, z: 0 };
  const atShape: IAutoMovieResolvedBones = bonesAt(assemble(direct).pose);
  const feet: readonly IAutoMovieVector3[] = FEET_FIRST_WATER_FEET.map(
    (socket) => markers.socket(atShape, socket),
  );
  let lowest: number = 0;
  for (let i: number = 1; i < feet.length; ++i)
    if (feet[i]!.y < feet[lowest]!.y) lowest = i;
  const socket: FeetFirstFootSocket = FEET_FIRST_WATER_FEET[lowest]!;
  const first: IAutoMovieVector3 = feet[lowest]!;
  const other: readonly IAutoMovieVector3[] = FEET_FIRST_WATER_BODY.map(
    (bone) => atShape[AutoMovieEngineBoneIndex[bone]]!.worldPosition,
  );
  if (other.some((point) => point.y <= first.y))
    throw feetFirstWaterRefusal("reach", "shape", socket, "a non-sole body marker reaches the surface before or with the lowest foot marker");

  const shapeHips: IAutoMovieVector3 = atShape[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const drop: number = origin.y + (first.y - shapeHips.y) - height;
  const path: IFeetFirstWaterPath = preparePath(
    release,
    origin,
    drop,
    velocity,
    gravity,
  );
  if (path.time <= release)
    throw feetFirstWaterRefusal("reach", "water", path.time, "the entry does not have a descending crossing after release");
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    path.hips,
    shapeHips,
  );
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(first, delta);
  const all: readonly IAutoMovieVector3[] = [...feet, ...other];
  const highestGap: number = Math.max(
    ...all.map((marker) => marker.y - first.y),
  );
  // The wet shape translates on a straight line while braking. Taking the
  // rectangle's bounds relative to the translated marker extents tests both
  // endpoints of every marker's horizontal path, including tied crossings.
  const shift: Pick<IFeetFirstWaterPatch, "x" | "z"> = {
    x: [
      x[0] - Math.min(...all.map((marker) => marker.x)),
      x[1] - Math.max(...all.map((marker) => marker.x)),
    ],
    z: [
      z[0] - Math.min(...all.map((marker) => marker.z)),
      z[1] - Math.max(...all.map((marker) => marker.z)),
    ],
  };
  admitPatch(delta, path.time);

  const foot: "leftFoot" | "rightFoot" = lowest < FEET_FIRST_WATER_FEET.length / 2
    ? "leftFoot"
    : "rightFoot";
  const measurement: IMeasuredFeetFirstFlight["entry"] = {
    ...path,
    bracket: { start: path.time, end: path.time },
    posture: { ...direct, root: delta },
    socket,
    foot,
    point,
    event: { name: "waterEntry", time: path.time },
    contacts: [
      {
        part: "leftFoot",
        kind: "plant",
        start: 0,
        end: release / path.time,
        support,
      },
      {
        part: "rightFoot",
        kind: "plant",
        start: 0,
        end: release / path.time,
        support,
      },
    ],
  };
  return { entry: measurement, takeoff, highestGap, admitPatch, certifyLineup };

  function releaseVelocity(): IAutoMovieVector3 {
    if (props.velocity !== undefined) return props.velocity;
    if (incoming.motion === undefined) return entry.velocity.linear;
    const hipsOnly: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      ["hips"],
    );
    return incoming.motion((posture): IAutoMovieVector3 =>
      posture === takeoff
        ? origin
        : hipsOnly(assemble(posture).pose)[AutoMovieEngineBoneIndex.hips]!.worldPosition,
    );
  }

  function admitPatch(root: IAutoMovieVector3, time: number): void {
    if (root.x < shift.x[0] || root.x > shift.x[1] || root.z < shift.z[0] || root.z > shift.z[1])
      throw feetFirstWaterRefusal("reach", "water", { time, point: root }, "the displayed entry markers leave the horizontal water patch");
  }

  function certifyLineup(hips: IAutoMovieVector3, time: number): void {
    // Under downward gravity the smallest hip height on the dry span is at
    // one of its ends (OpenStax University Physics Vol. 1, §4.3). The sum of
    // the rigid link lengths bounds each marker for every joint projection.
    const gap: number = Math.min(origin.y, hips.y) - markers.lever - height;
    if (gap <= AutoMovieEngineFilmTolerance.REFINEMENT)
      throw feetFirstWaterRefusal("reach", "line-up", { time, gap }, "the displayed markers' geometric envelope needs more clearance during the shape change");
  }
}
