import { primitive } from "./primitive";
import { derivative } from "./derivative";
import { divide } from "./divide";

export function sturm(p: bigint[], reduceContent: boolean): bigint[][] {
  const sequence: bigint[][] = reduceContent
    ? [primitive(p), primitive(derivative(p))]
    : [p, derivative(p)];
  while (sequence.at(-1)!.length > 1) {
    const remainder: bigint[] = divide(
      sequence.at(-2)!,
      sequence.at(-1)!,
    ).remainder;
    if (remainder.length === 0) break;
    const next: bigint[] = remainder.map(
      (coefficient: bigint): bigint => -coefficient,
    );
    sequence.push(reduceContent ? primitive(next) : next);
  }
  return sequence;
}
