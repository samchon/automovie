import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_CHANNEL_ORDER } from "../../action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { prepareHumanShapeBlend } from "../../pose-shape-blend/prepareHumanShapeBlend";
import { ZERO } from "../../reference-frames/ZERO";
import type { IHipOffset as IPrepareHumanFlightDiveLineupHipOffset } from "./IHipOffset";
import type { ILineupFlight as IPrepareHumanFlightDiveLineupLineupFlight } from "./ILineupFlight";
import type { IShapeKey as IPrepareHumanFlightDiveLineupShapeKey } from "./IShapeKey";
import type { ISpan as IPrepareHumanFlightDiveLineupSpan } from "./ISpan";
import type { PlaceLineup as PrepareHumanFlightDiveLineupPlaceLineup } from "./PlaceLineup";
import { direct as prepareHumanFlightDiveLineupDirect } from "./direct";
import { jointTravel as prepareHumanFlightDiveLineupJointTravel } from "./jointTravel";

/** Bind a measured flight to a preparer of dry line-up parts. */
export function prepareLineupReader(
  flight: IPrepareHumanFlightDiveLineupLineupFlight,
  hipOffset: IPrepareHumanFlightDiveLineupHipOffset["pose"],
  clear?: (span: IPrepareHumanFlightDiveLineupSpan, start: number, angular: number) => void,
  certify?: (hips: IAutoMovieVector3, time: number) => void,
): PrepareHumanFlightDiveLineupPlaceLineup {
  const { release, takeoff, shape, hipsAt, entryTime, finalOffset }: IPrepareHumanFlightDiveLineupLineupFlight = flight;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return prepareLineup;

  function prepareLineup(end: number, keys: readonly IPrepareHumanFlightDiveLineupShapeKey[] = [], placedHips?: IAutoMovieVector3): IAutoMovieMotionHumanPreparedPart {
    const bound: typeof AutoMovieMotionHumanRefusal.Bound =
      AutoMovieMotionHumanRefusal.Bound;
    bound.within("line-up", end, release, entryTime, "s", "both");
    const hips: IAutoMovieVector3 = placedHips ?? hipsAt(end);
    certify?.(hips, end);
    const lined: IAutoMovieMotionHumanPosture = {
      ...shape,
      root: AutoMovieEngineVector3.add(hips, finalOffset),
    };
    const stops: readonly IPrepareHumanFlightDiveLineupShapeKey[] = [
      { time: release, posture: takeoff },
      ...keys,
      { time: end, posture: lined },
    ];
    const spans: IPrepareHumanFlightDiveLineupSpan[] = [];
    let a: IAutoMovieMotionHumanPosture | undefined;
    let aTurn: IAutoMovieQuaternion | undefined;
    for (let i: number = 1; i < stops.length; ++i) {
      const first: IPrepareHumanFlightDiveLineupShapeKey = stops[i - 1]!;
      const next: IPrepareHumanFlightDiveLineupShapeKey = stops[i]!;
      const width: number = bound.above(
        "shape key interval",
        next.time - first.time,
        0,
        "s",
      );
      a ??= prepareHumanFlightDiveLineupDirect(first.posture);
      const b: IAutoMovieMotionHumanPosture = prepareHumanFlightDiveLineupDirect(
        next.posture,
      );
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
      const span: IPrepareHumanFlightDiveLineupSpan = {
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
        const angular: number = (AutoMovieEngineQuaternion.angle(aTurn, bTurn) + prepareHumanFlightDiveLineupJointTravel(a, b)) * (15 / 8) * rate;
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
