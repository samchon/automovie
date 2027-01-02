import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import type { IHumanHairHelix } from "../scalp-hair/IHumanHairHelix";
import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import { HUMAN_HAIR_WAVE } from "./HUMAN_HAIR_WAVE";
import { frameHumanHair } from "./frameHumanHair";

/**
 * Wind the curl of a style about one hair.
 *
 * The helix opens over the first quarter, or over one turn where that is
 * shorter, so that coils start at the scalp. Hair that lies on the head has no
 * room to wind into it, and its wave flattens to the side. Waves wider than a
 * curl swing from side to side more than out.
 *
 * @reference [charbaby](https://github.com/directed-games/charbaby): a helix that opens over
 *   the first quarter. The axes carried without twist, the shorter opening and the flattening
 *   are ours. ESTIMATE: a wave goes out for 0.4 of its way aside
 *
 * @param path Points from the centre of the head, metres, changed in place.
 * @param from Index of the point that stays in place.
 * @param helix Curl.
 * @param phase Turn at the root, radians.
 * @param shell Skin of the head.
 */
export function curlHumanHair(
  path: Float64Array,
  from: number,
  helix: IHumanHairHelix,
  phase: number,
  shell: IHumanHairShell,
): void {
  const line: Float64Array = path.slice(3 * from);
  const frames: Float64Array = frameHumanHair(line);
  const count: number = line.length / 3;
  const arcs: Float64Array = new Float64Array(count);
  for (let k: number = 1; k < count; ++k)
    arcs[k] = arcs[k - 1]! + AutoMovieGeometryMath.hypot(
      line[3 * k]! - line[3 * k - 3]!, line[3 * k + 1]! - line[3 * k - 2]!, line[3 * k + 2]! - line[3 * k - 1]!,
    );
  const open: number = Math.max(
    1e-6,
    Math.min(helix.pitch, Math.max(arcs[count - 1]! / 4, helix.pitch / 4)),
  );
  for (let k: number = 1; k < count; ++k) {
    const [x, y, z]: number[] = [
      line[3 * k]!,
      line[3 * k + 1]!,
      line[3 * k + 2]!,
    ];
    const turn: number = 2 * Math.PI * arcs[k]! / helix.pitch + phase;
    const wide: number = helix.radius * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, open, arcs[k]!);
    const room: number = y! > shell.base
      ? Math.max(
          0,
          AutoMovieGeometryMath.hypot(x!, y!, z!) - shell.radius(x!, y!, z!) - 0.001,
        )
      : wide;
    const a: number = wide * AutoMovieGeometryMath.cos(turn);
    const b: number = Math.min(helix.pitch > HUMAN_HAIR_WAVE ? 0.4 * wide : wide, room) *
      AutoMovieGeometryMath.sin(turn);
    for (let axis: number = 0; axis < 3; ++axis)
      path[3 * (from +
        k) +
        axis]! +=
        a * frames[6 * k +
        axis]! + b * frames[6 * k +
        axis +
        3]!;
  }
}
