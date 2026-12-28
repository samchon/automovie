import type {
  IAutoMovieInstantNamed,
  IAutoMovieStagingCurve,
  IAutoMovieStagingGroup,
  IAutoMovieStagingKeys,
  IAutoMovieStagingStatement,
  IAutoMovieStagingTracks,
} from "@automovie/interface";

import type { ICoordinateKey } from "./ICoordinateKey";
import type { ICoordinateTrack } from "./ICoordinateTrack";
import { intervalTracks } from "./intervalTracks";
import { sampledKeys } from "./sampledKeys";

/** Place the end in the parent group and the keyed values in its cancellable child. */
export function writeTracks(
  { tracks: _, statements, ...group }: IAutoMovieStagingGroup,
  { body, from, end, into, prefix, source, rank, ramp }: IAutoMovieStagingTracks,
): IAutoMovieStagingGroup {
  const location: Pick<IAutoMovieStagingGroup, "location"> = group.location === undefined
    ? {}
    : { location: group.location };
  const { label }: Pick<IAutoMovieStagingGroup, "label"> = group;
  const own: string = label === undefined ? "" : `@${label}/`;
  const child: IAutoMovieStagingStatement | undefined = statements.find(
    (one): boolean => one.type === "group" && one.id === into,
  );
  // The tracks run inside the child, but their clock belongs to the enclosing group. Only a child
  // that is looked up like the group can hide its ids, and `../` leaves such a child.
  const outward: string = child?.type === "group" && child.label === label
    ? `${own}../`
    : own;
  const begin: IAutoMovieInstantNamed = { type: "instant", id: outward + from };
  const lasts: number = source.type === "samples"
    ? source.samples.at(-1)!.second
    : source.cues.at(-1)!.end + source.change / 2;
  const tracks: readonly ICoordinateTrack[] = source.type === "samples"
    ? source.reads.map(
        ({ rows, ...read }: IAutoMovieStagingTracks.IRead): ICoordinateTrack => ({
          ...read,
          keys: sampledKeys(source.samples, rows),
        }),
      )
    : intervalTracks(source, lasts);
  const values: readonly IAutoMovieStagingStatement[] = tracks.map(
    (
      { of, axis, owned, keys }: ICoordinateTrack,
      index: number,
    ): IAutoMovieStagingStatement => {
      const id: string = prefix + index;
      const coordinate: Pick<ICoordinateTrack, "of" | "axis"> = axis === undefined
        ? { of }
        : { of, axis };
      return owned
        ? {
            type: "keys",
            id,
            ...location,
            body,
            ...(rank === undefined ? {} : { rank }),
            pace: { type: "keyed" },
            keys: keys.map(
              ({ second, value }: ICoordinateKey): IAutoMovieStagingKeys.IKey => ({
                at: { ...begin, offset: second },
                values: [{ ...coordinate, value }],
              }),
            ),
          }
        : {
            type: "addition",
            id,
            ...location,
            ramp,
            during: {
              type: "interval",
              from: begin,
              to: { type: "instant", id: outward + end },
            },
            on: [
              {
                type: "coordinate",
                coordinate: { body, ...coordinate },
                factor: 1,
              },
            ],
            law: {
              type: "keys",
              curve: {
                keys: keys.map(
                  (
                    { second, value }: ICoordinateKey,
                  ): IAutoMovieStagingCurve.IKey => ({
                    at: { ...begin, offset: second },
                    value,
                  }),
                ),
              },
            },
          };
    },
  );
  return {
    ...group,
    statements: statements.flatMap(
      (
        one: IAutoMovieStagingStatement,
      ): readonly IAutoMovieStagingStatement[] =>
        one.type === "group" && one.id === into
          ? [
              {
                type: "instant",
                id: end,
                ...location,
                bounds: [
                  {
                    after: { type: "instant", id: own + from },
                    least: lasts,
                    most: lasts,
                  },
                ],
              },
              { ...one, statements: [...one.statements, ...values] },
            ]
          : [one],
    ),
  };
}
