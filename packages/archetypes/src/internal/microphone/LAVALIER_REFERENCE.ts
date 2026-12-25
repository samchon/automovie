/** The dimensions of a lavalier in metres and kilograms. They are estimates that an author can state over. */
export const LAVALIER_REFERENCE: Readonly<
  Record<
    | "capsuleLength"
    | "capsuleDiameter"
    | "windscreenDiameter"
    | "mountLength"
    | "clipWidth"
    | "clipHeight"
    | "clipThickness"
    | "jawGap"
    | "cableLength"
    | "cableDiameter"
    | "mass",
    number
  >
> = {
  capsuleLength: 0.018,
  capsuleDiameter: 0.006,
  windscreenDiameter: 0.014,
  mountLength: 0.009,
  clipWidth: 0.016,
  clipHeight: 0.022,
  clipThickness: 0.0015,
  jawGap: 0.002,
  cableLength: 0.09,
  cableDiameter: 0.002,
  mass: 0.012,
};
