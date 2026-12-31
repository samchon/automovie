import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import type { prepareHumanTape } from "./prepareHumanTape";

type Tape = ReturnType<typeof prepareHumanTape>;

/** Changes of the sampled radii and the active calliper readings. */
interface IResponse {
  readonly columns: readonly Float64Array[];
  readonly width: number[];
  readonly depth: number[];
  readonly crest: number[];
}

/**
 * What a calliper reads of a section whose farthest points lie between two whole degrees.
 *
 * The farthest ray jumps from one degree to the next as the section changes. Its length has a corner there, over which a search by
 * slopes swings for ever. The top of the quartic through that ray and two on either side goes on without one. A parabola through
 * three still jumps by some thousandths of a millimetre there, and the search stands on that step.
 */
export function spanHumanRays(radii: ArrayLike<number>, along: 0, response?: IResponse): number;
export function spanHumanRays(radii: ArrayLike<number>, along: "both"): readonly [width: number, depth: number];
/** Read the projections just used by the tape, including the forward crest on the first quadrant. */
export function spanHumanRays(radii: Float64Array, along: Tape, response?: IResponse): readonly [width: number, depth: number, crest: number];
export function spanHumanRays(
  radii: ArrayLike<number>, along: 0 | "both" | Tape, response?: IResponse,
): number | readonly [width: number, depth: number] | readonly [width: number, depth: number, crest: number] {
  const count: number = radii.length;
  // The first ray wins ties on either side, including across the zero turn.
  const projected = typeof along === "object" ? along : undefined;
  const initial = projected ? 0 : radii[0]!;
  let high = projected ? projected.XS[0]! : initial * HUMAN_TAPE_DIRECTIONS[0]!.cos;
  let low = high;
  let front = projected ? projected.YS[0]! : initial * HUMAN_TAPE_DIRECTIONS[0]!.sin;
  let crest = front;
  let peak = 0;
  let back = front;
  let left = 0;
  let right = 0;
  let ahead = 0;
  let behind = 0;
  for (let i = 1; i < count; ++i) {
    const radius = projected ? 0 : radii[i]!;
    const direction = HUMAN_TAPE_DIRECTIONS[i]!;
    const x = projected ? projected.XS[i]! : radius * direction.cos;
    if (x > high) {
      high = x;
      left = i;
    } else if (x < low) {
      low = x;
      right = i;
    }
    if (along === 0) continue;
    const z = projected ? projected.YS[i]! : radius * direction.sin;
    if (projected && i <= 90 && z > crest) {
      peak = i;
      crest = z;
    }
    if (z > front) {
      front = z;
      ahead = i;
    } else if (z < back) {
      back = z;
      behind = i;
    }
  }
  if (response) {
    for (let j = 0; j < response.columns.length; ++j) {
      response.depth[j] = 0;
      response.width[j] = 0;
      response.crest[j] = response.columns[j]![peak]! * HUMAN_TAPE_DIRECTIONS[peak]!.sin;
    }
  }
  const reach = (far: number, sign: 1 | -1, axis: "cos" | "sin"): number => {
    const points = axis === "cos" ? projected?.XS : projected?.YS;
    const way = (i: number): number => points ? sign * points[i]! : sign * radii[i]! * HUMAN_TAPE_DIRECTIONS[i]![axis];
    const [first, before, at, after, last]: number[] = [-2, -1, 0, 1, 2].map((off) => way((far + count + off) % count));
    const rise: number = (after! - before!) / 2;
    const bend: number = after! - 2 * at! + before!;
    const third: number = (last! - first!) / 2 - 2 * rise;
    const fourth: number = last! - 4 * after! + 6 * at! - 4 * before! + first!;
    const [one, two]: [number, number] = [rise - third / 6, bend - fourth / 12];
    // Carry the actual clipped Newton trajectory, including an early
    // exit. Only five active rays enter each jaw.
    if (response) {
      const target = axis === "cos" ? response.width : response.depth;
      for (let k = 0; k < response.columns.length; ++k) {
        const read = (off: number) => {
          const index = (far + count + off) % count;
          return response.columns[k]![index]! * sign * HUMAN_TAPE_DIRECTIONS[index]![axis];
        };
        const a = read(-2), b = read(-1), c = read(0), d = read(1), e = read(2);
        target[k] = target[k]! + c;
        if (bend >= 0) continue;
        const dr = (d - b) / 2, du = d - 2 * c + b;
        const dt = (e - a) / 2 - 2 * dr, df = e - 4 * d + 6 * c - 4 * b + a;
        const d1 = dr - dt / 6, d2 = du - df / 12;
        let x = Math.max(-1, Math.min(1, -rise / bend));
        let dx = Math.abs(x) === 1 ? 0 : -(dr + x * du) / bend;
        const slope = () => one + x * (two + x * (third / 2 + fourth * x / 6));
        for (let i = 0; i < 3; ++i) {
          const turn = two + third * x + fourth * x * x / 2;
          if (turn >= 0) break;
          const shift = slope() / turn;
          const change = d2 + dt * x + df * x * x / 2 + (third + fourth * x) * dx;
          dx = (shift * change - d1 - x * (d2 + x * (dt / 2 + df * x / 6))) / turn;
          x = Math.max(-1, Math.min(1, x - shift));
          if (Math.abs(x) === 1) dx = 0;
        }
        target[k] = target[k]! + x * (d1 + x * (d2 / 2 + x * (dt / 6 + df * x / 24))) + dx * slope();
      }
    }
    if (bend >= 0) return at!;
    let top: number = Math.max(-1, Math.min(1, -rise / bend));
    for (let i: number = 0; i < 3; ++i) {
      const turn: number = two + third * top + fourth * top * top / 2;
      if (turn >= 0) break;
      top = Math.max(-1, Math.min(1, top - (one + top * (two + top * (third / 2 + fourth * top / 6))) / turn));
    }
    return at! + top * (one + top * (two / 2 + top * (third / 6 + fourth * top / 24)));
  };
  const width = reach(left, 1, "cos") + reach(right, -1, "cos");
  if (along === 0) return width;
  const depth = reach(ahead, 1, "sin") + reach(behind, -1, "sin");
  return projected ? [width, depth, crest] : [width, depth];
}
