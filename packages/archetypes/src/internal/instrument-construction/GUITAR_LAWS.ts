import { GUITAR_BUILD } from "../stringed-instruments/GUITAR_BUILD";
import { guitarLaws } from "./guitarLaws";

/** The derived sizes of a guitar whose author states no build of its own. */
export const GUITAR_LAWS: ReturnType<typeof guitarLaws> = guitarLaws(
  GUITAR_BUILD,
);
