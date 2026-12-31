import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Unit direction in which the palm of one rest hand faces, or null without its joints.
 *
 * It is `(index - hand) x (little - index)` on the right and its opposite on the left, so it
 * holds in any rest pose of the hand.
 *
 * @param bones Joints of the figure at rest.
 */
export function aimHumanPalm(
  bones: readonly IAutoMovieResolvedBone[],
  side: "left" | "right",
): IAutoMovieVector3 | null {
  const [hand, index, little]: readonly (IAutoMovieVector3 | undefined)[] = ["Hand", "IndexProximal", "LittleProximal"]
    .map((name: string): IAutoMovieVector3 | undefined =>
      bones.find(({ bone }: IAutoMovieResolvedBone): boolean => bone === side + name)?.worldPosition);
  if (hand === undefined || index === undefined || little === undefined)
    return null;
  const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
    AutoMovieGeometryVector3.subtract(index, hand),
    AutoMovieGeometryVector3.subtract(little, index),
  );
  if (AutoMovieGeometryVector3.dot(normal, normal) === 0) return null;
  return AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.normalize(normal), side === "right" ? 1 : -1);
}
