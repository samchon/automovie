import type { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * List the straight pieces of bone that each joint of a skin carries: from its own joint to the
 * joint of every bone that rides it. A helper that takes a share of a bone's twist turns about
 * the line of that bone and carries the same pieces.
 *
 * A bone that nothing rides, such as the last one of a finger, moves its skin whole and needs
 * none.
 *
 * @param rest The resolved bones of the rest pose, metres.
 * @param parents The bone that each bone rides, or `null` for the root.
 * @param helpers The helpers, each with the bone whose twist it shares.
 * @param given Bones whose skin moves by a law of its own. They carry and end no piece.
 */
export function lineSkinBones({ rest, parents, helpers, given, branches }: {
  readonly rest: readonly Pick<IAutoMovieResolvedBone, "bone" | "worldPosition">[];
  readonly parents: ReadonlyMap<string, string | null>;
  readonly helpers: ReadonlyMap<string, string>;
  readonly given: { has(bone: string): boolean };
  readonly branches?: ReadonlyMap<
    string,
    readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[]
  >;
}): AutoMovieGeometrySkinning.ISkinBone[] {
  const places: ReadonlyMap<string, IAutoMovieVector3> = new Map(
    rest.map(({ bone, worldPosition }): [string, IAutoMovieVector3] => [
      bone,
      worldPosition,
    ]),
  );
  const pieces: Map<string, AutoMovieGeometrySkinning.ISkinBone["pieces"]> = new Map();
  for (const [bone, parent] of parents) {
    const to: IAutoMovieVector3 | undefined = places.get(bone);
    const from: IAutoMovieVector3 | undefined = places.get(parent ?? "");
    if (
      parent === null ||
      to === undefined ||
      from === undefined ||
      given.has(bone)
    )
      continue;
    pieces.set(parent, [...(pieces.get(parent) ?? []), { from, to }]);
  }
  for (const [bone, extra] of branches ?? []) {
    if (given.has(bone) || extra.length === 0) continue;
    pieces.set(bone, [
      ...(pieces.get(bone) ?? []),
      ...extra.map(([from, to]) => ({ from, to })),
    ]);
  }
  return [
    ...pieces,
    ...[...helpers].flatMap((
      [helper, bone],
    ): [string, AutoMovieGeometrySkinning.ISkinBone["pieces"]][] => {
      const own: AutoMovieGeometrySkinning.ISkinBone["pieces"] | undefined = pieces.get(bone);
      return own === undefined ? [] : [[helper, own]];
    }),
  ].map(([joint, own]) => ({ joint, pieces: own }));
}
