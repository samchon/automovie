import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { DOOR_BANDS } from "./DOOR_BANDS";
import { DOOR_SIZES } from "./DOOR_SIZES";
import { DOOR_UNITS } from "./DOOR_UNITS";
import type { IDoorChoices } from "./IDoorChoices";
import { declareDoor } from "./declareDoor";

/** Draw and compile a framed door with a moving leaf and its hardware. */
export function createDoorArchetype(
  params: AutoMovieArchetypeDoor.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDoor.Affordance,
  AutoMovieArchetypeDoor.Dimension
> {
  const latchBackset: IAutoMovieModelChoice<
    AutoMovieArchetypeDoor.Dimension,
    AutoMovieArchetypeDoor.Backset
  > = { value: params.latchBackset, options: DOOR_SIZES.backset };
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeDoor.Dimension,
    IDoorChoices
  >({
    family: "door",
    units: DOOR_UNITS,
    seed,
    fixed: params,
    choices: {
      hinge: {
        value: params.hinge ?? "right",
        options: { right: {}, left: {} },
      },
      nominalWidth: { value: params.nominalWidth, options: DOOR_SIZES.width },
      nominalHeight: {
        value: params.nominalHeight,
        options: DOOR_SIZES.height,
      },
      nominalThickness: {
        value: params.nominalThickness,
        options: DOOR_SIZES.thickness,
      },
      kind: {
        value: params.kind ?? "hinged",
        options: {
          hinged: {
            choices: {
              hardware: {
                value: params.hardware ?? "lever",
                options: {
                  lever: {
                    bands: DOOR_BANDS.lever,
                    choices: {
                      latchBackset,
                      lever: { value: params.lever, options: DOOR_SIZES.lever },
                    },
                  },
                  knob: { bands: DOOR_BANDS.knob, choices: { latchBackset } },
                  plate: { bands: DOOR_BANDS.plate },
                },
              },
            },
          },
          sliding: { bands: DOOR_BANDS.sliding, choices: { latchBackset } },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareDoor(dimensions.value, params.id));
}
