import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTarget,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UP: IAutoMovieQuaternion = {
  x: -Math.SQRT1_2,
  y: 0,
  z: 0,
  w: Math.SQRT1_2,
};

/**
 * Construct the archer's sighting frame at the drawing-side eye, with `+Y`
 * pointing toward the target and `+Z` pointing world up.
 *
 * When `target` is omitted, aims 10 m ahead along the performer's heading.
 */
export function archeryAimFrame(
  context: IAutoMovieMotionHumanActionContext,
  drawHand: AutoMovieHumanSide,
  target: IAutoMovieMotionTarget | undefined,
): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
  const aimed: ReturnType<ReturnType<typeof context.prepareAim>> | undefined =
    target === undefined
      ? undefined
      : context.prepareAim(target)(context.offset);
  if (aimed?.success === false) return aimed;
  const value: IAutoMovieMotionFrameTarget = {
    type: "aimed",
    at: { type: "link", link: `${drawHand}Eye` },
    toward:
      aimed === undefined
        ? {
            type: "offset",
            of: { type: "root" },
            transform: { position: { x: 0, y: 0, z: 10 }, rotation: IDENTITY },
          }
        : {
            type: "world",
            transform: {
              position: aimed.value.point,
              rotation: IDENTITY,
            },
          },
    roll: { type: "world", transform: { position: ORIGIN, rotation: UP } },
  };
  return {
    success: true,
    value,
    ...(aimed?.warnings === undefined ? {} : { warnings: aimed.warnings }),
  };
}
