import type {
  IAutoMovieRigJointBall,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { clamp } from "../scalar-arithmetic/scalarArithmetic/clamp";
import type { ITwistRoom } from "./ITwistRoom";

/**
 * The range of a twist at one swing, linear between the measured swings around it.
 *
 * Of all ways to write a swing as a mean of three samples, the one with the least mean
 * square of the samples is that of their triangulation by empty circles (Delaunay), because
 * the squares lie on a paraboloid whose lower hull is that triangulation. A swing outside of
 * all samples takes the range at the nearest place between them. So the range has no jump.
 * On an edge of the triangulation the slopes are those of the triangle that is listed first.
 */
export function twistRoom(
  samples: readonly IAutoMovieRigJointBall.ITwist[],
  swingX: number,
  swingY: number,
): ITwistRoom {
  const [x, y]: readonly [number, number] = [
    clamp(swingX, -FAR, FAR),
    clamp(swingY, -FAR, FAR),
  ];
  const { parts }: IBlend = surround() ?? project();
  const mean = (column: 1 | 2 | 3): IAutoMovieRigRange => {
    const of = (side: keyof IAutoMovieRigRange): number => parts.reduce(
      (sum, part) => sum + part[column] * samples[part[0]]!.range[side],
      0,
    );
    return { least: of("least"), most: of("most") };
  };
  return { range: mean(1), byX: mean(2), byY: mean(3) };

  /** The best three samples around the swing, or `null` when it lies outside of all of them. */
  function surround(): IBlend | null {
    let best: IBlend | null = null;
    for (let a: number = 0; a < samples.length; ++a)
      for (let b: number = a + 1; b < samples.length; ++b)
        for (let c: number = b + 1; c < samples.length; ++c) {
          const [bx, by] = [
            samples[b]!.x - samples[a]!.x,
            samples[b]!.y - samples[a]!.y,
          ];
          const [cx, cy] = [
            samples[c]!.x - samples[a]!.x,
            samples[c]!.y - samples[a]!.y,
          ];
          const [px, py] = [x - samples[a]!.x, y - samples[a]!.y];
          const area: number = bx * cy - by * cx;
          if (area === 0) continue;
          const [second, third] = [
            (px * cy - py * cx) / area,
            (bx * py - by * px) / area,
          ];
          if (second < 0 || third < 0 || second + third > 1) continue;
          const one: IBlend = blend([
            [a, 1 - second - third, (by - cy) / area, (cx - bx) / area],
            [b, second, cy / area, -cx / area],
            [c, third, -by / area, bx / area],
          ]);
          if (best === null || one.spread < best.spread) best = one;
        }
    return best;
  }

  /** The nearest place on a line between two samples, or on one of them. */
  function project(): IBlend {
    let [best, nearest]: [IBlend | null, number] = [null, Infinity];
    for (let a: number = 0; a < samples.length; ++a)
      for (let b: number = a; b < samples.length; ++b) {
        const [dx, dy] = [
          samples[b]!.x - samples[a]!.x,
          samples[b]!.y - samples[a]!.y,
        ];
        const length: number = dx * dx + dy * dy;
        const wanted: number = length === 0
          ? 0
          : ((x - samples[a]!.x) * dx + (y - samples[a]!.y) * dy) / length;
        const part: number = clamp(wanted, 0, 1);
        // Beyond an end the nearest place stays at that end.
        const [byX, byY] = length === 0 || part !== wanted
          ? [0, 0]
          : [dx / length, dy / length];
        const [ox, oy] = [
          x - samples[a]!.x - part * dx,
          y - samples[a]!.y - part * dy,
        ];
        const away: number = ox * ox + oy * oy;
        const one: IBlend = blend([
          [a, 1 - part, -byX, -byY],
          [b, part, byX, byY],
        ]);
        if (
          best === null ||
          away < nearest ||
          (away === nearest &&
          one.spread < best.spread)
        )
          [best, nearest] = [one, away];
      }
    return best!;
  }

  function blend(own: readonly IPart[]): IBlend {
    return {
      parts: own,
      spread: own.reduce(
        (sum, [sample, part]) => sum + part * (samples[sample]!.x * samples[sample]!.x + samples[sample]!.y * samples[sample]!.y),
        0,
      ),
    };
  }
}

/** Degrees beyond which a swing is read as this one, so that its square stays a number. */
const FAR: number = 1e100;

/** The part of a sample in a swing, and its change for one degree of each value of the swing. */
type IPart = readonly [sample: number, part: number, byX: number, byY: number];

/** Samples with their parts of one swing, and the sum by which the best parts are known. */
interface IBlend {
  readonly parts: readonly IPart[];
  readonly spread: number;
}
