import type { IAutoMovieContactReceipt } from "@automovie/interface";

/**
 * One completed solver sample of a contact receipt.
 */
export type ContactSample = NonNullable<IAutoMovieContactReceipt["samples"]>[number];
