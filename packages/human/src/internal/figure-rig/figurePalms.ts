import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieHumanoidSurfaces, IAutoMovieSkeleton } from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import type { IHumanoidSurfaceSegment } from "../humanoid-surfaces/IHumanoidSurfaceSegment";
import { resolveHumanoidSurfaces } from "../humanoid-surfaces/resolveHumanoidSurfaces";
import { humanFinding } from "../model/humanFinding";
import type { IFigurePalms } from "./IFigurePalms";
import type { IHumanFigure } from "./IHumanFigure";

/**
 * Read the palms from the surfaces that every reader of a body shares.
 *
 * All surfaces are resolved at once, so a body of unusual proportions can lose them
 * together. The rig then finds the palm on the solids of the hand, which a warning tells.
 */
export function figurePalms(skeleton: IAutoMovieSkeleton, solids: IHumanFigure["solids"]): IFigurePalms {
  const segments: readonly IHumanoidSurfaceSegment[] = solids.map(({ carrier, shapes }) => ({
    bone: carrier.bone, neutral: { position: carrier.origin, rotation: AutoMovieGeometryQuaternion.identity() }, shapes,
  }));
  try {
    const { regions }: IAutoMovieHumanoidSurfaces.ISurfaces = resolveHumanoidSurfaces(skeleton, { segments });
    return { regions: { left: regions.palmLeft, right: regions.palmRight }, warnings: [] };
  } catch (error) {
    const { SITES } = AutoMovieHumanRigIds;
    return {
      regions: null,
      warnings: [{
        ...humanFinding(
          "human.rig", "unsupported", [], "a body on which every shared surface can be found",
          `Each palm is the face on which the hand rests on a flat board. ${error instanceof Error ? error.message : "The surfaces failed"}.`,
          `${SITES.leftPalm}, ${SITES.rightPalm}`,
        ),
        severity: "warning",
      }],
    };
  }
}
