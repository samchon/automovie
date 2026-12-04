import type { AutoMovieHumanSide, IAutoMovieHumanArmSources, IAutoMovieHumanLegSources, IAutoMovieHumanLimbSources } from "@automovie/interface";
import { AutoMovieHumanArmSources } from "../../../generation/AutoMovieHumanArmSources";
import { AutoMovieHumanLegSources } from "../../../generation/AutoMovieHumanLegSources";

export function create(
  input: IAutoMovieHumanLimbSources.IInput,
): IAutoMovieHumanLimbSources.IOutput {
  const arms: Map<AutoMovieHumanSide, IAutoMovieHumanArmSources.IOutput> =
    new Map();
  const legs: Map<AutoMovieHumanSide, IAutoMovieHumanLegSources.IOutput> =
    new Map();
  return {
    arm(side: AutoMovieHumanSide): IAutoMovieHumanArmSources.IOutput {
      const previous: IAutoMovieHumanArmSources.IOutput | undefined =
        arms.get(side);
      if (previous !== undefined) return previous;
      const actual: IAutoMovieHumanArmSources.IOutput =
        AutoMovieHumanArmSources.create({
          side,
          rest: input.rest.arm(side),
          arms: input.arms,
          measures: input.measures,
          scale: input.scale,
        });
      arms.set(side, actual);
      return actual;
    },
    leg(side: AutoMovieHumanSide): IAutoMovieHumanLegSources.IOutput {
      const previous: IAutoMovieHumanLegSources.IOutput | undefined =
        legs.get(side);
      if (previous !== undefined) return previous;
      const actual: IAutoMovieHumanLegSources.IOutput =
        AutoMovieHumanLegSources.create({
          side,
          rest: input.rest.leg(side),
          feet: input.feet,
          measures: input.measures,
          scale: input.scale,
          crotch: input.crotch,
          diagnostics: input.diagnostics,
          completeLeg: input.completeLeg,
        });
      legs.set(side, actual);
      return actual;
    },
  };
}
