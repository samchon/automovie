import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentOpeningFillModel,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { createDoorArchetype } from "../building-openings/createDoorArchetype";

/**
 * The stock hinged door as the fill of an opening, open as far as the doorway
 * states.
 *
 * The compiler names an opening's panel by the joint that turns it, and the
 * panel of a doorway is called `leaf`, so the hinge bears that name here.
 *
 * @param opening The doorway.
 * @param seed Draws what the door leaves free.
 */
export function declareBuildingDoor(
  { door, open }: AutoMovieArchetypeEnvironment.IBuildingDoorOpening,
  seed: number | undefined,
): IAutoMovieResult<
  IAutoMovieEnvironmentOpeningFillModel,
  IAutoMovieArchetypeError,
  null
> {
  const drawn: ReturnType<typeof createDoorArchetype> = createDoorArchetype(
    { ...door, kind: "hinged" },
    seed,
  );
  if (!drawn.success) return drawn;
  return {
    success: true,
    value: {
      type: "model",
      model: {
        type: "compiled",
        model: {
          ...drawn.value,
          affordances: drawn.value.affordances.map(
            (affordance): IAutoMovieAffordance => ({
              ...affordance,
              id: affordance.id === HINGE ? LEAF : affordance.id,
              ...(affordance.rides === HINGE ? { rides: LEAF } : {}),
            }),
          ),
        },
      },
      aperture: "aperture",
      joints: [LEAF],
      ...(open === undefined ? {} : { values: { [LEAF]: open } }),
    },
  };
}

/** The stock door's joint. */
const HINGE: string = "hinge";

/** The panel of a doorway. */
const LEAF: string = "leaf";
