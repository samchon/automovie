/** The swing's inputs. */
export interface IHumanForceExchangeSwingProps {
  mass: number;
  inertia: number;
  radius: number;
  angle: number;
  rate: number;
  torque?: number;
  end?: number;
  gravity?: number;
}
