import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";

/*
 * A current-pose root adjustment with the caller's synchronous FK source.
 */
export type BendLowerLower = ReturnType<typeof prepareLowerHumanPosture>;
