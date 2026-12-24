import type {
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The place of a weight held in both hands, before the middle of the performer.
 *
 * It is the place of the middle between the two grips, with +X along the handle and +Y out
 * of the handle toward the palms. Directions are the performer's own: `x` to the left, `y`
 * up and `z` ahead.
 *
 * @param place The height, the distance ahead and the way the palms face.
 * @returns The place, read live on the performer's own body measures.
 */
export function weightPlace(
  place: weightPlace.IProps,
): IAutoMovieMotionFrameTargetProportional {
  const { up, ahead, palms, along = { x: 1, y: 0, z: 0 } } = place;
  const y: IAutoMovieVector3 = {
    x: opposite(palms.x),
    y: opposite(palms.y),
    z: opposite(palms.z),
  };
  return {
    type: "proportional",
    of: { type: "root" },
    axes: "heading",
    y: up,
    z: ahead,
    facing: {
      y,
      // Square to both, so that the frame's +X is the handle.
      z: {
        x: along.y * y.z - along.z * y.y,
        y: along.z * y.x - along.x * y.z,
        z: along.x * y.y - along.y * y.x,
      },
    },
  };
}

/** Companion types of {@link weightPlace}. */
export namespace weightPlace {
  export interface IProps {
    /** The height of the grips. */
    readonly up: Distance;

    /** How far ahead of the feet they are. */
    readonly ahead: Distance;

    /** The way the palms face on the handle; the left palm where the two differ. */
    readonly palms: IAutoMovieVector3;

    /**
     * The way the handle's +X points, square to the palms; to the performer's left when
     * absent, as on a level bar.
     */
    readonly along?: IAutoMovieVector3;
  }
}

type Distance = IAutoMovieMotionFrameTargetProportional.IDistance;

function opposite(value: number): number {
  return value === 0 ? 0 : -value;
}
