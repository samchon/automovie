import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/** Whether two frames are rigid in one link at one place. A frame that a rule makes equals none. */
export function sameFrame(
  a: IAutoMovieResolvedFrame,
  b: IAutoMovieResolvedFrame,
): boolean {
  if (
    a.type !== "fixed" ||
    b.type !== "fixed" ||
    a.body !== b.body ||
    a.link !== b.link ||
    a.site !== b.site
  )
    return false;
  const list = (
    { transform: { position, rotation } }: typeof a,
  ): readonly number[] =>
    [
      position.x,
      position.y,
      position.z,
      rotation.x,
      rotation.y,
      rotation.z,
      rotation.w,
    ];
  const other: readonly number[] = list(b);
  return list(a).every((value, index) => value === other[index]);
}
