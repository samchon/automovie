import type { IAutoMovieHumanPartFactories } from "../../../model";

const ANATOMICAL: IAutoMovieHumanPartFactories.ISections = Object.freeze({
  revision: "1",
  prepare: ({ stations }: IAutoMovieHumanPartFactories.ISectionInput) => ({
    stations,
  }),
});

/** Resolve only the named section implementation, excluding inherited keys. */
export function humanSectionFactory(
  name: string,
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieHumanPartFactories.ISections | undefined {
  if (name === "anatomical") return ANATOMICAL;
  const entries = factories?.sections;
  return entries && Object.hasOwn(entries, name) ? entries[name] : undefined;
}
