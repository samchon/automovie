import type { AutoMovieArchetypeDeskBoomMic } from "../../models/music/AutoMovieArchetypeDeskBoomMic";

/** The build of a boom arm. All of it is authored: none was measured. */
export const BOOM_MIC_BUILD: AutoMovieArchetypeDeskBoomMic.IBuild = {
  post: 1.4,
  springs: { lower: { from: 0.55, to: 0.9 }, upper: { from: 0.1, to: 0.5 } },
  ring: { radius: 1, tube: 0.08, cord: 0.03 },
  popArm: 0.4,
  jawBevel: 0.15,
  bodyColor: "#2b2b2e",
  postColor: "#3a3d42",
  springColor: "#b9bcc2",
  ringColor: "#55595f",
  cordColor: "#c4432f",
  microphoneColor: "#1c1c1f",
  popFilterColor: "#15161a",
  popArmColor: "#55595f",
};
