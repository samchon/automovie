import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import type { IClipFrame } from "./IClipFrame";
import type { IClipHold } from "./IClipHold";
import type { IClipSpan } from "./IClipSpan";
import { clipFinding } from "./clipFinding";
import { compareClipPoses } from "./compareClipPoses";
import { prepareClipBody } from "./prepareClipBody";

/**
 * What an author has to see although the fit was written: a jump of the recording that no
 * body makes, a stated touch that does not stand still, and sites that cannot all touch.
 *
 * @param bodies The swept links of the rig at each sample.
 */
export function warnClipFit(
  { rig, map, tolerance }: AutoMovieKinematicsClipFitting.IProps,
  frames: readonly IClipFrame[],
  bodies: readonly Float64Array[],
  spans: readonly IClipSpan[],
  holds: readonly IClipHold[],
  estimates?: ReadonlySet<number>,
): readonly Finding[] {
  const findings: Finding[] = [];
  const place: ReturnType<typeof prepareClipBody> = prepareClipBody(rig);
  let jump: { readonly distance: number; readonly angle: number; readonly time: number } | null = null;
  frames.forEach(({ jumps }, index) => {
    if (!jumps) return;
    const { distance, angle } = compareClipPoses(place(bodies[index]!), place(bodies[index + 1]!));
    if (
      !jump || distance / tolerance.distance + angle / tolerance.angle > jump.distance / tolerance.distance + jump.angle / tolerance.angle
    )
      jump = { distance, angle, time: frames[index + 1]!.time };
  });
  if (jump) {
    const { distance, angle, time } = jump as { readonly distance: number; readonly angle: number; readonly time: number };
    findings.push(clipFinding("warning", {
      kind: "conflict", segments: ["clip"], value: [distance, angle], expected: "A recording that moves without a jump",
      reason: `At ${time} s the recording jumps by ${distance} m and ${angle} degrees, which is played within the tolerance of time.`,
      fix: "Use linear or cubic keys, or cut the recording there.",
    }));
  }
  spans.forEach(({ contact, during: { start, end } }, index) => {
    const { slide, lift, bent }: IClipHold = holds[index]!;
    const { id, when } = map.contacts[contact]!;
    if (when.type === "stated" && Math.max(slide, lift) > tolerance.distance)
      findings.push(clipFinding("warning", {
        kind: "conflict", segments: ["map", "contacts", contact, "when"], value: [slide, lift],
        expected: `A point that stays within ${tolerance.distance} m`,
        reason: `From ${start} to ${end} s ${id} slides by ${slide} m and leaves its support by ${lift} m, and the relation holds it at one place.` +
          (estimates?.has(contact) ? " The endpoint leaves the plane. The mean and extremes are sampled estimates because the motion between samples could not be bounded." : ""),
        fix: "Let the times be found, state two spans with the step between them, or open the direction in which it slides.",
      }));
    if (bent > tolerance.distance)
      findings.push(clipFinding("warning", {
        kind: "conflict", segments: ["map", "contacts", contact], value: bent,
        expected: `Sites within ${tolerance.distance} m of one plane`,
        reason: `The sites that touch together with ${id} from ${start} to ${end} s lie ${bent} m off their common plane, so they cannot all touch.`,
        fix: "Take one of them out of this span.",
      }));
  });
  return findings;
}

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
