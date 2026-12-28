/** The movement of a body from which everything else departs as little as it can. */
export function baseOf<const During, const Key, const Pace = never, const Root = never, const Ramp = never>(
  id: string,
  body: string,
  during: During,
  keys: readonly Key[],
  rest: { pace?: Pace; root?: Root; ramp?: Ramp } = {},
) {
  const pace = { type: "keyed" as const };
  return { type: "base" as const, id, body, during, keys, pace, ...rest };
}
