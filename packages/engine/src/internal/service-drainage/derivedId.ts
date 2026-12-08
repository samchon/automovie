import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrain,
  IAutoMovieFluidSource,
} from "@automovie/interface";

/**
 * Name a derived inflow or outflow, refusing to shadow an authored one.
 */
export function derivedId(
  zone: string,
  port: string,
  domain: IAutoMovieFluidDomain,
  kind: "source" | "drain",
): string {
  const id: string = `${zone}/${port}`;
  const taken: boolean =
    kind === "source"
      ? domain.sources.some(
          (entry: IAutoMovieFluidSource): boolean => entry.id === id,
        )
      : domain.drains.some(
          (entry: IAutoMovieFluidDrain): boolean => entry.id === id,
        );
  if (taken)
    throw new Error(
      `fluid domain "${domain.id}" already declares a ${kind} named "${id}"`,
    );
  return id;
}
