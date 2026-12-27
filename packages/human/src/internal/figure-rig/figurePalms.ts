import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import { HUMANOID_REST_FRAMES } from "../humanoid-rom/HUMANOID_REST_FRAMES";
import type { IHumanoidSurfaceSegment } from "../humanoid-surfaces/IHumanoidSurfaceSegment";
import { resolveHumanoidSurfaces } from "../humanoid-surfaces/resolveHumanoidSurfaces";
import { humanFinding } from "../model/humanFinding";
import { FIGURE_REGIONS } from "./FIGURE_REGIONS";
import type { IFigurePalms } from "./IFigurePalms";
import type { IHumanFigure } from "./IHumanFigure";

/**
 * Read the palms and all other regions from the surfaces that every reader of a body shares.
 *
 * Each independent ray reports its own missing site. When the profile itself
 * cannot supply the shared frames, the rig finds each palm on the hand solids.
 */
export function figurePalms(
  { joints, axes, solids }: Pick<IHumanFigure, "joints" | "axes" | "solids">,
): IFigurePalms {
  // The first joint that a bone carries is where the bone turns. All bones stand upright in the T-pose.
  const rest: Map<string, IAutoMovieRigidTransform> = new Map();
  for (const { carrier, position: [x, y, z] } of joints)
    if (!rest.has(carrier))
      rest.set(carrier, { position: { x, y, z }, rotation: AutoMovieGeometryQuaternion.identity() });
  const closing: ReadonlyMap<string, IAutoMovieVector3> = new Map(
    [...axes].map(([bone, { flexion }]) => [
      bone,
      AutoMovieGeometryVector3.scale(
        flexion,
        HUMANOID_REST_FRAMES[bone]?.flexion?.sign ?? 1,
      ),
    ]),
  );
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
    const warnings: IFigurePalms["warnings"][number][] = [];
    const regions = resolveHumanoidSurfaces(
      rest,
      { segments, closing },
      segments.length
        ? (region, error) => {
            const site = FIGURE_REGIONS[region]!;
            if (OWN.test(site)) return;
            const cause: string = error instanceof Error
              ? error.message
              : "The ray failed.";
            const reason: string = region.startsWith("palm")
              ? `The palm uses the resting face of its own hand. ${cause}`
              : `No surface for ${site}. ${cause}`;
            warnings.push(warning([site], reason));
          }
        : undefined,
    );
    return { regions, warnings };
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
