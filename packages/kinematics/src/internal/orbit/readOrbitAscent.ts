import {
  AutoMovieGeometryKeyframeSearch,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryGravity as Gravity,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IOrbitAscentFlight } from "./IOrbitAscentFlight";
import type { IOrbitAscentPhase } from "./IOrbitAscentPhase";
import type { IOrbitAscentPlan } from "./IOrbitAscentPlan";
import { copyOrbitalFrame } from "./copyOrbitalFrame";
import { holdOrbitAscentFrame } from "./holdOrbitAscentFrame";
import { orbitAscentBurnMass } from "./orbitAscentBurnMass";
import { orbitAscentPitch } from "./orbitAscentPitch";
import { readOrbitAscentPhase } from "./readOrbitAscentPhase";

/** Prepare a reader of an admitted ascent. It holds the pad before ignition and the cutoff's frame after it. */
export function readOrbitAscent(
  { start, end, pad, heading, pitch, phases, cutoff }: IOrbitAscentPlan,
): (t: number) => IAutoMovieMotionFrameSample {
  const gravity: number = Gravity.STANDARD;
  const x: number = Math.sin(heading * AutoMovieGeometryQuaternion.DEG2RAD);
  const z: number = Math.cos(heading * AutoMovieGeometryQuaternion.DEG2RAD);
  const axis: IAutoMovieVector3 = { x: z, y: 0, z: -x };
  const turn: (deg: number) => IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle(
    axis,
  );
  const yaw: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    heading,
  );
  const flights: readonly ((t: number) => IOrbitAscentFlight)[] = phases.map(
    readOrbitAscentPhase,
  );
  const find: (t: number) => number = AutoMovieGeometryKeyframeSearch.prepareFirstAfter(
    phases.length,
    (index: number): number => phases[index]!.end,
  );
  function frame(
    t: number,
    sample: IOrbitAscentFlight,
    thrust: number,
  ): IAutoMovieMotionFrameSample {
    const { angle, command } = orbitAscentPitch(
      pitch,
      t,
      sample.ahead,
      sample.up,
    );
    const rate: number = t < pitch.start
      ? 0
      : sample.ahead > 0 && angle > command
        ? ((gravity / Math.hypot(sample.ahead, sample.up)) * Math.sin(angle))
        : t < pitch.start + pitch.angle
          ? AutoMovieGeometryQuaternion.DEG2RAD
          : 0;
    const horizontal: number = thrust * Math.sin(angle);
    return {
      transform: {
        position: {
          x: pad.x + x * sample.distance,
          y: pad.y + sample.height,
          z: pad.z + z * sample.distance,
        },
        rotation: AutoMovieGeometryQuaternion.multiply(
          turn(angle / AutoMovieGeometryQuaternion.DEG2RAD),
          yaw,
        ),
      },
      velocity: { x: x * sample.ahead, y: sample.up, z: z * sample.ahead },
      angularVelocity: { x: axis.x * rate, y: 0, z: axis.z * rate },
      acceleration: {
        x: x * horizontal,
        y: thrust * Math.cos(angle) - gravity,
        z: z * horizontal,
      },
    };
  }
  const entry: IAutoMovieMotionFrameSample["transform"] = {
    position: pad,
    rotation: yaw,
  };
  const last: IAutoMovieMotionFrameSample = frame(end, cutoff, 0);
  return (t: number): IAutoMovieMotionFrameSample => {
    if (t < start) return holdOrbitAscentFrame(entry);
    if (t > end) return holdOrbitAscentFrame(last.transform);
    if (t === end) return copyOrbitalFrame(last);
    const index: number = find(t);
    const phase: IOrbitAscentPhase = phases[index]!;
    const drive: number = phase.type === "coast"
      ? 0
      : phase.burn.thrust / orbitAscentBurnMass(phase.burn, t);
    return frame(t, flights[index]!(t - phase.start), drive);
  };
}
