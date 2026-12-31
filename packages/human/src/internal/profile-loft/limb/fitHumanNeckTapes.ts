import type { IHumanGirths } from "./IHumanGirths";

/** Shares of the neck's girth between which its own section lies. */
const SHARE: readonly [least: number, most: number] = [0.8, 1.2];
/**
 * The neck with both tapes of the person. The tape round the neck also runs over the skin beside the neck's own section, which widens
 * downwards to the breadth of the base, so both sizes are found together: by Broyden's method, that corrects its slopes by every trial.
 *
 * @param draw Draws the neck with a mean radius of its own section and half a breadth of its base, the latter as near as a neck allows.
 * @param from Both sizes that are tried first.
 */
export function fitHumanNeckTapes<T extends ITrial>(
  draw: (size: number, wide: number, prior?: T) => T, body: Pick<IHumanGirths, "neckCircumference" | "neckBaseCircumference">, radius: number, from: readonly [number, number],
  tape: number, rounds: number,
): IFit<T> {
  let trials: number = 1;
  let selected: number = 1;
  let now: T = draw(...from);
  let best: T = now;
  let slopes: readonly [readonly [number, number], readonly [number, number]] = [
    [2 * Math.PI, 0],
    [0, 4],
  ];
  const errorsOf = ({ girth, base }: T): readonly [number, number] => [
    girth === null ? 0 : body.neckCircumference - girth,
    base === null ? 0 : body.neckBaseCircumference - base,
  ];
  const farOf = (one: T): number => Math.max(...errorsOf(one).map(Math.abs));
  const accept = (one: T): void => {
    ++trials;
    if (one.girth !== null && one.base !== null && farOf(one) < farOf(best)) {
      best = one;
      selected = trials;
    }
  };
  const result = (stop: IFit<T>["stop"]): IFit<T> => ({
    drawn: best,
    slopes,
    trials,
    selected,
    stop,
  });
  if (now.girth === null || now.base === null) return result("missing");
  let residual: number = farOf(now);
  let reach = MOST * radius;
  while (trials <= rounds && residual > tape) {
    // A missing section gives no slope for a coupled correction.
    if (now.girth === null || now.base === null) return result("missing");
    const [[a, b], [c, d]] = slopes;
    const [girth, base]: readonly [number, number] = errorsOf(now);
    const whole: number = a * d - b * c;
    if (whole === 0 || a === 0) return result("singular");
    const rawWider: number = (a * base - c * girth) / whole;
    const pinned: boolean = now.end * rawWider > 0;
    // At a breadth limit the base can only follow the neck. A smaller
    // neck can shorten an impossible base tape at the cost of missing
    // its own. Stop on the fitted neck while retaining the base miss.
    if (pinned && Math.abs(girth) <= tape)
      return { drawn: now, slopes, selected: now === best ? selected : trials, trials, stop: "stationary" };
    // A base that can go no farther leaves its tape as it is, and the neck has its own beside it.
    const rawSize: number = pinned ? girth / a : (d * girth - b * base) / whole;
    const span: number = pinned ? Math.abs(rawSize) : Math.max(Math.abs(rawSize), Math.abs(rawWider));
    const scale: number = span > reach ? reach / span : 1;
    const size: number = rawSize * scale;
    const wider: number = Math.max(-reach, Math.min(reach, rawWider * scale));
    const next: T = draw(
      Math.max(SHARE[0] * radius, Math.min(SHARE[1] * radius, now.size + size)),
      now.wide + wider,
      now,
    );
    accept(next);
    if (next.girth === null || next.base === null) return result("missing");
    // A bound may shorten the last step without spoiling its reading.
    // Judge it before deciding whether another secant can be formed.
    residual = farOf(next);
    // Include the last accepted secant in the response passed to the
    // trunk, even when no further neck iteration will be needed.
    const x = next.size - now.size, y = next.wide - now.wide;
    const long = x * x + y * y;
    const off = (row: readonly [number, number], gain: number): readonly [number, number] => {
      const more = (gain - row[0] * x - row[1] * y) / long;
      return [row[0] + more * x, row[1] + more * y];
    };
    if (residual <= tape) {
      if (long >= STILL)
        slopes = [off(slopes[0], next.girth - now.girth), off(slopes[1], next.base - now.base)];
      return result("met");
    }
    if (pinned && next.end === now.end && Math.abs(errorsOf(next)[0]) <= tape)
      return { drawn: next, slopes, selected: trials, trials, stop: "stationary" };
    // The base can also cross the narrowing part of the neck. There
    // its two tape responses need not have the same signs as those of
    // a cylinder. After a rejected trial measure both columns at the
    // best closed section, not a secant across the rejected step.
    if (residual >= farOf(now) && trials + 2 <= rounds + 1) {
      const root = best;
      if (root.girth === null || root.base === null) return result("missing");
      const step = Math.min(reach, tape);
      const up = draw(root.size + (root.size + step > SHARE[1] * radius ? -step : step), root.wide, root);
      accept(up);
      if (farOf(best) <= tape) return result("met");
      const out = draw(root.size, root.wide + (root.end > 0 ? -step : step), root);
      accept(out);
      if (farOf(best) <= tape) return result("met");
      if (up.girth === null || up.base === null || out.girth === null || out.base === null)
        return result("missing");
      const dr = up.size - root.size;
      const dw = out.wide - root.wide;
      if (!dr || !dw) return result("stationary");
      const column = (initial: number, one: number, other: number): readonly [number, number] => {
        const wide = (other - initial) / dw;
        return [(one - initial - wide * (up.wide - root.wide)) / dr, wide];
      };
      slopes = [column(root.girth, up.girth, out.girth), column(root.base, up.base, out.base)];
      reach /= 2;
      now = best;
      residual = farOf(best);
      continue;
    }
    if (long < STILL) return result("stationary");
    slopes =
      [off(slopes[0], next.girth - now.girth), off(slopes[1], next.base - now.base)];
    now = next;
  }
  return result(
    residual <= tape ? "met" : residual > tape ? "limit" : "unordered",
  );
}
/** One trial moves a size by this share of the neck's radius at most, and two trials this near, in square millimetres, are the same. */
const MOST: number = 0.25;

const STILL: number = 1e-6;

interface ITrial {
  readonly size: number;
  readonly wide: number;
  readonly end: -1 | 0 | 1;
  readonly girth: number | null;
  readonly base: number | null;
}

interface IFit<T> {
  readonly drawn: T;
  /** Rows for the two tapes, columns for neck radius and base half breadth. */
  readonly slopes: readonly [readonly [number, number], readonly [number, number]];
  readonly trials: number;
  readonly selected: number;
  readonly stop: "missing" | "singular" | "stationary" | "limit" | "met" | "unordered";
}
