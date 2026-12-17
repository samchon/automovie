import { compileTurningCarry } from "./compileTurningCarry";

/** Keep the original opening support through a loaded turn. */
export const prepareTurningCarry: ReturnType<typeof compileTurningCarry> = compileTurningCarry();
