import type { AutoMovieArchetypeDeskTools } from "../../../templates/props/AutoMovieArchetypeDeskTools";

export const DESK_TOOLS_BUILDS: Readonly<{ stapler: AutoMovieArchetypeDeskTools.IStaplerBuild; rubberStamp: AutoMovieArchetypeDeskTools.IStampBuild; inkPad: AutoMovieArchetypeDeskTools.IInkPadBuild }> = {
  stapler: {
    post: 0.08,
    pedestal: 0.8,
    anvil: 0.08,
    anvilDepth: 0.1,
    magazine: { length: 0.98, width: 0.42, height: 0.4, wall: 0.05 },
    staples: 0.5,
    strip: { width: 0.9, height: 0.8 },
    opening: 100,
  },
  rubberStamp: {
    die: 0.15,
    handle: [
      { at: 0, radius: 0.8 },
      { at: 0.1, radius: 0.75 },
      { at: 0.35, radius: 0.5 },
      { at: 0.6, radius: 0.85 },
      { at: 0.78, radius: 1 },
      { at: 0.93, radius: 0.8 },
      { at: 1, radius: 0.4 },
    ],
  },
  inkPad: { floor: 0.2, lip: 0.7, wall: 0.5, opening: 120 },
};
