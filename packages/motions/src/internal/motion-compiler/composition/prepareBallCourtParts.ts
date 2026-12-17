import { compileBallCourtParts } from "./compileBallCourtParts";

/** Bind the ordered hand, trunk and release requests of a court phrase. */
export const prepareBallCourtParts: ReturnType<typeof compileBallCourtParts> = compileBallCourtParts();
