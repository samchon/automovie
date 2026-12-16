import { compileHeldTextParts } from "./compileHeldTextParts";

/** Bind a validated tap list to its display, wrist and finger tracks. */
export const prepareHeldTextParts: ReturnType<typeof compileHeldTextParts> = compileHeldTextParts();
