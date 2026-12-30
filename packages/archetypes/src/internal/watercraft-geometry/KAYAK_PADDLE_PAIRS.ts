/** At zero feather the hands and blade tips correspond across the ferrule. */
export const KAYAK_PADDLE_PAIRS = [
  { from: "leftShaftGrip", to: "rightShaftGrip" },
  { from: "leftGrip", to: "rightGrip" },
  { from: "leftTip", to: "rightTip" },
] as const;
