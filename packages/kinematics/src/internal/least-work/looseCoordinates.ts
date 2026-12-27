import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedLink,
} from "@automovie/interface";

/** Numbers of the coordinates of a body that move by their own mechanics, because it simulates their joints. */
export function looseCoordinates(
  { rig: { rig, links }, simulates = [] }: Pick<IAutoMovieResolvedBody, "rig" | "simulates">,
): ReadonlySet<number> {
  const names: ReadonlySet<string> = new Set(
    (rig.loose ?? []).flatMap(
      (part, number: number): readonly string[] => (part.type === "joints" && simulates.includes(number)
        ? part.joints
        : []),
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
