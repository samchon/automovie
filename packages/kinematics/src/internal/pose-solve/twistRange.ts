import type { IAutoMovieRigJointBall, IAutoMovieRigRange } from "@automovie/interface";

/** Samples with their parts of one swing, and the sum by which the best parts are known. */
interface IBlend {
  readonly parts: readonly (readonly [sample: number, part: number])[];
  readonly spread: number;
}

/**
 * The range of a twist at one swing, linear between the measured swings around it.
 *
 * Of all ways to write a swing as a mean of three samples, the one with the least mean
 * square of the samples is that of their triangulation by empty circles (Delaunay), because
 * the squares lie on a paraboloid whose lower hull is that triangulation. A swing outside of
 * all samples takes the range at the nearest place between them. So the range has no jump.
 */
export function twistRange(samples: readonly IAutoMovieRigJointBall.ITwist[], x: number, y: number): IAutoMovieRigRange {
  const square = (sample: number): number => samples[sample]!.x * samples[sample]!.x + samples[sample]!.y * samples[sample]!.y;
  const blend = (parts: IBlend["parts"]): IBlend => ({ parts, spread: parts.reduce((sum: number, [sample, part]) => sum + part * square(sample), 0) });

  let best: IBlend | null = null;
  for (let a: number = 0; a < samples.length; ++a)
    for (let b: number = a + 1; b < samples.length; ++b)
      for (let c: number = b + 1; c < samples.length; ++c) {
        const [bx, by] = [samples[b]!.x - samples[a]!.x, samples[b]!.y - samples[a]!.y];
        const [cx, cy] = [samples[c]!.x - samples[a]!.x, samples[c]!.y - samples[a]!.y];
        const [px, py] = [x - samples[a]!.x, y - samples[a]!.y];
        const area: number = bx * cy - by * cx;
        if (area === 0) continue;
        const [second, third] = [(px * cy - py * cx) / area, (bx * py - by * px) / area];
        if (second < 0 || third < 0 || second + third > 1) continue;
        const one: IBlend = blend([[a, 1 - second - third], [b, second], [c, third]]);
        if (best === null || one.spread < best.spread) best = one;
      }

  if (best === null) {
    let nearest: number = Infinity;
    for (let a: number = 0; a < samples.length; ++a)
      for (let b: number = a; b < samples.length; ++b) {
        const [dx, dy] = [samples[b]!.x - samples[a]!.x, samples[b]!.y - samples[a]!.y];
        const length: number = dx * dx + dy * dy;
        const part: number = length === 0 ? 0 : Math.min(Math.max(((x - samples[a]!.x) * dx + (y - samples[a]!.y) * dy) / length, 0), 1);
        const [ox, oy] = [x - samples[a]!.x - part * dx, y - samples[a]!.y - part * dy];
        const away: number = ox * ox + oy * oy;
        const one: IBlend = blend([[a, 1 - part], [b, part]]);
        if (best === null || away < nearest || (away === nearest && one.spread < best.spread)) [best, nearest] = [one, away];
      }
  }
  const mean = (of: keyof IAutoMovieRigRange): number => best!.parts.reduce((sum: number, [sample, part]) => sum + part * samples[sample]!.range[of], 0);
  return { least: mean("least"), most: mean("most") };
}
