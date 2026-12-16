import { compileEnteredHandSequences } from "../part-composition/compileEnteredHandSequences";

/** Each phrase supplies its own letter times and final display cue. */
export const prepareSpellingHand: ReturnType<typeof compileEnteredHandSequences> =
  compileEnteredHandSequences("fingerspell", 1);
