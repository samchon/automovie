import { AutoMovieEngineKeyframeSearch, AutoMovieEngineMotionVehicle } from "@automovie/engine";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicle,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
  IAutoMovieVector3,
  IAutoMovieVehicleAckermann,
} from "@automovie/interface";
import { type IVehicleRollGridInput, sampleVehicleRollGrid } from "./vehicleRoll";

/** Bind each slide to its trajectory knots and both ends of each entry ramp. */
export function prepareVehicleSlides<Link extends string>(
  vehicle: IAutoMovieVehicleAckermann<Link>,
  trajectory: IAutoMovieMotionTrajectory.IPlan,
  slips: readonly IAutoMovieMotionVehicleDrive.ISlip[],
): ISlides | IAutoMovieMotionVehicleDriveFailure | undefined {
  const windows: IWindow[] = [];
  const knots: number[] = [...trajectory.knots];
  const ideal = AutoMovieEngineMotionVehicle.prepareAckermann(vehicle);
  const grid = sampleVehicleRollGrid(trajectory.knots)
    .map((t) => trajectory.at(t).distance);
  for (const [index, slip] of slips.entries()) {
    if (
      slip.from < (slips[index - 1]?.to ?? 0) ||
      slip.to <= slip.from ||
      slip.to > trajectory.length ||
      slip.ramp < 0
    )
      return {
        success: false,
        axis: `slips[${index}]`,
        value: slip.from,
        feasible: null,
        reason:
          "the slide needs an ordered interval on the path and nonnegative ramps",
        fix: "place the slide within the path after the preceding slide",
      } satisfies IAutoMovieMotionVehicleDriveFailure;
    if (slip.angle === 0 && !slip.handbrake) continue;
    const read = AutoMovieEngineMotionVehicle.prepareSlip({
      ...vehicle,
      ...slip,
    });
    const ramp = Math.min(slip.ramp, (slip.to - slip.from) / 2);
    const boundaries = [slip.from, slip.from + ramp, slip.to - ramp, slip.to];
    knots.push(...boundaries.map(trajectory.when));
    const stations = [
      ...boundaries,
      ...grid.filter((s) => slip.from < s && s < slip.to),
    ]
      .sort((a, b) => a - b)
      .filter((s, i, all) => i === 0 || s !== all[i - 1]);
    const samples: IFrame[] = [];
    for (const station of stations) {
      const state = trajectory.at(trajectory.when(station));
      const angle =
        ramp === 0
          ? slip.angle
          : slip.angle *
            Math.min(
              1,
              (station - slip.from) / ramp,
              (slip.to - station) / ramp,
            );
      const result = read({ ...state, angle, handbrake: false });
      if (!result.success)
        return {
          ...result,
          reason: `slide ${index} at ${station} m exceeds its ${result.type} limit`,
        };
      const steer = result.value.steer;
      if (Math.abs(steer.mean * vehicle.ratio) > vehicle.lock)
        return {
          success: false,
          axis: `slips[${index}].angle`,
          value: angle,
          feasible: null,
          reason: "the countersteer exceeds the steering column lock",
          fix: "reduce the angle or widen the bend",
        } satisfies IAutoMovieMotionVehicleDriveFailure;
      const baseline = ideal(state) as IAutoMovieMotionVehicle.ISuccess;
      samples.push({
        angle,
        mean: steer.mean - baseline.value.mean,
        left: steer.left - baseline.value.left,
        right: steer.right - baseline.value.right,
        rolling:
          state.speed === 0
            ? Math.cos((angle * Math.PI) / 180)
            : Math.abs(result.value.wheel) / state.speed,
      });
    }
    const after = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      stations.length,
      (i) => stations[i]!,
    );
    windows.push({
      from: slip.from,
      to: slip.to,
      locked: slip.handbrake === true,
      at: (s: number): IFrame => {
        const b = Math.min(stations.length - 1, Math.max(1, after(s)));
        const a = b - 1;
        const u = (s - stations[a]!) / (stations[b]! - stations[a]!);
        const first = samples[a]!,
          last = samples[b]!;
        function value(key: keyof IFrame): number {
          return first[key] + u * (last[key] - first[key]);
        }
        return {
          angle: value("angle"),
          mean: value("mean"),
          left: value("left"),
          right: value("right"),
          rolling: value("rolling"),
        };
      },
    });
  }
  if (windows.length === 0) return undefined;
  const after = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    windows.length,
    (i) => windows[i]!.from,
  );
  function window(s: number): IWindow | undefined {
    const found = windows[after(s) - 1];
    return found && s < found.to ? found : undefined;
  }
  return {
    knots: knots
      .sort((a, b) => a - b)
      .filter((t, i, all) => i === 0 || t !== all[i - 1]),
    frame: (s: number) => window(s)?.at(s),
    factor: (
      centre: IAutoMovieVector3,
      rolling: (s: IVehicleRollGridInput) => number,
    ) => {
      const rear = centre.z + vehicle.rear < vehicle.wheelbase / 2;
      return (s: IVehicleRollGridInput): number => {
        const active = window(s.distance);
        if (!active) return rolling(s);
        if (rear && active.locked) return 0;
        const frame = active.at(s.distance);
        if (frame.angle === 0) return rolling(s);
        const turn = s.reverse ? -s.curvature : s.curvature;
        const longitudinal = frame.rolling - centre.x * turn;
        let rate = Math.abs(longitudinal);
        if (!rear) {
          const base = ideal(s) as IAutoMovieMotionVehicle.ISuccess;
          const steer =
            centre.x > 0
              ? base.value.left + frame.left
              : base.value.right + frame.right;
          rate = Math.abs(longitudinal / Math.cos((steer * Math.PI) / 180));
        }
        return Math.hypot(rate, s.grade) / Math.hypot(1, s.grade);
      };
    },
  };
}

interface IFrame {
  angle: number;
  mean: number;
  left: number;
  right: number;
  rolling: number;
}

interface IWindow {
  from: number;
  to: number;
  locked: boolean;
  at(distance: number): IFrame;
}

interface ISlides {
  knots: readonly number[];
  frame(distance: number): IFrame | undefined;
  factor(
    centre: IAutoMovieVector3,
    rolling: (state: IVehicleRollGridInput) => number,
  ): (state: IVehicleRollGridInput) => number;
}
