import { AutoMovieHumanPoseChannels } from "../../../skeleton/AutoMovieHumanPoseChannels";

export const EXTENSION: number = -AutoMovieHumanPoseChannels.find(
  (row): boolean => row[0] === "legs.<side>.hip.flexion",
)![4];
