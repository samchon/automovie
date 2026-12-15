import type { AutoMovieArchetypeBoard } from "../../architecture/structure/AutoMovieArchetypeBoard";

/**
 * The readable name of each kind.
 */
export const BOARD_NAMES: Readonly<Record<AutoMovieArchetypeBoard.Kind, string>> = {
  whiteboard: "whiteboard",
  blackboard: "blackboard",
  noticeBoard: "notice board",
};
