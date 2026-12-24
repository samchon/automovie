import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanCustody,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { sampleProp } from "../performance/sampleProp";
import type { IRelease } from "./IRelease";
import { incomingFrames } from "./incomingFrames";
import { incomingVelocity } from "./incomingVelocity";

/** Resolve the material line on the fitted incoming pose, before recoil. */
export function looseRelease(
  row: Reader.IAction,
  request: IAutoMovieMotionHumanCustody.ILooseProps<string>,
  time: number,
  reader: Reader,
): IAutoMovieResult<IRelease, IAutoMovieCompilerFinding, null> {
  const { prop, side, speed } = request;
  const line = request.line ??
    { type: "own" as const, from: request.from, to: request.to };
  if (speed < 0)
    return motionFailure("motion.flight", "range", speed, "a finite nonnegative release speed",
      "The speed cannot describe the relative motion.", ["speed"]);
  const instant = { filmSecond: time, side: "left" } as const;
  const sample = reader.read(instant);
  if (!sample.success) return sample;
  const pose = sample.value;
  const frame = sampleProp(reader, pose, instant, prop);
  if (!frame || !("rotation" in frame))
    return motionFailure("motion.flight", "reference", prop, "a posed projectile before release",
      "The release frame is unavailable.");
  function point(name: string): Vector | undefined {
    const site = sampleProp(reader, pose, instant, prop, name);
    return site ? ("position" in site ? site.position : site.point) : undefined;
  }
  let axis: Vector | undefined;
  if (line.type === "mouth") {
    const site = sampleProp(
      reader,
      sample.value,
      instant,
      line.prop,
      line.site,
    );
    if (site)
      axis =
        "rotation" in site ? Q.rotateVector(site.rotation, { x: 0, y: 1, z: 0 }) : site.normal;
  } else {
    const from = point(line.from), to = point(line.to);
    if (from && to) axis = V.subtract(to, from);
  }
  const length = axis && V.length(axis);
  if (!axis || !length || Math3.overflowsBinary64(length))
    return motionFailure("motion.flight", "reference", prop, "a nonzero measured release direction",
      "The mouth axis or the projectile's two material points are unresolved.", ["line"]);
  const incoming = incomingFrames(row, prop, time, reader);
  if (!incoming.success) return incoming;
  const { start, mid, first, middle } = incoming.value;
  const drift = incomingVelocity(
    start,
    mid,
    time,
    first.position,
    middle.position,
    frame.position,
  );
  const velocity = V.addScaled(
    drift,
    { x: axis.x / length, y: axis.y / length, z: axis.z / length },
    speed,
  );
  // Detect overflow in own summed world velocity.
  if (Math3.overflowsBinary64(V.length(velocity)))
    return motionFailure("motion.flight", "range", prop, "finite world velocity",
      "The launcher and relative speeds exceed the available range.");
  return {
    success: true,
    value: {
      prop,
      row,
      time,
      frame,
      props: {
        prop,
        time: request.time,
        sides: side ? [side] : [],
        aim: { type: "velocity", velocity },
      },
    },
  };
}
