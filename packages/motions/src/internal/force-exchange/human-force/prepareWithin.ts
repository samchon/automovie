import type { IAutoMovieMotionHumanForce } from "@automovie/interface";

/**
 * The forces on a person within a span: impulses at an instant inside it and
 * sustained forces that overlap it.
 * Parameter forces: Every force of the performance.
 * Parameter subject: The person.
 * Returns: The reader on a span, its start and end in film seconds, of the
 * forces, in the order given. The span holds its start and not its end: an
 * impulse at its start is in it, one at its end belongs to the span that
 * starts there. Equal endpoints read the sustained forces active at that
 * second, including one that starts there.
 */
export function prepareWithin(
  forces: readonly IAutoMovieMotionHumanForce[],
  subject: string,
): (start: number, end: number) => IAutoMovieMotionHumanForce[] {
  const own: readonly IAutoMovieMotionHumanForce[] = forces.filter(
    (f: IAutoMovieMotionHumanForce): boolean => f.subject === subject,
  );
  return (start: number, end: number): IAutoMovieMotionHumanForce[] => {
    if (start === end)
      return own.filter(
        (f: IAutoMovieMotionHumanForce): boolean =>
          f.kind === "sustained" && f.start <= start && start < f.end,
      );
    return own.filter((f: IAutoMovieMotionHumanForce): boolean =>
      f.kind === "impulse"
        ? start <= f.time && f.time < end
        : start < f.end && f.start < end,
    );
  };
}
