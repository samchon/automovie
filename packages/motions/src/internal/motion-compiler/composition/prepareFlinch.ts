import { compileFlinch } from "./compileFlinch";

/** Execute the bound protective motion for hands that have no held object. */
export const prepareFlinch: ReturnType<typeof compileFlinch> = compileFlinch();
