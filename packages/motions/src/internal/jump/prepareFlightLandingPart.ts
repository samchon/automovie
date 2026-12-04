import { AutoMovieEngineMotionSampling, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanPreparedPosture, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanLegGoal } from "../../compose/internal/prepareHumanLegGoal";
import { prepareStandRoot } from "../../compose/locomotion/prepareStandRoot";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import type { IFlightLanding } from "./IFlightLanding";
import { admitFlightLegKeys } from "./admitFlightLegKeys";
import { refuseFlightLanding } from "./refuseFlightLanding";

/** Adapt the existing swing's cubic landing absorption and minimum-jerk rise. */
export function prepareFlightLandingPart(
  context: IAutoMovieMotionHumanActionContext,
  landing: IFlightLanding,
): IAutoMovieMotionHumanPreparedPart {
  const { start, end, clockEnd, posture, speed, feet, depth }: IFlightLanding = landing;
  const { body }: IAutoMovieMotionHumanActionContext = context;
  if (depth !== undefined) AutoMovieMotionHumanRefusal.Bound.within("depth", depth, 0, 130, "deg");
  AutoMovieMotionHumanRefusal.Bound.least("speed", speed, 0, "m/s");
  const standing: IAutoMovieVector3 = prepareStandRoot(body)(
    { left: feet.left.ankle, right: feet.right.ankle },
    posture.yaw,
  );
  const hip: ReturnType<ReturnType<typeof prepareHipJoints>> = prepareHipJoints(body)(
    posture.root,
    humanPostureHeading(posture),
    posture.joints.hips,
  );
  let sink: number;
  if (depth === undefined) {
    // jumpLanding's ordinary absorption sits 0.12 hip heights below stance.
    sink = speed === 0 ? 0 : posture.root.y - standing.y + 0.12 * body.measure.hipHeight;
  } else {
    const short: ReturnType<ReturnType<typeof prepareHumanPostureShort>> = prepareHumanPostureShort(body)(
      depth,
    );
    sink = Math.max(short(hip.left, feet.left.ankle), short(hip.right, feet.right.ankle));
  }
  if (speed > 0 && sink <= 0)
    throw refuseFlightLanding("depth", depth ?? sink, "the descent needs positive room to absorb touchdown");
  if (sink < 0) throw refuseFlightLanding("depth", depth, "touchdown is already deeper than the requested knee flexion");
  const compression: number = speed === 0
    ? sink === 0
      ? 0
      : (end - start) / 2
    : (3 * sink) / speed;
  const lowest: number = start + compression;
  AutoMovieMotionHumanRefusal.Bound.above("end", end, lowest, "s");
  const ascentRate: number = 1 / (end - lowest);
  const compressionRate: number = compression === 0 ? 0 : 1 / compression;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const down: IAutoMovieVector3 = {
    ...posture.root,
    y: posture.root.y - sink,
  };
  const rise: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    standing,
    down,
  );
  const left: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    body,
    "left",
    feet.left,
    true,
  );
  const right: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    body,
    "right",
    feet.right,
    true,
  );
  const heading: ReturnType<typeof AutoMovieEngineQuaternion.prepareSlerp> =
    AutoMovieEngineQuaternion.prepareSlerp(
      humanPostureHeading(posture),
      humanPostureHeading({ yaw: posture.yaw, pitch: 0, roll: 0 }),
    );
  const read = (t: number): IAutoMovieMotionHumanPosture => {
    const ascending: boolean = t >= lowest;
    const up: number = ascending ? share((t - lowest) * ascentRate) : 0;
    const u: number = ascending ? 1 : (t - start) * compressionRate;
    const drop: number = speed === 0 ? share(u) : 1 - (1 - u) ** 3;
    const posed: IAutoMovieMotionHumanPosture = {
      ...posture,
      ...humanPostureHeadingAngles(heading(up)),
      root: ascending
        ? AutoMovieEngineVector3.addScaled(down, rise, up)
        : { ...posture.root, y: posture.root.y - sink * drop },
    };
    return {
      ...posed,
      limbs: { leftLeg: left(posed), rightLeg: right(posed) },
    };
  };
  admitFlightLegKeys(context, read, [start, lowest, end]);
  const name: string = `flightLanding:${start}:${end}`;
  const channels: IAutoMovieMotionHumanPreparedPosture["channels"] = [
    "root",
    "leftLeg",
    "rightLeg",
  ];
  return prepareHumanPart({
    tracks: [
      {
        type: "posture",
        name,
        slot: 0,
        start,
        end,
        over: true,
        channels,
        driven: channels,
        read,
      },
      { type: "goals", of: name, slot: 0, start, end },
    ],
    events: [
      { name: "touchdown", time: start },
      { name: "stood", time: end },
    ],
    contacts: (["left", "right"] as const).map((side) => ({
      part: `${side}Foot`,
      kind: "plant",
      start: start / clockEnd,
      end: end / clockEnd,
      support: { kind: "ground", height: feet[side].height },
    })),
    ends: { kind: "standing" },
  });
}
