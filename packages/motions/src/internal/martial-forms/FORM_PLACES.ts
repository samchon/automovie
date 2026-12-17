import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IFormPlace } from "./holdForm";
import { GUARDS } from "./martial-art-stance-forms/GUARDS";
import type { GuardCarriage } from "./martial-art-stance-forms/GuardCarriage";
import type { IGuardSite } from "./martial-art-stance-forms/IGuardSite";

/** The hand places of the forms, provisional screen blocking. */
export const FORM_PLACES = {
  /**
   * The fist chambered palm up at waist height outside the shoulder's line
   * (hikite).
   */
  chamber: {
    out: { upperArmRadius: 1, forearmRadius: 1 },
    up: { waistHeight: 1, shoulderHeight: -1 },
    ahead: { upperArm: 0.1, forearm: 0.1, forearmRadius: 0.5 },
    palm: "up",
  },
  /** The punch at chest height on the midline, the arm at its length. */
  punch: {
    out: "midline",
    up: { chestHeight: 1, shoulderHeight: -1 },
    ahead: { upperArm: 1, forearm: 1 },
    palm: "down",
    extended: true,
  },
  /** The tai chi push's open palms before the chest. */
  ready: {
    out: {},
    up: { chestHeight: 1, shoulderHeight: -1 },
    ahead: { upperArm: 0.32, forearm: 0.32 },
    palm: "ahead",
  },
  /** The palms pushed out and drawn toward the midline. */
  pushed: {
    out: { shoulderHalfWidth: -0.4 },
    up: { chestHeight: 1, shoulderHeight: -1 },
    ahead: { upperArm: 0.8, forearm: 0.8 },
    palm: "ahead",
  },
  /** The linked karate phrase's chamber and struck fist. */
  karateNear: {
    out: { forearmRadius: 0.75 },
    up: { upperArm: -0.72 },
    ahead: { upperArm: 0.25, forearm: 0.25 },
    palm: "up",
  },
  karateFar: {
    out: { forearmRadius: -0.5 },
    up: { upperArm: -0.22 },
    ahead: { upperArm: 0.62, forearm: 0.62 },
    palm: "down",
  },
  /** The linked tai chi phrase's drawn and pushed palms. */
  taiChiNear: {
    out: { forearmRadius: -0.5 },
    up: { upperArm: -0.34 },
    ahead: { upperArm: 0.32, forearm: 0.32 },
    palm: "ahead",
  },
  taiChiFar: {
    out: {},
    up: { upperArm: -0.22 },
    ahead: { upperArm: 0.65, forearm: 0.65 },
    palm: "ahead",
  },
} as const satisfies Record<string, IFormPlace>;

/** A held guard's fist, knuckles ahead and the palm to the midline. */
export function guardPlace(
  guard: GuardCarriage,
  side: AutoMovieHumanSide,
  lead: AutoMovieHumanSide,
): IFormPlace {
  const { inward, up, forward }: IGuardSite =
    GUARDS[guard][side === lead ? "lead" : "rear"];
  return {
    out: { shoulderHalfWidth: -inward },
    up: { upperArm: up },
    ahead: { upperArm: forward, forearm: forward },
    palm: "in",
  };
}
