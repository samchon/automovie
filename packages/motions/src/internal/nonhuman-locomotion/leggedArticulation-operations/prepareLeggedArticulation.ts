import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ZERO } from "../../reference-frames/ZERO";
import type { ILeggedArticulationKey } from "./ILeggedArticulationKey";
import type { LeggedArticulationGuide } from "./LeggedArticulationGuide";
import type { ISegment } from "./prepareLeggedArticulation-operations/ISegment";
import { hermite } from "./prepareLeggedArticulation-operations/hermite";
import { inverseRightJacobian } from "./prepareLeggedArticulation-operations/inverseRightJacobian";
import { readLeggedArticulationExp } from "./readLeggedArticulationExp";
import { readLeggedArticulationLog } from "./readLeggedArticulationLog";

export function prepareLeggedArticulation(keys: readonly ILeggedArticulationKey[]): LeggedArticulationGuide {
  const times: readonly number[] = keys.map(
    (key: ILeggedArticulationKey): number => key.time,
  );
  const last: number = times.length - 1;
  const spans: number[] = [];
  for (let i: number = 0; i < last; ++i) spans.push(times[i + 1]! - times[i]!);
  // Per link: each segment's start rotation and its polynomial in that
  // rotation's own tangent space, so no reference rotation enters.
  const starts: IAutoMovieQuaternion[][] = [];
  const segments: ISegment[][] = [];
  const links: number = keys[0]!.rotations.length;
  for (let j: number = 0; j < links; ++j) {
    const q: IAutoMovieQuaternion[] = keys.map(
      (key: ILeggedArticulationKey): IAutoMovieQuaternion =>
        AutoMovieEngineQuaternion.normalize(key.rotations[j]!),
    );
    // Each segment's chord, the body rotation vector from one key to the
    // next; its axis is the same in either key's frame.
    const chords: IAutoMovieVector3[] = [];
    for (let i: number = 0; i < last; ++i)
      chords.push(
        readLeggedArticulationLog(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(q[i]!),
            q[i + 1]!,
          ),
        ),
      );
    // Three-point body angular velocities at the keys; one-sided at the
    // ends.
    const velocities: IAutoMovieVector3[] = q.map(
      (_: IAutoMovieQuaternion, i: number): IAutoMovieVector3 => {
        if (last === 0) return ZERO;
        const side: ILeggedArticulationKey["rate"] = keys[i]!.rate;
        if (i === 0 || (side === "after" && i < last))
          return AutoMovieEngineVector3.scale(chords[i]!, 1 / spans[i]!);
        if (i === last || side === "before")
          return AutoMovieEngineVector3.scale(
            chords[i - 1]!,
            1 / spans[i - 1]!,
          );
        const before: number = spans[i - 1]!;
        const after: number = spans[i]!;
        return AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(chords[i - 1]!, after / before),
            AutoMovieEngineVector3.scale(chords[i]!, before / after),
          ),
          1 / (before + after),
        );
      },
    );
    starts.push(q.slice(0, Math.max(1, last)));
    segments.push(
      chords.map(
        (chord: IAutoMovieVector3, i: number): ISegment =>
          hermite(
            ZERO,
            velocities[i]!,
            chord,
            // The end rate in the tangent space whose exponential reaches
            // the next key with its body angular velocity there.
            inverseRightJacobian(chord, velocities[i + 1]!),
            spans[i]!,
          ),
      ),
    );
  }
  const keyBy: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      times.length,
      (index: number): number => times[index]!,
    );
  function at(t: number): readonly IAutoMovieQuaternion[] {
    if (last === 0 || t <= times[0]!) return keys[0]!.rotations;
    if (t >= times[last]!) return keys[last]!.rotations;
    const low: number = keyBy(t) - 1;
    const local: number = t - times[low]!;
    return starts.map(
      (
        start: readonly IAutoMovieQuaternion[],
        j: number,
      ): IAutoMovieQuaternion => {
        const s: ISegment = segments[j]![low]!;
        return AutoMovieEngineQuaternion.multiply(
          start[low]!,
          readLeggedArticulationExp({
            x: s.a.x + local * (s.b.x + local * (s.c.x + local * s.d.x)),
            y: s.a.y + local * (s.b.y + local * (s.c.y + local * s.d.y)),
            z: s.a.z + local * (s.b.z + local * (s.c.z + local * s.d.z)),
          }),
        );
      },
    );
  }
  return at;
}
