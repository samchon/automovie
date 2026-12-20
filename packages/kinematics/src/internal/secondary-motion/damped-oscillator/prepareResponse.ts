import type { IResponse } from "./IResponse";

export function prepareResponse(
  omega: number,
  zeta: number,
  decay: number,
): (t: number) => IResponse {
  if (zeta < 1) {
    const damped: number = omega * Math.sqrt(1 - zeta * zeta);
    return (t: number): IResponse => {
      const envelope: number = Math.exp(-decay * t);
      return {
        c: envelope * Math.cos(damped * t),
        s: (envelope * Math.sin(damped * t)) / damped,
      };
    };
  }
  return (t: number): IResponse => {
    const envelope: number = Math.exp(-omega * t);
    return { c: envelope, s: t * envelope };
  };
}
