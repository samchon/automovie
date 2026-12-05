import type {
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanSocial,
} from "@automovie/interface";

/**
 * A toast: each role brings the glass its right hand holds to one shared
 * point at the mean of the two chest heights (provisional: no source for a
 * clink's height was read), the glass upright, so the rims meet. Each
 * performs `fistBump` with its glass as the prop. `glasses` names each role's
 * held glass; without it the toast is mimed and the fists meet. `window`,
 * film seconds, holds the clink over it as `bump`'s does.
 *
 * Each glass reaches the shared point in the reach-to-grasp time of its
 * travel, about 0.5 s for 0.4 m (`IAutoMovieMotionHumanPickUp`), and the
 * glasses stay together 0.1 s (`highFive.REBOUND`, provisional); a
 * celebration, a dinner.
 */
export const humanSocialToast: IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanSocial.IToast,
  Toast
> = {
  name: "toast",
  roles: ["host", "guest"],
  act: (
    role: ToastRole,
    params: IAutoMovieMotionHumanSocial.IToast,
    cast: Readonly<Record<CastEntryItem2, string>>,
  ): IAutoMovieMotionHumanMutual.IAct => ({
    name: "fistBump",
    params: {
      partner: role === "host" ? cast.guest : cast.host,
      ...(params?.window === undefined ? {} : { window: params.window }),
      ...(params?.glasses === undefined
        ? {}
        : { prop: params.glasses[role] }),
    },
  }),
};

/**
 * The alternatives of `CastEntryItem2`'s site.
 */
type CastEntryItem2 = "host" | "guest";

/**
 * The alternatives of `ToastRole`'s site.
 */
type ToastRole = "host" | "guest";

/**
 * The alternatives of `Toast`'s site.
 */
type Toast = "host" | "guest";
