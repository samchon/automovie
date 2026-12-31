import type { IAutoMovieArchetypeMounted } from "./IAutoMovieArchetypeMounted";

/** A mounted member of a rotor, fixed or with its own joint, by the hub socket it takes. */
export type IRotorMember =
  | (Omit<IAutoMovieArchetypeMounted.IFixed, "at"> & { readonly socket: string })
  | (Omit<IAutoMovieArchetypeMounted.IMoving, "at"> & { readonly socket: string });
