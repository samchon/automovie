import { compileEnteredHandSequences } from "../part-composition/compileEnteredHandSequences";

/** Both thumbs can report findings independently on the stationary screen. */
export const prepareTextThumbs: ReturnType<typeof compileEnteredHandSequences> =
  compileEnteredHandSequences("text", 2);
