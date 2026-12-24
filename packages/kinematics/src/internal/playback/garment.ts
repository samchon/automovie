import { AutoMovieGeometryKeyframeSearch as Search } from "@automovie/geometry";
import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";
import { AutoMoviePhysicsSoftBody } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";

export function garment(
  input: Motion.IGarment,
): ReturnType<Motion["physics"]["garment"]> {
  const { samples, topology, subject, item, material, cut } = structuredClone(
    input,
  );
  const { masses, particles, indices, flat, panels } = topology;
  if (!masses.length || !indices.length || indices.length % 3 ||
      particles.length !== flat.length || particles.length !== panels.length ||
      particles.some((id) => !Number.isSafeInteger(id) || id < 0 || id >= masses.length) ||
      indices.some((id) => !Number.isSafeInteger(id) || id < 0 || id >= particles.length) ||
      flat.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y)))
    return motionFailure("motion.garment", "parameter", subject, "a complete panel-to-particle mapping",
      "The recorded topology cannot be projected onto its physical particles.", ["topology"]);
  if (!samples.length) return motionFailure("motion.garment", "range", subject, "one or more frames",
    "The garment has no retained states.", ["samples"]);
  for (let i = 0; i < samples.length; ++i) {
    const row = samples[i]!;
    if (!Number.isFinite(row.time) || (i && (row.time <= samples[i - 1]!.time ||
        !Number.isFinite(row.time - samples[i - 1]!.time))) ||
        row.positions.length !== masses.length * 3 || !row.positions.every(Number.isFinite))
      return motionFailure("motion.garment", "range", subject, "strictly increasing complete particle samples",
        "A sample is out of order or lacks a finite position.", ["samples", i]);
  }
  const draw = AutoMoviePhysicsSoftBody.prepareSoftBodySurfaceGeometry({
    ...topology,
    id: subject,
  });
  const start = samples[0]!.time;
  const end = samples[samples.length - 1]!.time;
  const segment = samples.length === 1
    ? null
    : Search.prepareSegment(samples.length, (i) => samples[i]!.time, "next");
  return { success: true, value: {
    subject, item, cut, material, start, end,
    sample(time) {
      if (!(time >= start && time <= end)) return null;
      const step = !segment || time === end ? samples.length - 1 : segment(time);
      const a = samples[step]!;
      const b = samples[step + 1];
      let positions: number[];
      if (!b || time === a.time) positions = a.positions.slice();
      else {
        const u = (time - a.time) / (b.time - a.time);
        const oneMinusU = 1 - u;
        const srcA = a.positions;
        const srcB = b.positions;
        const len = srcA.length;
        positions = new Array<number>(len);
        for (let i = 0; i < len; ++i)
          positions[i] = oneMinusU * srcA[i]! + u * srcB[i]!;
      }
      return { time, support: a.support, surface: draw({ step, positions }) };
    },
  } };
}
