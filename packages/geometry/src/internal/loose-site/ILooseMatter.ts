import type { IAutoMovieRigLoose } from "@automovie/interface";

/** A loose part that is made of points. */
export type ILooseMatter = Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>;
