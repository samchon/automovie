import { AutoMovieEngineGravity, AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWireFlight,
} from "@automovie/interface";
import type { IWireArrestAdmission } from "./IWireArrestAdmission";
import { WIRE_ARREST_HOLD } from "./WIRE_ARREST_HOLD";
import { admitWireArrest } from "./admitWireArrest";

/**
 * Plan an arrested fall.
 *
 * @param context The action's context.
 * @returns The plan.
 * @throws On `drop`, `stop` or `seconds` out of range, and on `deceleration`
 *   when the stop needs more than the bound.
 */
export function planWireArrest(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWireFlight.IArrest>,
): IAutoMovieMotionHumanActionPlan {
  const params: IAutoMovieMotionHumanWireFlight.IArrest = context.params;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const bound: number = params.deceleration ?? 2 * g;
  const lower: number = params.duration ?? 1;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const top: number = entry.root.y;
  const { speed, needed }: IWireArrestAdmission = admitWireArrest(
    params,
    top,
    bound,
    lower,
  );

  // The clock: the free fall, the braking, the hold and the lowering.
  const fall: number = speed / g;
  const brake: number = speed / needed;
  const caught: number = fall + brake;
  const held: number = caught + WIRE_ARREST_HOLD;
  const duration: number = held + lower;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function height(t: number): number {
    if (t < fall) return top - 0.5 * g * t * t;
    if (t < caught) {
      const u: number = t - fall;
      return top - params.drop - (speed * u - 0.5 * needed * u * u);
    }
    if (t < held) return params.stop;
    return (
      params.stop *
      (1 - share((t - held) / lower))
    );
  }
  return {
    end: duration,
    events: [
      { name: "fall", time: 0 },
      { name: "caught", time: fall },
      { name: "stopped", time: caught },
      { name: "lowered", time: held },
      { name: "land", time: duration },
    ],
    contacts: [
      {
        part: "leftFoot",
        kind: "plant",
        start: 1,
        end: 1,
        support: { kind: "ground" },
      },
      {
        part: "rightFoot",
        kind: "plant",
        start: 1,
        end: 1,
        support: { kind: "ground" },
      },
    ],
    physicalWindow: null,
    posture: (t: number): IAutoMovieMotionHumanPosture => ({
      ...entry,
      root: { ...entry.root, y: height(Math.min(duration, Math.max(0, t))) },
    }),
  };
}
