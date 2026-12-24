import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A region of the performer's own skin that a hand lies on, with the way its fingers
 * point.
 *
 * Bring a hand to it with `touch`. Directions are on the heading of `link`: `x` to the
 * acting hand's own side, `y` up and `z` ahead.
 */
export function laidPlace(
  side: AutoMovieHumanSide,
  props: laidPlace.IProps,
): IAutoMovieMotionFrameTarget {
  const { region, link, normal, fingers } = props;
  const skin: IAutoMovieMotionFrameTarget = { type: "site", site: region };
  const own = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 =>
    ({ x: side === "left" || x === 0 ? x : -x, y, z });
  return {
    type: "proportional",
    of: { type: "link", link },
    axes: "heading",
    x: { from: skin },
    y: { from: skin },
    z: { from: skin },
    facing: { y: own(normal), z: own(fingers), exact: "y" },
  };
}

/** Companion types of {@link laidPlace}. */
export namespace laidPlace {
  export interface IProps {
    /** The region of the skin. */
    readonly region: AutoMovieHumanoidRegion;

    /** The segment whose heading the directions follow. */
    readonly link: "hips" | "chest" | "head";

    /** The way out of the skin, against which the hand lies. */
    readonly normal: IAutoMovieVector3;

    /** The way the fingers point, as near as the skin allows. */
    readonly fingers: IAutoMovieVector3;
  }
}
