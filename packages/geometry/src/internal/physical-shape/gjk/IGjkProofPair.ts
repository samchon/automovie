import type { IGjkEnclosedVector } from "./IGjkEnclosedVector";

export interface IGjkProofPair {
  first: IGjkEnclosedVector;
  second: IGjkEnclosedVector;
  difference: IGjkEnclosedVector;
}
