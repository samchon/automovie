import type {
  IAutoMovieModelProducts,
  IAutoMovieRigBend,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Give the ends and the landmarks of a part the places that they have where it is drawn at
 * another size or reflected.
 *
 * @param by What the change makes of a frame, a point and a direction on a link.
 */
export function moveStatedPlaces(
  { ends, landmarks }: Pick<IAutoMovieModelProducts.IStatedRig, "ends" | "landmarks">,
  by: IPlaceChange,
): Pick<IAutoMovieModelProducts.IStatedRig, "ends" | "landmarks"> {
  return {
    ...(ends && {
      ends: ends.map((end) => ({
        ...end,
        ...(end.rest && { rest: by.frame(end.from, end.rest) }),
        ...(end.bend && { bend: bent(end.bend, end.from) }),
      })),
    }),
    ...(landmarks && {
      landmarks: landmarks.map((set) => ({
        ...set,
        points: set.points.map((point) => ({
          ...point,
          source: point.source.map((source) =>
            source.type === "joint" && source.offset
              ? { ...source, offset: by.offset(source.joint, source.offset) }
              : source,
          ),
          ...(point.cover !== undefined && { cover: point.cover * by.factor }),
        })),
      })),
    }),
  };

  function bent(bend: IAutoMovieRigBend, from: string): IAutoMovieRigBend {
    if (bend.type !== "table")
      return { ...bend, direction: by.direction(from, bend.direction) };
    return {
      ...bend,
      rows: bend.rows.map(({ place, direction }) => ({
        place: by.point(from, place),
        direction: by.direction(from, direction),
      })),
    };
  }
}

/** A change of size or a reflection, as it acts in the frame of a link. */
interface IPlaceChange {
  /** Size after the change over that before it. */
  readonly factor: number;

  /** The frame of a site. */
  frame(link: string, frame: IAutoMovieRigidTransform): IAutoMovieRigidTransform;
  point(link: string, point: IAutoMovieVector3): IAutoMovieVector3;
  direction(link: string, direction: IAutoMovieVector3): IAutoMovieVector3;

  /** A point in the frame of a link or of a site. */
  offset(id: string, point: IAutoMovieVector3): IAutoMovieVector3;
}
