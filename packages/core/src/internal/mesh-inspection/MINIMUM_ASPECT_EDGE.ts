import { powBinary64 } from "../binary64/binary64Operations";

/* Within these edge magnitudes, squared lengths keep a finite working range. */
export const MINIMUM_ASPECT_EDGE: number = powBinary64(2, -500);
