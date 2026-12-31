import type { IAutoMovieMesh } from "@automovie/interface";

/** Name the links that a skin follows: its joints, the carriers of its contact and both sides of each fold. A link can stand there twice. */
export function nameSkinLinks(
  { skin, contact }: Pick<IAutoMovieMesh, "skin" | "contact">,
): readonly string[] {
  return [
    ...(skin?.joints ?? []),
    ...(contact?.carriers ?? []),
    ...(skin?.correctives?.folds ?? []).flatMap(({ swings }) =>
      swings.flatMap(({ bone, parent }) => [bone, parent])),
  ];
}
