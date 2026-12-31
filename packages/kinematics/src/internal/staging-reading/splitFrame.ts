import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Read a frame as a rigid place in the axes that carry it: a link, the world, a loose part or a
 * frame that a rule makes. Two frames with the same axes never move against each other.
 */
export function splitFrame(frame: IAutoMovieResolvedFrame): splitFrame.ISplit {
  // The site says where a frame of a link came from and moves nothing. On a loose part it carries the frame.
  if (frame.type === "fixed")
    return { root: { ...frame, site: -1, transform: AutoMovieGeometryRigReadingOperations.IDENTITY }, offset: frame.transform };
  if (frame.type === "loose")
    return { root: { ...frame, transform: AutoMovieGeometryRigReadingOperations.IDENTITY }, offset: frame.transform };
  if (frame.rule.type !== "offset")
    return { root: frame, offset: AutoMovieGeometryRigReadingOperations.IDENTITY };
  const { by, shift } = frame.rule;
  return {
    root: frame.of[0]!,
    offset: {
      ...by,
      position: AutoMovieGeometryVector3.add(by.position, {
        x: shift?.x ?? 0,
        y: shift?.y ?? 0,
        z: shift?.z ?? 0,
      }),
    },
  };
}
export namespace splitFrame {
  /** A frame in two parts. */
  export interface ISplit {
    /** The axes that carry it. */
    readonly root: IAutoMovieResolvedFrame;

    /** Where it is in them. */
    readonly offset: IAutoMovieRigidTransform;
  }
}
