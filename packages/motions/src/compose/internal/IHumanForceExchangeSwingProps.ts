/** The swing's inputs. */
export interface IHumanForceExchangeSwingProps {
  mass: number;
  inertia: number;
  radius: number;
  angle: number;
  rate: number;
  torque?: number;
  until?: number;
  gravity?: number;
}
