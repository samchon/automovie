import type {
  IAutoMovieResolvedLink,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

/** Numbers of the coordinates of a rig that move by their own mechanics. */
export function looseCoordinates(
  { rig, links }: IAutoMovieResolvedRig,
): ReadonlySet<number> {
  const names: ReadonlySet<string> = new Set(
    (rig.loose ?? []).flatMap(
      (part): readonly string[] => (part.type === "joints" ? part.joints : []),
    ),
  );
  return new Set(
    links.flatMap(
      ({ joint, first, count }: IAutoMovieResolvedLink): readonly number[] =>
        joint >= 0 && names.has(rig.joints![joint]!.id)
          ? Array.from(
              { length: count },
              (_, index: number): number => first + index,
            )
          : [],
    ),
  );
}
