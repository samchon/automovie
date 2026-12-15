import type {
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanMutual,
} from "@automovie/interface";

import type { HumanCoupledCarryRole } from "./HumanCoupledCarryRole";

/**
 * One person carries another: the bearer `bearing`, the borne `borne`,
 * coupled. It lasts `hold` seconds, 2 s when absent, lift and set-down inside
 * (`IAutoMovieMotionHumanCoupled.ICarry`, provisional); a rescue, a
 * piggyback, carrying a child or a casualty.
 */
export function humanCoupledCarry(): IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanCoupled.ICarry,
  HumanCoupledCarryRole
> {
  return {
    name: "carry",
    roles: ["bearer", "borne"],
    act: (
      role: HumanCoupledCarryRole,
      params: IAutoMovieMotionHumanCoupled.ICarry,
      cast: Readonly<Record<HumanCoupledCarryRole, string>>,
    ): IAutoMovieMotionHumanMutual.IAct => {
      const shared: object = {
        ...(params?.carry === undefined ? {} : { carry: params.carry }),
        ...(params?.hold === undefined ? {} : { hold: params.hold }),
        ...(params?.mass === undefined ? {} : { mass: params.mass }),
        lift: params?.lift ?? 0,
        ...(params?.setDown === undefined ? {} : { setDown: params.setDown }),
        ...(params?.down === undefined ? {} : { down: params.down }),
      };
      return role === "bearer"
        ? { name: "bearing", params: { ...shared, of: cast.borne } }
        : {
            name: "borne",
            params: {
              ...shared,
              partner: cast.bearer,
            },
          };
    },
  };
}
