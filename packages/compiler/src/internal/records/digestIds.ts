import { createIdDigester } from "./createIdDigester";

/** One reader across sessions. A missing list has the same digest wherever it is read. */
export const digestIds = createIdDigester();
