import type {
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingDetail,
  IAutoMoviePlantingState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { taperAt } from "../planting-growth/taperAt";
import { circleSides } from "../primitive-tessellation/circleSides";
import type { IPlantingLimb } from "./IPlantingLimb";

/**
 * Join a grown plant's branches into the limbs a level draws.
 *
 * Detail changes the rings and sides of the same branches and never the plant,
 * as ProcThreeTree tessellates after growth and resamples the limbs per level
 * (68fe2ed, `src/grow.js` `limb` and `src/lod.js` `grids`). A branch whose tip
 * bears a child turning by at most `joinDeg` runs on as that child, whose base
 * takes the parent's end radius and reaches its own cone one radius further. At
 * a turn the flat sides would miss by more than the tolerance, a ring stands on
 * both sides of it. A tip that bears other children closes as a round end, so
 * their first rings, no wider than the tip, lie inside it.
 *
 * @reference [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree): the limbs
 * drawn after growth
 */
export function limbPlanting(
  plant: IAutoMoviePlantingState,
  detail: IAutoMoviePlantingDetail,
): IPlantingLimb[] {
  const spans: Map<string, ISpan> = new Map();
  for (const branch of plant.branches) {
    if (branch.radiusStart < detail.minRadius) continue;
    const x: number = branch.end.x - branch.start.x;
    const y: number = branch.end.y - branch.start.y;
    const z: number = branch.end.z - branch.start.z;
    const length: number = hypotBinary64(x, y, z);
    if (length === 0) continue;
    const span: ISpan = {
      branch,
      length,
      axis: { x: x / length, y: y / length, z: z / length },
      tips: [],
    };
    spans.set(branch.id, span);
    const parent: ISpan | undefined =
      branch.parent === null ? undefined : spans.get(branch.parent);
    // A child borne at the very tip starts at the same numbers as it.
    if (
      parent !== undefined &&
      parent.branch.end.x === branch.start.x &&
      parent.branch.end.y === branch.start.y &&
      parent.branch.end.z === branch.start.z
    )
      parent.tips.push(span);
  }
  const joined: Set<ISpan> = new Set();
  const limbs: IPlantingLimb[] = [];
  for (const span of spans.values()) {
    if (joined.has(span)) continue;
    const chain: ISpan[] = [span];
    for (;;) {
      const next: ISpan | null = follow(
        chain[chain.length - 1]!,
        detail.joinDeg,
      );
      if (next === null) break;
      joined.add(next);
      chain.push(next);
    }
    limbs.push(
      ringLimb(
        chain,
        detail,
        span.branch.parent === null || !spans.has(span.branch.parent),
      ),
    );
  }
  return limbs;
}

/** A drawn branch with the numbers read off it once. */
interface ISpan {
  branch: IAutoMoviePlantingBranch;
  length: number;
  axis: IAutoMovieVector3;

  /** Drawn branches that start at its tip. */
  tips: ISpan[];
}

/** Cosine of the turn from one branch into another. */
function cosine(from: ISpan, to: ISpan): number {
  return from.axis.x * to.axis.x +
    from.axis.y * to.axis.y +
    from.axis.z * to.axis.z;
}

/** The child at a branch's tip that turns least, if it carries the branch on. */
function follow(span: ISpan, joinDeg: number): ISpan | null {
  let best: ISpan | null = null;
  let most: number = cosBinary64((joinDeg * Math.PI) / 180);
  for (const tip of span.tips) {
    const value: number = cosine(span, tip);
    if (best === null ? value >= most : value > most) {
      best = tip;
      most = value;
    }
  }
  return best;
}

/** Lay out the rings of one chain of branches. */
function ringLimb(
  chain: readonly ISpan[],
  detail: IAutoMoviePlantingDetail,
  rooted: boolean,
): IPlantingLimb {
  const first: IAutoMoviePlantingBranch = chain[0]!.branch;
  const sides: number = circleSides(first.radiusStart, detail.tolerance);
  const points: IAutoMovieVector3[] = [first.start];
  const radii: number[] = [first.radiusStart];
  const at = (span: ISpan, along: number, radius: number): void => {
    points.push({
      x: span.branch.start.x + span.axis.x * along,
      y: span.branch.start.y + span.axis.y * along,
      z: span.branch.start.z + span.axis.z * along,
    });
    radii.push(radius);
  };
  // How far a ring stands off a turn, where the turn needs one.
  const collar = (from: ISpan, to: ISpan): number => {
    const radius: number = from.branch.radiusEnd;
    const turn: number = Math.sqrt(
      Math.max(0, (1 - cosine(from, to)) / (1 + cosine(from, to))),
    );
    return radius * turn > detail.tolerance
      ? Math.min(radius, from.length / 3, to.length / 3)
      : 0;
  };
  chain.forEach((span: ISpan, index: number): void => {
    const { branch, length }: ISpan = span;
    const before: ISpan | undefined = chain[index - 1];
    const after: ISpan | undefined = chain[index + 1];
    const low: number = before === undefined ? 0 : collar(before, span);
    const high: number = length - (after === undefined ? 0 : collar(span, after));
    const radius = (along: number): number =>
      taperAt(branch.radiusStart, branch.radiusEnd, along / length);
    if (low > 0) at(span, low, radius(low));
    const steps: number =
      detail.ringSpacing === undefined ? 1 : Math.ceil((high - low) / detail.ringSpacing);
    for (let step: number = 1; step < steps; ++step) {
      const along: number = low + ((high - low) * step) / steps;
      at(span, along, radius(along));
    }
    if (high < length) at(span, high, radius(high));
    points.push(branch.end);
    radii.push(branch.radiusEnd);
  });
  const last: ISpan = chain[chain.length - 1]!;
  if (last.tips.length > 0) {
    const rings: number = Math.max(2, Math.ceil(sides / 4));
    for (let ring: number = 1; ring < rings; ++ring) {
      const angle: number = (Math.PI / 2) * (ring / rings);
      at(
        last,
        last.length + last.branch.radiusEnd * sinBinary64(angle),
        last.branch.radiusEnd * cosBinary64(angle),
      );
    }
  }
  return {
    branches: chain.map((span: ISpan): IAutoMoviePlantingBranch => span.branch),
    sides,
    points,
    radii,
    rooted,
  };
}
