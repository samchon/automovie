import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionBound,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../../internal/action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../internal/body-kinematics/humanPostureHeadingAngles";
import {
  prepareAssembleHumanPosture,
} from "../../internal/body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanShapeBlend } from "../../internal/pose-shape-blend/prepareHumanShapeBlend";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { turnHumanPosture } from "../../internal/body-kinematics/turnHumanPosture";
import { prepareHumanFlightIncoming } from "../../internal/airborne-motion/prepareHumanFlightIncoming";

export namespace prepareHumanFlightDiveLineup {
  /** Bind direct airborne shape keys to the measured hands-first entry path. */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext,
    props: Omit<IAutoMovieMotionHumanFlight.IWaterEntry, "takeoff" | "velocity"> & { velocity?: IAutoMovieVector3 },
    measure: (props: IAutoMovieMotionHumanFlight.IWaterEntry) => IAutoMovieMotionHumanFlight.IWaterEntryPrepared,
  ): IPreparedDive {
    const { body }: IAutoMovieMotionHumanActionContext = context;
    const { release, water, gravity = AutoMovieEngineGravity.STANDARD } = props;
    const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(
      body,
    );
    const bonesAt: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      MARKERS,
    );
    const offset: IHipOffset = prepareHipOffset(body, assemble);
    const incoming: ReturnType<typeof prepareHumanFlightIncoming> = prepareHumanFlightIncoming(
      context,
      release,
    );
    const takeoff: IAutoMovieMotionHumanPosture = incoming.posture;
    const velocity: IAutoMovieVector3 = props.velocity ?? incoming.motion?.(offset.point) ?? context.entry.velocity.linear;
    const entry: IAutoMovieMotionHumanFlight.IWaterEntryPrepared = measure({
      ...props,
      takeoff,
      velocity,
    });
    const shape: IAutoMovieMotionHumanPosture = direct(entry.posture);
    const finalOffset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      shape.root,
      entry.hips,
    );
    const longest: number = Math.max(...MARKERS.map(lever));
    return {
      entry,
      prepareLineup: prepareLineupReader(
        {
          release,
          takeoff,
          shape,
          hipsAt: entry.hipsAt,
          entryTime: entry.time,
          finalOffset,
        },
        offset.pose,
        clear,
      ),
    };

    function lever(marker: AutoMovieHumanoidBone): number {
      let length: number = 0;
      let bone: AutoMovieHumanoidBone = marker;
      while (bone !== "hips") {
        const index: number = AutoMovieEngineBoneIndex[bone];
        const parent: AutoMovieHumanoidBone | null = body.bones[index]!.parent;
        if (parent === null) break;
        length += AutoMovieEngineVector3.distance(body.rest[index]!, body.rest[AutoMovieEngineBoneIndex[parent]]!);
        bone = parent;
      }
      return length;
    }

    function clear(span: ISpan, start: number, angular: number): void {
      const vertical: number = Math.max(
        Math.abs(velocity.y - gravity * (start - release)),
        Math.abs(velocity.y - gravity * (span.end - release)),
      );
      const speed: number = AutoMovieEngineMotionBound.chainSpeed(
        vertical,
        [angular],
        [longest],
      )!;
      // Conservative advancement with the FCL angular lever bound already
      // implemented by AutoMovieEngineMotionBound.chainSpeed.
      for (let time: number = start;;) {
        const shown: IAutoMovieResolvedBones = bonesAt(
          assemble(span.at(time)).pose,
        );
        const gap: number = Math.min(...MARKERS.map((bone) => shown[AutoMovieEngineBoneIndex[bone]]!.worldPosition.y)) - water;
        if (gap <= AutoMovieEngineFilmTolerance.REFINEMENT)
          throw refuse("line-up", time, "a displayed marker reaches the water before the dry line-up");
        if (time === span.end) return;
        const next: number = Math.min(span.end, time + gap / (2 * speed));
        if (next === time) throw refuse("line-up", time, "the dry interval cannot be certified at the current clock resolution");
        time = next;
      }
    }
  }

  /** Prepare the dry line-up from a measured takeoff and a marker envelope. */
  export function prepareHumanFlightMeasuredLineup(
    body: IAutoMovieMotionHumanBody,
    flight: ILineupFlight,
    certify: (hips: IAutoMovieVector3, time: number) => void,
  ): PlaceLineup {
    return prepareLineupReader(
      flight,
      prepareHipOffset(body).pose,
      undefined,
      certify,
    );
  }

  function prepareLineupReader(
    flight: ILineupFlight,
    hipOffset: IHipOffset["pose"],
    clear?: (span: ISpan, start: number, angular: number) => void,
    certify?: (hips: IAutoMovieVector3, time: number) => void,
  ): PlaceLineup {
    const { release, takeoff, shape, hipsAt, entryTime, finalOffset }: ILineupFlight = flight;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return prepareLineup;

    function prepareLineup(end: number, keys: readonly IShapeKey[] = [], placedHips?: IAutoMovieVector3): IAutoMovieMotionHumanPreparedPart {
      const bound = AutoMovieMotionHumanRefusal.Bound;
      bound.within("line-up", end, release, entryTime, "s", "both");
      const hips: IAutoMovieVector3 = placedHips ?? hipsAt(end);
      certify?.(hips, end);
      const lined: IAutoMovieMotionHumanPosture = {
        ...shape,
        root: AutoMovieEngineVector3.add(hips, finalOffset),
      };
      const stops: readonly IShapeKey[] = [
        { time: release, posture: takeoff },
        ...keys,
        { time: end, posture: lined },
      ];
      const spans: ISpan[] = [];
      let a: IAutoMovieMotionHumanPosture | undefined;
      let aTurn: IAutoMovieQuaternion | undefined;
      for (let i: number = 1; i < stops.length; ++i) {
        const first: IShapeKey = stops[i - 1]!;
        const next: IShapeKey = stops[i]!;
        const width: number = bound.above(
          "shape key interval",
          next.time - first.time,
          0,
          "s",
        );
        a ??= direct(first.posture);
        const b: IAutoMovieMotionHumanPosture = direct(next.posture);
        aTurn ??= humanPostureHeading(a);
        const bTurn: IAutoMovieQuaternion = humanPostureHeading(b);
        const turn: ReturnType<typeof AutoMovieEngineQuaternion.prepareSlerp> = AutoMovieEngineQuaternion.prepareSlerp(
          aTurn,
          bTurn,
        );
        const joints: ReturnType<typeof prepareHumanShapeBlend> = prepareHumanShapeBlend(
          a.joints,
          b.joints,
        );
        const rate: number = 1 / width;
        const span: ISpan = {
          end: next.time,
          at: (t: number): IAutoMovieMotionHumanPosture => {
            if (t === release) return takeoff;
            if (t === end) return lined;
            const weight: number = share((t - first.time) * rate);
            const direction: IAutoMovieQuaternion = turn(weight);
            const pose: IAutoMovieMotionHumanPosture = {
              root: ZERO,
              ...humanPostureHeadingAngles(direction),
              joints: joints(weight),
              limbs: {},
            };
            return {
              ...pose,
              root: AutoMovieEngineVector3.subtract(
                hipsAt(t),
                hipOffset(pose, direction),
              ),
            };
          },
        };
        // Minimum jerk has maximum normalized slope 15/8. A marker's speed
        // combines the ballistic hip translation and angular travel times its lever.
        if (clear !== undefined) {
          const angular: number = (AutoMovieEngineQuaternion.angle(aTurn, bTurn) + jointTravel(a, b)) * (15 / 8) * rate;
          clear(span, first.time, angular);
        }
        spans.push(span);
        a = b;
        aTurn = bTurn;
      }
      const firstAfter: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        spans.length,
        (i: number): number => spans[i]!.end,
      );
      return prepareHumanPart({
        tracks: [
          {
            type: "posture",
            name: `flightDiveLineup:${release}:${end}`,
            slot: 0,
            start: release,
            end,
            over: true,
            channels: HUMAN_CHANNEL_ORDER,
            driven: HUMAN_CHANNEL_ORDER,
            read: (t: number): IAutoMovieMotionHumanPosture =>
              spans[Math.min(firstAfter(t), spans.length - 1)]!.at(t),
          },
        ],
        events: [
          { name: "takeoff", time: release },
          { name: "lineup", time: end },
        ],
      });
    }
  }

  function prepareHipOffset(
    body: IAutoMovieMotionHumanBody,
    assembly?: ReturnType<typeof prepareAssembleHumanPosture>,
  ): IHipOffset {
    const hip = body.bones[AutoMovieEngineBoneIndex.hips]!;
    if (hip.parent === null)
      return {
        pose: (_posture, rotation): IAutoMovieVector3 =>
          AutoMovieEngineQuaternion.rotateVector(rotation, hip.rest.translation),
        point: (posture): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(posture.root, AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(posture), hip.rest.translation)),
      };
    const assemble: ReturnType<typeof prepareAssembleHumanPosture> = assembly ?? prepareAssembleHumanPosture(body);
    const hipsAt: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
      "hips",
    ]);
    const point: IHipOffset["point"] = (posture): IAutoMovieVector3 =>
      hipsAt(
        assemble(posture).pose,
      )[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    return { point, pose: point };
  }

  interface IPreparedDive {
    entry: IAutoMovieMotionHumanFlight.IWaterEntryPrepared;
    prepareLineup(end: number, keys?: readonly IShapeKey[]): IAutoMovieMotionHumanPreparedPart;
  }

  interface ILineupFlight {
    release: number;
    takeoff: IAutoMovieMotionHumanPosture;
    shape: IAutoMovieMotionHumanPosture;
    hipsAt(t: number): IAutoMovieVector3;
    entryTime: number;
    finalOffset: IAutoMovieVector3;
  }

  interface IHipOffset {
    pose(posture: IAutoMovieMotionHumanPosture, rotation: IAutoMovieQuaternion): IAutoMovieVector3;
    point(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3;
  }

  type PlaceLineup = (end: number, keys?: readonly IShapeKey[], placedHips?: IAutoMovieVector3) => IAutoMovieMotionHumanPreparedPart;

  interface IShapeKey {
    time: number;
    posture: IAutoMovieMotionHumanPosture;
  }

  interface ISpan {
    end: number;
    at(t: number): IAutoMovieMotionHumanPosture;
  }

  function direct(posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture {
    if (Object.values(posture.limbs).some((goal) => goal !== undefined) || Object.values(posture.digits ?? {}).some((goal) => goal !== undefined))
      throw refuse("shape", "goal", "airborne shape keys need direct joint angles");
    if (posture.rotation === undefined) return posture;
    const { position, rotation }: ReturnType<typeof turnHumanPosture> = turnHumanPosture(
      posture,
    );
    const { rotation: _, ...rest } = posture;
    return { ...rest, root: position, ...humanPostureHeadingAngles(rotation) };
  }

  function jointTravel(a: IAutoMovieMotionHumanPosture, b: IAutoMovieMotionHumanPosture): number {
    const bones: AutoMovieHumanoidBone[] = Object.keys({
      ...a.joints,
      ...b.joints,
    }) as AutoMovieHumanoidBone[];
    let degrees: number = 0;
    for (const bone of bones) {
      const x: readonly [number, number, number] = a.joints[bone] ?? ANGLES;
      const y: readonly [number, number, number] = b.joints[bone] ?? ANGLES;
      degrees += Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]);
    }
    return degrees * Math.PI / 180;
  }

  function refuse(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis,
      value,
      reason,
      fix: "give reachable direct dive shapes that line up in dry air before the measured crossing",
    });
  }

  const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const ANGLES: readonly [0, 0, 0] = [0, 0, 0];
  const MARKERS: readonly AutoMovieHumanoidBone[] = [
    "hips",
    "leftHand",
    "rightHand",
    "head",
    "leftFoot",
    "rightFoot",
  ];
}
