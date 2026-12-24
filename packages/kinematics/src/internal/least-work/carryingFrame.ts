import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/** Find the frame of a relation that is fixed in a link of another body and so carries a body. */
export function carryingFrame(
  { statements }: IAutoMovieResolvedStaging,
  relation: number,
  body: number,
): IAutoMovieResolvedFrameFixed | null {
  const found: IAutoMovieResolvedFrame | undefined = statements[relation]!.frames
    .slice(0, 2)
    .find((frame: IAutoMovieResolvedFrame): boolean => frame.type === "fixed" && frame.body >= 0 && frame.body !== body);
  return found?.type === "fixed" ? found : null;
}
