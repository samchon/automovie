import type { IAutoMovieResolvedRig } from "@automovie/interface";

/**
 * Numbers of the links whose own joint moves by its mechanics, rising.
 *
 * @param part Number of one loose part, or `null` for all of the rig.
 */
export function looseLinks(
  { rig, links }: IAutoMovieResolvedRig,
  part: number | null = null,
): readonly number[] {
  const names: ReadonlySet<string> = new Set(
    (rig.loose ?? []).flatMap(
      (loose, number) => (loose.type === "joints" && (part === null || part === number)
        ? loose.joints
        : []),
    ),
  );
  return [...links.keys()].filter(
    (link) => links[link]!.joint >= 0 && names.has(rig.joints![links[link]!.joint]!.id),
  );
}
