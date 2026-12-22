import type { IClimbBody } from "../../human-gait/IClimbBody";

/** The climbing measurements of the gait tests' body, metres. */
export const CLIMB_BODY: IClimbBody = {
  reach: 2.05, shoulder: 1.4, stand: 0.95, crouch: 0.35, centre: 0.98, rest: 0.8,
  hands: { beside: 0.4, above: 0.1 }, feet: { beside: 0.2, above: 0.1 },
};
