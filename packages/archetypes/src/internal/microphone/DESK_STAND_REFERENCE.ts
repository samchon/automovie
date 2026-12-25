/** The dimensions of a desk stand in metres and kilograms. They are estimates that an author can state over. */
export const DESK_STAND_REFERENCE: Readonly<
  Record<
    | "baseDiameter"
    | "topDiameter"
    | "baseHeight"
    | "baseMass"
    | "rubberThickness"
    | "neckReach"
    | "neckRise"
    | "neckDiameter"
    | "capsuleLength"
    | "capsuleDiameter"
    | "grilleDiameter"
    | "grilleLength"
    | "muteDiameter"
    | "muteHeight"
    | "muteReach"
    | "muteTravel"
    | "mass",
    number
  >
> = {
  baseDiameter: 0.14,
  topDiameter: 0.1316,
  baseHeight: 0.022,
  baseMass: 0.78,
  rubberThickness: 0.003,
  neckReach: 0.07,
  neckRise: 0.18,
  neckDiameter: 0.009,
  capsuleLength: 0.045,
  capsuleDiameter: 0.024,
  grilleDiameter: 0.032,
  grilleLength: 0.026,
  muteDiameter: 0.014,
  muteHeight: 0.0035,
  muteReach: 0.0392,
  muteTravel: 0.002,
  mass: 0.85,
};
