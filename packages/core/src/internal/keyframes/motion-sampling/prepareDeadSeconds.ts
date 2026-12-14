/** Integral of the outgoing unit speed as it halves over each halflife. */
export function prepareDeadSeconds(halflife: number): (t: number) => number {
  const decay = Math.LN2 / halflife;
  return decay === 0 ? (t) => t : (t) => -Math.expm1(-decay * t) / decay;
}
