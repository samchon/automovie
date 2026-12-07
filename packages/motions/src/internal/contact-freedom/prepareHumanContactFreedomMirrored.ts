import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A freedom's mirror image, its hand-frame directions reflected by the
 * mirror the hand's frame is reflected by, and a bounded turn's bounds
 * negated, a turn one way becoming the other.
 * Parameter flip: The hand-frame reflection of a direction.
 * Returns: The reader of a freedom's mirror image.
 */
export function prepareHumanContactFreedomMirrored(
  flip: (v: IAutoMovieVector3) => IAutoMovieVector3,
): (
  freedom: IAutoMovieMotionContactFreedom,
) => IAutoMovieMotionContactFreedom {
  return (
    freedom: IAutoMovieMotionContactFreedom,
  ): IAutoMovieMotionContactFreedom => {
    switch (freedom.type) {
      case "fixed":
        return freedom;
      case "sphere":
        return {
          type: "sphere",
          normal: flip(freedom.normal),
          ...(freedom.round === undefined ? {} : { round: freedom.round }),
        };
      case "cylinder":
        return {
          type: "cylinder",
          axis: flip(freedom.axis),
          ...(freedom.slide === undefined ? {} : { slide: freedom.slide }),
        };
      case "hook":
        return {
          type: "hook",
          axis: flip(freedom.axis),
          across: flip(freedom.across),
          diagonal: freedom.diagonal,
        };
      case "slab":
        return {
        type: "slab",
        normal: flip(freedom.normal),
        ...(freedom.turn === undefined
          ? {}
          : { turn: { from: -freedom.turn.to, to: -freedom.turn.from } }),
        ...(freedom.bias === undefined ? {} : { bias: -freedom.bias }),
      };
      case "ring":
        return {
        type: "ring",
        axis: flip(freedom.axis),
        inward: flip(freedom.inward),
        radius: freedom.radius,
        ...(freedom.arc === undefined
          ? {}
          : { arc: { from: -freedom.arc.to, to: -freedom.arc.from } }),
      };
      case "path":
      // A path's frame is in the world, read live; the grip mirrors it.
        return freedom;
      case "cone":
        return {
          type: "cone",
          axis: flip(freedom.axis),
          from: freedom.from,
          to: freedom.to,
        };
    }
  };
}
