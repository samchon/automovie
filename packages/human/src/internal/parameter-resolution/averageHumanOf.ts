import { HUMAN_AVERAGE_PARAMETERS } from "./HUMAN_AVERAGE_PARAMETERS";

/**
 * Choose defaults from the stated sex. Keep the three observations for
 * the reader so a getter supplies the same value to admission and repair.
 */
export function averageHumanOf(input: unknown) {
  const body: unknown = own(input, "body");
  const anatomy: unknown = own(body, "anatomy");
  const sex: unknown = own(anatomy, "sex");
  return {
    person: HUMAN_AVERAGE_PARAMETERS[sex === "male" ? "male" : "female"],
    first: {
      key: "body",
      value: body,
      next: { key: "anatomy", value: anatomy, next: { key: "sex", value: sex } },
    },
  };
}

function own(input: unknown, key: string): unknown {
  return typeof input === "object" && input !== null && !Array.isArray(input) && Object.hasOwn(input, key)
    ? (input as Readonly<Record<string, unknown>>)[key]
    : undefined;
}
