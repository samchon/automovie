import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";

/** The form of each named board. */
export const BOARD_FORMS: Readonly<
  Record<AutoMovieArchetypeBoard.Kind, Readonly<AutoMovieArchetypeBoard.IForm>>
> = {
  whiteboard: { name: "whiteboard", color: "#f7f7f7", tray: true },
  blackboard: { name: "blackboard", color: "#2f4f3f", tray: true },
  noticeBoard: { name: "notice board", color: "#b98a5a", tray: false },
};
