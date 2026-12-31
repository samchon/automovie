import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigSymmetry,
} from "@automovie/interface";

/**
 * The mirror in which one side of an object is the other, for `rig.symmetries`.
 *
 * What takes one side of the object can then be stated once and mapped to the
 * other. What is not named lies in the middle and maps onto itself.
 *
 * @param pairs Ids of the sites and joints of one side, each with its counterpart.
 * @param across The axis of the model from one side to the other.
 * @param opposed Coordinates whose sense turns over in the mirror, since both
 * sides measure them about one axis.
 * @param offsets Shifts of coordinates that keep their sense, such as the half turn between pedals.
 */
export function sidesAlike(
  pairs: readonly (readonly [string, string])[],
  across: "x" | "z" = "x",
  opposed: readonly IAutoMovieRigCoordinate[] = [],
  offsets: Readonly<Record<string, number>> = {},
): IAutoMovieRigSymmetry[] {
  return [
    {
      id: "sides",
      map: {
        type: "mirror",
        point: { x: 0, y: 0, z: 0 },
        normal: { x: across === "x" ? 1 : 0, y: 0, z: across === "z" ? 1 : 0 },
      },
      parts: pairs.flatMap(([from, to]) => [
        { from, to },
        { from: to, to: from },
      ]),
      values: [
        ...opposed.map((coordinate) => ({ coordinate, factor: -1, offset: 0 })),
        ...Object.entries(offsets).map(([of, offset]) => ({ coordinate: { of }, factor: 1, offset })),
      ],
    },
  ];
}
