/** Authored desk stand dimensions in metres and kilograms; none was measured. */
export const DESK_STAND_REFERENCE: Readonly<
  Record<
    | "baseDiameter"
    | "baseHeight"
    | "rubberThickness"
    | "neckReach"
    | "neckRise"
    | "neckDiameter"
    | "capsuleLength"
    | "capsuleDiameter"
    | "grilleDiameter"
    | "grilleLength"
    | "muteDiameter"
    | "muteTravel"
    | "mass",
    number
  >
> = {
  baseDiameter: 0.14,
  baseHeight: 0.022,
  rubberThickness: 0.003,
  neckReach: 0.07,
  neckRise: 0.18,
  neckDiameter: 0.009,
  capsuleLength: 0.045,
  capsuleDiameter: 0.024,
  grilleDiameter: 0.032,
  grilleLength: 0.026,
  muteDiameter: 0.014,
  muteTravel: 0.002,
  mass: 0.85,
};
