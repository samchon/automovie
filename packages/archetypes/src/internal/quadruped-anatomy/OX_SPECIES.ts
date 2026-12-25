import { CAPRINE_JOINT_ANGLES } from "./CAPRINE_JOINT_ANGLES";
import { DOG_JOINTS } from "./DOG_JOINTS";
import type { IQuadrupedSpecies } from "./IQuadrupedSpecies";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";
import { OX_PROFILE } from "./OX_PROFILE";
import { bendQuadrupedJoints } from "./bendQuadrupedJoints";
import { buildQuadrupedBodyProfile } from "./buildQuadrupedBodyProfile";

/**
 * A coarse ox with the body of `OX_PROFILE`.
 *
 * Nobody measured a grown ox's joints. Its shoulder, elbow, carpus, stifle and
 * tarsus borrow a goat's, `CAPRINE_JOINT_ANGLES`, and the others a dog's.
 */
export const OX_SPECIES: IQuadrupedSpecies<"kathani-working-bullock"> = {
  family: "ox",
  name: "Kathani working ox",
  joints: bendQuadrupedJoints(DOG_JOINTS, CAPRINE_JOINT_ANGLES),
  cohorts: {
    "kathani-working-bullock": {
      withers: OX_BODY_MEASURES.withers,
      girth: OX_BODY_MEASURES.girth,
      body: buildQuadrupedBodyProfile(OX_PROFILE),
    },
  },
};
