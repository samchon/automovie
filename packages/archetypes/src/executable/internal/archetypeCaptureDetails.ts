import type { IAutoMovieModelDeclaration, IAutoMoviePartUse } from "@automovie/interface";

import type { IArchetypeCase } from "../cases/IArchetypeCase";
import type { IArchetypeFamily } from "../cases/internal/IArchetypeFamily";
import { EQUID_INPUTS } from "../cases/internal/EQUID_INPUTS";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDog } from "../../templates/animals/AutoMovieArchetypeDog";
import { AutoMovieArchetypeEquid } from "../../templates/animals/AutoMovieArchetypeEquid";
import { AutoMovieArchetypeOx } from "../../templates/animals/AutoMovieArchetypeOx";
import { AutoMovieArchetypePackLoad } from "../../templates/animals/AutoMovieArchetypePackLoad";
import { fittingCaptureDetails } from "./fittingCaptureDetails";
import { landCaptureDetails } from "./landCaptureDetails";

type DetailOptions = Pick<IAutoMoviePartUse, "detail">;

interface ISpecimen {
  readonly create: (options: DetailOptions) => IAutoMovieModelDeclaration | IAutoMoviePartUse;
  readonly state?: IArchetypeCase.IBase["state"];
}

/**
 * Pair the same specimen, seed and pose at both levels of detail.
 *
 * Only public two-layer templates supply specimens; the retired legacy model
 * declarations are no longer consulted.
 */
export function archetypeCaptureDetails(
  _families: Readonly<Record<string, IArchetypeFamily>> = {},
): Readonly<Record<string, ISpecimen>> {
  const withSeed = (
    part: Parameters<typeof AutoMovieArchetypePart.use>[0],
    options: DetailOptions,
    seed?: number,
  ): IAutoMoviePartUse =>
    AutoMovieArchetypePart.use(part, seed === undefined ? { ...options } : { ...options, seed });

  const horse = { withersHeight: 1.72, girth: 2.04, massKg: 640, saddleBehind: 0.45 };
  const tack = (kind: keyof typeof EQUID_INPUTS.equipment): ISpecimen => ({
    create: (options) => withSeed(
      AutoMovieArchetypeEquid.part({ ...horse, tack: EQUID_INPUTS.equipment[kind] }),
      options,
    ),
  });

  return {
    ...landCaptureDetails({}),
    ...fittingCaptureDetails(),
    AutoMovieArchetypePackLoad: {
      create: (options) => withSeed(
        AutoMovieArchetypePackLoad.part({
          length: 0.5, height: 0.3, thickness: 0.2, leftKg: 30, rightKg: 30,
        }),
        options,
      ),
    },
    "AutoMovieArchetypeDog-collar": {
      create: (options) => withSeed(
        AutoMovieArchetypeDog.part({
          massKg: 23,
          collar: { width: 0.03, thickness: 0.005, leadLength: 1.2, leadRadius: 0.005 },
        }),
        options,
      ),
    },
    "AutoMovieArchetypeOx-loaded": {
      create: (options) => {
        const hook = { radius: 0.01, opening: 0.06, depth: 0.08 };
        return withSeed(
          AutoMovieArchetypeOx.part({
            massKg: 450,
            equipment: {
              yoke: { width: 0.8, radius: 0.04, neckAt: 0.3, clearance: 0.01, hook },
              pack: { length: 0.5, width: 0.3, thickness: 0.06, railRadius: 0.02, clearance: 0.005, hook },
            },
          }),
          options,
        );
      },
    },
    "AutoMovieArchetypeEquid-double": tack("double"),
    "AutoMovieArchetypeEquid-sidesaddle": tack("sidesaddle"),
    "AutoMovieArchetypeEquid-surcingle": tack("surcingle"),
    "AutoMovieArchetypeEquid-harness": tack("harness"),
  };
}
