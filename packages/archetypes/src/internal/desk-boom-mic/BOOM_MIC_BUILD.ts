import type { AutoMovieArchetypeDeskBoomMic } from "../../models/music/AutoMovieArchetypeDeskBoomMic";

/** The build of a boom arm. The sizes are estimates that an author can state over. */
export const BOOM_MIC_BUILD: AutoMovieArchetypeDeskBoomMic.IBuild = {
  post: 1.4,
  springs: { lower: { from: 0.55, to: 0.9 }, upper: { from: 0.1, to: 0.5 } },
  ring: { radius: 1, tube: 0.08, cord: 0.03 },
  popArm: 0.4,
  jawBevel: 0.15,
};
