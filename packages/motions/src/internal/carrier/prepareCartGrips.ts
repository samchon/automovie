import { compilePairedGrips } from "../part-composition/compilePairedGrips";

export const prepareCartGrips: ReturnType<typeof compilePairedGrips<"walk" | "reachHandles" | "handlesOn">> = compilePairedGrips<"walk" | "reachHandles" | "handlesOn">(
  "layer",
);
