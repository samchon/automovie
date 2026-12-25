import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/**
 * The link in whose axes a relation states the root of a body that it holds: that of the
 * one of its two frames that does not lie on the body itself.
 */
export function leadingLink(
  { statements }: IAutoMovieResolvedStaging,
  relation: number,
  body: number,
): { readonly body: number; readonly link: number } {
  const [a, b] = statements[relation]!.frames;
  const leader: IAutoMovieResolvedFrame = b!.type === "fixed" && b!.body === body
    ? a!
    : b!;
  return leader.type === "fixed"
    ? { body: leader.body, link: leader.link }
    : { body: -1, link: -1 };
}
