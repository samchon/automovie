import type {
  AutoMovieModelMaterial,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { drawRunningGear } from "../vehicle-structures/drawRunningGear";
import { paintSlots } from "../wheeled-carriages/paintSlots";
import type { IWheelServiceDimensions } from "./IWheelServiceDimensions";
import { WHEEL_SERVICE_SIZE } from "./WHEEL_SERVICE_SIZE";
import { WHEEL_SERVICE_UNITS } from "./WHEEL_SERVICE_UNITS";

/** Declare a mating component with its own mass and the sizes it shares. */
export function declareWheelServicePart<Id extends string>(
  { id, location, mass, sizes, detail }: AutoMovieArchetypeWheelService.IParams,
  {
    family,
    dimensions,
    constraints,
    material,
    rests,
    ...declaration
  }: Component<Id>,
): IAutoMovieModelDeclaration<Id, Dimension> {
  const given: IWheelServiceDimensions = { ...WHEEL_SERVICE_SIZE, ...sizes };
  const fixed: Partial<Record<Dimension, number>> = { mass };
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    mass: authoredLimit(WHEEL_SERVICE_UNITS.mass, "The component is weighed."),
  };
  for (const dimension of dimensions) {
    fixed[dimension] = given[dimension];
    limits[dimension] = authoredLimit(
      WHEEL_SERVICE_UNITS[dimension],
      `The ${family} is built to its ${dimension}.`,
    );
  }
  const model: IAutoMovieModelDeclaration<Id, Dimension> = {
    ...declaration,
    parts: paintSlots(declaration.parts),
    type: "model",
    location,
    id: id ?? family,
    draw: { family, units: WHEEL_SERVICE_UNITS, fixed, limits, constraints },
    physics: {
      mass: { dimension: "mass" },
      material,
      ...(rests === undefined ? {} : { rests }),
    },
  };
  return drawRunningGear(model, detail);
}

type Dimension = AutoMovieArchetypeWheelService.Dimension;

/** One component as its own file declares it, before its draw and physics. */
type Component<Id extends string> = Omit<
  IAutoMovieModelDeclaration<Id, Dimension>,
  "id" | "type" | "location" | "draw" | "physics"
> &
  Readonly<{
    family: string;
    /** The sizes this component has or must fit. */
    dimensions: readonly (keyof IWheelServiceDimensions)[];
    constraints: readonly IAutoMovieModelConstraint<Dimension>[];
    material: AutoMovieModelMaterial;
    rests?: AutoMovieModelMaterial;
  }>;
