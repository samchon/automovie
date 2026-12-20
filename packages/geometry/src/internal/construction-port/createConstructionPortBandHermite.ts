import { smootherstepJet } from "../unit-step/smootherstepJet";

/** Read the weight `W(s) = (1 - s)^3 (1 + 3 s + 6 s^2)`, two derivatives. */
export function createConstructionPortBandHermite(
  s: number,
): [number, number, number] {
  const [step, first, second] = smootherstepJet(s);
  return [1 - step, -first, -second];
}
