import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieInstancePrototypeChoices,
} from "@automovie/interface";

export function instancePrototypeChoices<
  Choice extends Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">,
>(
  instanceSet: IAutoMovieInstancePrototypeChoices.IInstanceSet<Choice>,
): readonly (
  | Choice
  | Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">
)[] {
  return (
    instanceSet.prototypes ?? [
      { id: "default", model: instanceSet.model, weight: 1 },
    ]
  );
}
