import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieSkeleton } from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";
import type { IHumanoidSurfaceSegment } from "../humanoid-surfaces/IHumanoidSurfaceSegment";
import { resolveHumanoidSurfaces } from "../humanoid-surfaces/resolveHumanoidSurfaces";
import { humanFinding } from "../model/humanFinding";
import { FIGURE_REGIONS } from "./FIGURE_REGIONS";
import type { IFigurePalms } from "./IFigurePalms";
import type { IHumanFigure } from "./IHumanFigure";

/**
 * Read the palms and all other regions from the surfaces that every reader of a body shares.
 *
 * All surfaces are resolved at once, so a body of unusual proportions can lose them
 * together. The rig then finds the palm on the solids of the hand and has no site for a
 * region beside those of hands, feet and eyes. A warning tells each.
 */
export function figurePalms(
  skeleton: IAutoMovieSkeleton,
  solids: IHumanFigure["solids"],
): IFigurePalms {
  const segments: readonly IHumanoidSurfaceSegment[] = solids.map(
    ({ carrier, shapes }) => ({
      bone: carrier.bone,
      neutral: {
        position: carrier.origin,
        rotation: AutoMovieGeometryQuaternion.identity(),
      },
      shapes,
    }),
  );
  try {
    const { regions }: IAutoMovieHumanSurfaces.ISurfaces = resolveHumanoidSurfaces(
      skeleton,
      { segments },
    );
    return { regions, warnings: [] };
  } catch (error) {
    const { SITES } = AutoMovieHumanRigIds;
    const cause: string = `${error instanceof Error ? error.message : "The surfaces failed"}.`;
    const palms: readonly string[] = [SITES.leftPalm, SITES.rightPalm];
    const missing: readonly string[] = Object.values(FIGURE_REGIONS).filter(
      (id) => !palms.includes(id) && !OWN.test(id),
    );
    return {
      regions: null,
      warnings: [
        warning(
          palms,
          `Each palm is the face on which the hand rests on a flat board. ${cause}`,
        ),
        warning(
          missing,
          `The figure has none of these sites, so nothing can touch it there by name. ${cause}`,
        ),
      ],
    };
  }
}

/** Regions that the figure finds on its own solids: the soles, the heels and the tips of the digits. */
const OWN: RegExp = /(Sole|Heel|Tip)$/u;

function warning(
  sites: readonly string[],
  reason: string,
): IFigurePalms["warnings"][number] {
  return {
    ...humanFinding("human.rig", "unsupported", [], "a body on which every shared surface can be found", reason, sites.join(", ")),
    severity: "warning",
  };
}
