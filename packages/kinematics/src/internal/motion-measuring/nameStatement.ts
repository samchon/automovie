import type { IAutoMovieStagingAddress } from "@automovie/interface";

/** One occurrence of a statement as text, with its passes where a cycle repeats it. */
export function nameStatement(
  { path, passes }: IAutoMovieStagingAddress,
): string {
  return passes.length > 0
    ? `${path.join("/")}#${passes.join(".")}`
    : path.join("/");
}
