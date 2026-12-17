// Workspace-only selection for the fixed master preparation check.
import { humanCaptureSkinSpec } from "./src/executable/humanCaptureSkinSpec";

export const preparationSubject = {
  revision: "f1",
  pose: "body-closeups",
  spec() {
    return humanCaptureSkinSpec(this.revision, this.pose, "master");
  },
};
export { extractHumanPreparationProfiles } from "./src/internal/construction-profile/extractHumanPreparationProfiles";
export { inspectHumanPreparationProfiles } from "./src/internal/construction-profile/inspectHumanPreparationProfiles";
export { readPreparedMeshBuffers } from "./src/internal/skin-rig/archive/readPreparedMeshBuffers";
export { AutoMovieHumanPreparedSkin } from "./src/skeleton/skin/AutoMovieHumanPreparedSkin";
