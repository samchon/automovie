/** A declared moment, or some seconds after it. */
export function atMoment(id: string, offset?: number) {
  return { type: "instant" as const, id, ...(offset === undefined ? {} : { offset }) };
}
