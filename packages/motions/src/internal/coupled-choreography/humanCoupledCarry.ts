import type {
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanMutual,
} from "@automovie/interface";

/**
 * One person carries another: the bearer `bearing`, the borne `borne`,
 * coupled. It lasts `hold` seconds, 2 s when absent, lift and set-down inside
 * (`IAutoMovieMotionHumanCoupled.ICarry`, provisional); a rescue, a
 * piggyback, carrying a child or a casualty.
 */
export const humanCoupledCarry: IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanCoupled.ICarry,
  Carry
> = {
  name: "carry",
  roles: ["bearer", "borne"],
  act: (
    role: CarryRole,
    params: IAutoMovieMotionHumanCoupled.ICarry,
    cast: Readonly<Record<CastEntryItem, string>>,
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

/**
 * The alternatives of `CastEntryItem`'s site.
 */
type CastEntryItem = "bearer" | "borne";

/**
 * The alternatives of `CarryRole`'s site.
 */
type CarryRole = "bearer" | "borne";

/**
 * The alternatives of `Carry`'s site.
 */
type Carry = "bearer" | "borne";
