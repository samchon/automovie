import type { IAutoMovieCurlChainUntilContact } from "@automovie/interface";

/** A curl's fixed input: all but the pose and the colliders. */
export type ICurlInput = Omit<
  IAutoMovieCurlChainUntilContact.IInput,
  "pose" | "colliders"
>;
