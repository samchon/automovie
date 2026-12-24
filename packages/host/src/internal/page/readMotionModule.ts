import type { IMotionModule } from "./IMotionModule";

/**
 * Tell which form the default export of a prepared module has.
 *
 * An object with `declarations` asks for a compile and must name what is compiled.
 * Every other value is taken as it is.
 */
export function readMotionModule(source: unknown): IMotionModule {
  if (source === undefined)
    throw new Error("A prepared module must default-export the value that its page reads");
  if (
    source === null ||
    typeof source !== "object" ||
    !("declarations" in
    source)
  )
    return { type: "value", value: source };
  const { declarations, staging, performance, rates }: {
    readonly [K in "declarations" | "staging" | "performance" | "rates"]?: unknown;
  } = source;
  if (Array.isArray(declarations)) {
    if (performance === undefined && rates === undefined &&
      (typeof staging === "string" ||
        (typeof staging === "object" &&
        staging !== null)))
      return { type: "staging", declarations, staging: staging as IMotionModule.IStaging["staging"] };
    if (
      staging === undefined &&
      typeof performance === "string" &&
      Array.isArray(rates)
    )
      return { type: "performance", declarations, performance, rates };
  }
  throw new Error(
    "A prepared module with declarations must default-export { declarations, staging } or { declarations, performance, rates }",
  );
}
