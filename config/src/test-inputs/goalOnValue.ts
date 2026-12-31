/** The wish that a coordinate lies within a spread of a value at one moment. */
export function goalOnValue<const Instant>(props: {
  readonly id: string;
  readonly at: Instant;
  readonly body: string;
  readonly of: string;
  readonly axis: string;
  readonly value: number;
  readonly spread: number;
}) {
  const { id, at, body, of, axis, value, spread } = props;
  return {
    type: "goal" as const, id, when: { type: "moment" as const, at },
    aim: {
      type: "measure" as const,
      measure: { type: "coordinate" as const, coordinate: { body, of, axis } },
      within: { least: value - spread, most: value + spread },
    },
  };
}
