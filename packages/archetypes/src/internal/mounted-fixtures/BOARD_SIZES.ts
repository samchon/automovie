import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";
import { sizedBoardDimensions } from "./sizedBoardDimensions";

/**
 * Each kind's standard sizes with the height and width each gives, metres,
 * its default first.
 */
export const BOARD_SIZES: Readonly<{
  [K in AutoMovieArchetypeBoard.Kind]: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeBoard.IKindSizes[K],
        Readonly<Partial<Record<AutoMovieArchetypeBoard.Dimension, number>>>
      >
    >
  >;
}> = {
  whiteboard: sizedBoardDimensions([
    "24x36-7/16",
    "36-7/16x48-15/32",
    "36-7/16x60-15/32",
    "48-15/32x48-15/32",
    "48-15/32x60-15/32",
    "48-15/32x72-1/2",
    "48-15/32x87-29/32",
    "48-15/32x96-17/32",
    "48-15/32x120-19/32",
    "48-15/32x144-19/32",
    "48-15/32x192-19/32",
  ]),
  blackboard: sizedBoardDimensions([
    "2x3ft",
    "2x4ft",
    "3x4ft",
    "4x4ft",
    "4x5ft",
    "4x6ft",
    "4x8ft",
    "4x10ft",
    "4x12ft",
    "4x14ft",
    "4x16ft",
  ]),
  noticeBoard: sizedBoardDimensions([
    "3x5ft",
    "4x4ft",
    "4x5ft",
    "4x6ft",
    "4x8ft",
  ]),
};
