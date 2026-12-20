import { COUNT } from "./COUNT";

/* Balance the number of group bounds against the cost of opening a group. */
export const GROUP_SIZE: number = Math.ceil(Math.sqrt(COUNT));
