import { here } from "../../../internal/test/here";
import type { listMotionFeatureFamilies } from "./listMotionFeatureFamilies";

const LOCATION = here();

/**
 * Sport inputs of the feature cases. The numbers are authored choices of a performance and
 * no source gives them; the ball is a baseball, 74 mm across.
 */
export function authoredFeatureStageSport(): Pick<
  listMotionFeatureFamilies.IStaging,
  "sport"
> {
  return {
    sport: {
      sprint: {
        line: { type: "root" },
        frontStep: 0.4,
        rearStep: 0.4,
        raise: 0.5,
        reaction: 0.15,
        rearOff: 0.18,
        marks: { trunk: { pitch: 60 } },
        set: { trunk: { pitch: 40 } },
        exit: { trunk: { pitch: 35 } },
        landmarks: {
          frontHip: [{ bone: "leftUpperLeg" }],
          frontKnee: [{ bone: "leftLowerLeg" }],
          frontAnkle: [{ bone: "leftFoot" }],
          frontShoulder: [{ bone: "leftUpperArm" }],
          rearHip: [{ bone: "rightUpperLeg" }],
          rearKnee: [{ bone: "rightLowerLeg" }],
          rearAnkle: [{ bone: "rightFoot" }],
        },
      },
      catcherCrouch: { throwing: "right", set: 0.6 },
      groundBall: { throwing: "right", set: 0.6, diameter: 0.074 },
      bench: {
        location: LOCATION,
        kind: "flat",
        height: 0.44,
        length: 1.25,
        mass: 30,
        pad: 0.05,
        leg: 0.03,
        inset: 0.15,
        seat: 0.3,
        seed: 1,
      },
      vault: {
        palmDepth: 0.5,
        footDepth: 0.5,
        spread: 0.75,
        clearance: 1.2,
        landing: "entered",
        timing: { planting: 1, palmBearing: 1, stepBearing: 1, throughLanded: 1, recovery: 1 },
      },
    },
  };
}
