import type { IVolleyballNetEstimates } from "./IVolleyballNetEstimates";

/**
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `post`, a volleyball post's diameter; `mesh`, a
 * net's thickness; `antenna`, half of FIVB's 10 mm antenna.
 */
export const VOLLEYBALL_NET_ESTIMATES: Readonly<IVolleyballNetEstimates> = {
  post: 0.1,
  mesh: 0.005,
  antenna: 0.005,
};
