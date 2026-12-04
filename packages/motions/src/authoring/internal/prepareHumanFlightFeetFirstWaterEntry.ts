import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import {
  prepareAssembleHumanPosture,
} from "../../posture/internal/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { turnHumanPosture } from "../../posture/internal/turnHumanPosture";
import { prepareHumanFlightIncoming } from "./prepareHumanFlightIncoming";

/** Measure the first foot marker of a held direct shape on a bounded water patch. */
export function prepareHumanFlightFeetFirstWaterEntry(
  context: IAutoMovieMotionHumanActionContext,
  props: IFeetFirstWaterEntry,
  supportHeight: number,
  preparePath: PrepareWaterPath,
): IMeasuredFeetFirstFlight {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const { release, support, water }: IFeetFirstWaterEntry = props;
  const { height, x, z }: IWaterPatch = water;
  const bound = AutoMovieMotionHumanRefusal.Bound;
  bound.least("release", release, 0, "s");
  const gravity: number = bound.above(
    "gravity",
    props.gravity ?? AutoMovieEngineGravity.STANDARD,
    0,
    "m/s²",
  );
  const width: number = x[1] - x[0];
  const depth: number = z[1] - z[0];
  if (!(width > 0 && width < Infinity && depth > 0 && depth < Infinity))
    throw refuse("parameter", "water", water, "the water patch needs positive bounded X and Z spans");
  if (Object.values(props.shape.limbs).some((goal) => goal !== undefined) ||
      Object.values(props.shape.digits ?? {}).some((goal) => goal !== undefined))
    throw refuse("parameter", "shape", "goal", "the entry shape needs direct joint angles");

  const markers: ReturnType<typeof prepareMarkers> = prepareMarkers(body);
  const bonesAt: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    markers.bones,
  );
  const placed: IAutoMovieResolvedBones = bonesAt(entry.pose);
  for (const [side, socket] of PLANTS) {
    const sole: IAutoMovieVector3 = markers.socket(placed, socket);
    if (!entry.feet[side].planted || supportHeight <= height ||
        Math.abs(sole.y - supportHeight) > AutoMovieEngineFilmTolerance.SITE)
      throw refuse("base", socket, sole.y - supportHeight, "both displayed soles must start planted on the declared level support above water");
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
    throw refuse("reach", "release", release, "a displayed marker is already at or below water when the flight starts");
  const velocity: IAutoMovieVector3 = { ...releaseVelocity() };

  const direct: IAutoMovieMotionHumanPosture = structuredClone(props.shape);
  const { rotation }: ReturnType<typeof turnHumanPosture> = turnHumanPosture(
    direct,
  );
  if (direct.rotation !== undefined) Object.assign(direct, humanPostureHeadingAngles(rotation));
  delete direct.rotation;
  direct.root = { x: 0, y: 0, z: 0 };
  const atShape: IAutoMovieResolvedBones = bonesAt(assemble(direct).pose);
  const feet: readonly IAutoMovieVector3[] = FEET.map((socket) =>
    markers.socket(atShape, socket),
  );
  let lowest: number = 0;
  for (let i: number = 1; i < feet.length; ++i)
    if (feet[i]!.y < feet[lowest]!.y) lowest = i;
  const socket: FootSocket = FEET[lowest]!;
  const first: IAutoMovieVector3 = feet[lowest]!;
  const other: readonly IAutoMovieVector3[] = BODY.map(
    (bone) => atShape[AutoMovieEngineBoneIndex[bone]]!.worldPosition,
  );
  if (other.some((point) => point.y <= first.y))
    throw refuse("reach", "shape", socket, "a non-sole body marker reaches the surface before or with the lowest foot marker");

  const shapeHips: IAutoMovieVector3 = atShape[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const drop: number = origin.y + (first.y - shapeHips.y) - height;
  const path: IWaterPath = preparePath(
    release,
    origin,
    drop,
    velocity,
    gravity,
  );
  if (!(path.time > release && path.time < Infinity))
    throw refuse("reach", "water", path.time, "the entry does not have a representable descending crossing after release");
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
  const shift: Pick<IWaterPatch, "x" | "z"> = {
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

  const foot: "leftFoot" | "rightFoot" = lowest < FEET.length / 2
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
      throw refuse("reach", "water", { time, point: root }, "the displayed entry markers leave the horizontal water patch");
  }

  function certifyLineup(hips: IAutoMovieVector3, time: number): void {
    // Under downward gravity the smallest hip height on the dry span is at
    // one of its ends (OpenStax University Physics Vol. 1, §4.3). The sum of
    // the rigid link lengths bounds each marker for every joint projection.
    const gap: number = Math.min(origin.y, hips.y) - markers.lever - height;
    if (gap <= AutoMovieEngineFilmTolerance.REFINEMENT)
      throw refuse("reach", "line-up", { time, gap }, "the displayed markers' geometric envelope needs more clearance during the shape change");
  }
}

/** Prepare the displayed sole and body marker demand and its angular lever. */
function prepareMarkers(body: IAutoMovieMotionHumanBody): IWaterMarkers {
  const sites: Readonly<Record<FootSocket, IAutoMovieMotionHumanBody["surfaces"]["sockets"][FootSocket]>> = body.surfaces.sockets;
  const bones: readonly AutoMovieHumanoidBone[] = [
    ...new Set([...BODY, ...FEET.map((name) => sites[name].bone)]),
  ];
  const lever: number = Math.max(
    ...BODY.map(boneLever),
    ...FEET.map((name) => boneLever(sites[name].bone) + AutoMovieEngineVector3.length(sites[name].point)),
  );
  return { bones, lever, height, socket };

  function socket(shown: IAutoMovieResolvedBones, name: FootSocket): IAutoMovieVector3 {
    const site = sites[name];
    const bone: IAutoMovieResolvedBone = shown[AutoMovieEngineBoneIndex[site.bone]]!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, site.point),
    );
  }

  function height(shown: IAutoMovieResolvedBones): number {
    return Math.min(
      ...BODY.map((bone) => shown[AutoMovieEngineBoneIndex[bone]]!.worldPosition.y),
      ...FEET.map((name) => socket(shown, name).y),
    );
  }

  function boneLever(marker: AutoMovieHumanoidBone): number {
    let length: number = 0;
    let name: AutoMovieHumanoidBone = marker;
    while (name !== "hips") {
      const bone = body.bones[AutoMovieEngineBoneIndex[name]]!;
      if (bone.parent === null)
        throw refuse("affordance", "rig", marker, "the marker must descend from the hips to certify dry clearance");
      length += AutoMovieEngineVector3.length(bone.rest.translation);
      name = bone.parent;
    }
    return length;
  }
}

interface IFeetFirstWaterEntry extends Omit<
  IAutoMovieMotionHumanFlight.IDive,
  "water"
> {
  water: IWaterPatch;
}

interface IWaterPatch {
  height: number;
  x: readonly [number, number];
  z: readonly [number, number];
}

type FootSocket = (typeof FEET)[number];

type IWaterPath = Pick<IAutoMovieMotionHumanFlight.IWaterEntryPrepared, "time" | "hips" | "velocity" | "hipsAt">;

type PrepareWaterPath = (release: number, origin: IAutoMovieVector3, drop: number, velocity: IAutoMovieVector3, gravity: number) => IWaterPath;

interface IWaterMarkers {
  bones: readonly AutoMovieHumanoidBone[];
  lever: number;
  height(shown: IAutoMovieResolvedBones): number;
  socket(shown: IAutoMovieResolvedBones, name: FootSocket): IAutoMovieVector3;
}

interface IMeasuredFeetFirstFlight {
  entry: Omit<IAutoMovieMotionHumanFlight.IWaterEntryPrepared, "hand" | "prepareImmersion"> & {
    foot: "leftFoot" | "rightFoot";
    socket: FootSocket;
  };
  takeoff: IAutoMovieMotionHumanPosture;
  highestGap: number;
  admitPatch(root: IAutoMovieVector3, time: number): void;
  certifyLineup(hips: IAutoMovieVector3, time: number): void;
}

function refuse(kind: "base" | "parameter" | "reach" | "affordance", axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind,
    axis,
    value,
    reason,
    fix: "stage a dry level launch and a direct feet-first shape over a patch that contains its entry and stop",
  });
}

const BODY: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "head",
  "leftHand",
  "rightHand",
  "leftFoot",
  "rightFoot",
];
const FEET = [
  "heelLeft",
  "soleLeft",
  "ballLeft",
  "toeLeft",
  "heelRight",
  "soleRight",
  "ballRight",
  "toeRight",
] as const;
const PLANTS = [
  ["left", "soleLeft"],
  ["right", "soleRight"],
] as const;
