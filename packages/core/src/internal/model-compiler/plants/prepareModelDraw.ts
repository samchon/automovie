import { seededValue } from "../../numeric-seeds/seedMixing/seededValue";

/**
 * The random stream of one limb or blade, each call giving its next value in
 * `[0, 1)`. Streams of other identities never change it.
 */
export function prepareModelDraw(...identity: readonly number[]): () => number {
  let index: number = 0;
  return (): number => seededValue(...identity, index++);
}
