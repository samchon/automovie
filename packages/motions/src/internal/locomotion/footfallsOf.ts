import type { AutoMovieBodySide } from "@automovie/interface";

/**
 * Where both feet stand by the authored order of their steps.
 *
 * A foot stays where its last step put it, and leaves with its next one. A step of the other foot changes neither.
 */
export function footfallsOf<Step extends { readonly side: AutoMovieBodySide }>(
  steps: readonly Step[],
): footfallsOf.IFootfalls<Step> {
  const [left, right]: readonly [IWritten<Step>, IWritten<Step>] = [
    { side: "left", step: null, number: 0, leaves: null },
    { side: "right", step: null, number: 0, leaves: null },
  ];
  const stands: IWritten<Step>[] = [left, right];
  const after: Readonly<Record<AutoMovieBodySide, IWritten<Step>>>[] = [{ left, right }];
  for (const [index, step] of steps.entries()) {
    const feet: Readonly<Record<AutoMovieBodySide, IWritten<Step>>> = after[index]!;
    const { side } = step;
    const stand: IWritten<Step> = { side, step, number: index + 1, leaves: null };
    feet[side].leaves = stand.number;
    stands.push(stand);
    after.push({ ...feet, [side]: stand });
  }
  return { stands, after };
}
export namespace footfallsOf {
  /** Both initial stands precede the authored steps, indexed from zero. */
  export function stepAt<Step>(feet: IFootfalls<Step>, index: number): IFootfall<Step> | undefined {
    return feet.stands[index + 2];
  }

  /** One foot at one place, from its landing until it leaves again. */
  export interface IFootfall<Step> {
    readonly side: AutoMovieBodySide;

    /** The step that brought it there, `null` where it stood at the begin. */
    readonly step: Step | null;

    /** Number of that step, counted from 1, and 0 at the begin. */
    readonly number: number;

    /** Number of the step with which it leaves, `null` where it stays. */
    readonly leaves: number | null;
  }

  /** The stands of both feet. */
  export interface IFootfalls<Step> {
    /** Both feet at the begin, the left one first, and then the one of each step in their order. */
    readonly stands: readonly IFootfall<Step>[];

    /** Where each foot stands after so many steps. */
    readonly after: readonly Readonly<Record<AutoMovieBodySide, IFootfall<Step>>>[];
  }
}

/** A footfall whose leaving is written once the next step of that foot is read. */
interface IWritten<Step> extends Omit<footfallsOf.IFootfall<Step>, "leaves"> {
  leaves: number | null;
}
