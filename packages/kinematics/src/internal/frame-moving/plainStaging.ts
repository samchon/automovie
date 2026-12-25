import type {
  IAutoMovieFrameBase,
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/**
 * Read some frames of the rule `base` from the movement that is played, also where they stand
 * inside another frame.
 *
 * In the movement that such a frame asks for it is the frame that it names, and nothing else.
 * Every object that holds none of them stays the same one.
 *
 * @param isPlain Whether the played movement is the one that a frame asks for.
 */
export function plainStaging(
  staging: IAutoMovieResolvedStaging,
  isPlain: (frame: IBaseFrame) => boolean,
): IAutoMovieResolvedStaging {
  const plain = (frame: IAutoMovieResolvedFrame): IAutoMovieResolvedFrame => {
    if (frame.type !== "derived") return frame;
    if (isBase(frame) && isPlain(frame)) return frame.of[0]!;
    const of: readonly IAutoMovieResolvedFrame[] = mapSame(frame.of, plain);
    return of === frame.of ? frame : { ...frame, of };
  };
  const statements: IAutoMovieResolvedStaging["statements"] = mapSame(
    staging.statements,
    (one) => {
      const frames: readonly IAutoMovieResolvedFrame[] = mapSame(
        one.frames,
        plain,
      );
      return frames === one.frames ? one : { ...one, frames };
    },
  );
  const durations: IAutoMovieResolvedStaging["durations"] = mapSame(
    staging.durations,
    (one) => {
      const { prefers }: IAutoMovieResolvedDuration = one;
      if (
        prefers === null || typeof prefers === "number" || prefers.type === "curve"
      )
        return one;
      if (prefers.type === "way") {
        const [mover, within]: readonly IAutoMovieResolvedFrame[] = [
          plain(prefers.frame),
          plain(prefers.in),
        ];
        return mover === prefers.frame && within === prefers.in
          ? one
          : { ...one, prefers: { ...prefers, frame: mover!, in: within! } };
      }
      const [frame, to]: readonly IAutoMovieResolvedFrame[] = [
        plain(prefers.frame),
        plain(prefers.to),
      ];
      return frame === prefers.frame && to === prefers.to
        ? one
        : { ...one, prefers: { ...prefers, frame: frame!, to: to! } };
    },
  );
  const bodies: IAutoMovieResolvedStaging["bodies"] = mapSame(
    staging.bodies,
    (one) => {
      if (one.start === null) return one;
      const within: IAutoMovieResolvedFrame = plain(one.start.in);
      return within === one.start.in
        ? one
        : { ...one, start: { ...one.start, in: within } };
    },
  );
  const isSame: boolean = statements === staging.statements &&
    durations === staging.durations &&
    bodies === staging.bodies;
  return isSame ? staging : { ...staging, statements, durations, bodies };
}

/** A frame that is read from another movement than the one that is played. */
interface IBaseFrame extends IAutoMovieResolvedFrameDerived {
  readonly rule: Extract<IAutoMovieResolvedFrameDerived["rule"], Pick<IAutoMovieFrameBase, "type">>;
}

function isBase(frame: IAutoMovieResolvedFrameDerived): frame is IBaseFrame {
  return frame.rule.type === "base";
}

/** The same list when no entry of it changes. */
function mapSame<Value>(
  list: readonly Value[],
  change: (one: Value) => Value,
): readonly Value[] {
  const changed: readonly Value[] = list.map(change);
  return changed.every((one, index) => one === list[index]) ? list : changed;
}
