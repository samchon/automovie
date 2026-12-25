import type {
  IAutoMovieBuiltSpace,
  IAutoMovieConstraintValidation,
  IAutoMovieFluidDomain,
  IAutoMoviePlantingArrangement,
  IAutoMoviePlantingCluster,
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingFooting,
  IAutoMoviePlantingInstallation,
  IAutoMoviePlantingIrrigation,
  IAutoMoviePlantingPlacement,
  IAutoMoviePlantingSupport,
  IAutoMovieSoftBounds,
  IAutoMovieValidatePlantingInstallations,
  IAutoMovieVector3,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { builtSpaceStatesVolume } from "../built-space-volume/builtSpaceStatesVolume";
import { prepareEnvironmentContainsPoint } from "../built-space-volume/prepareEnvironmentContainsPoint";
import { arrangePlantingCluster } from "../planting-arrangement/arrangePlantingCluster";
import { plantMisfits } from "../plant-footing/plantMisfits";
import { slopeAngle } from "../plant-footing/slopeAngle";
import { growPlant } from "../planting-growth/growPlant";
import { arrangesPlanting } from "./arrangesPlanting";
import { growsPlanting } from "./growsPlanting";
import { prepareCorners } from "./prepareCorners";
import { prepareFreeSurfaceAt } from "./prepareFreeSurfaceAt";
import { repath } from "./repath";
import { validatePlantingCluster } from "./validatePlantingCluster";
import { validatePlantingDomain } from "./validatePlantingDomain";

/**
 * Join planting recipes, clusters and installation references, then inspect
 * member canopy bounds in authored rooms, and the slope and the water at each foot
 * against what its recipe states.
 */
export function validatePlantingInstallations(
  props: IAutoMovieValidatePlantingInstallations.IProps,
): IAutoMovieConstraintValidation {
  const { environment, installations, clusters, domains }: typeof props = props;
  const out: IAutoMovieViolationCollector = new AutoMovieGeometryViolationCollector();
  const root: string = "$input";

  const recipes = new Map<string, IAutoMoviePlantingDomain | null>();
  const groups = new Map<string, IAutoMoviePlantingCluster | null>();
  const ids = new Set<string>();
  const placements = new Map<string, string>();
  const arrangements = new Map<string, IAutoMoviePlantingArrangement>();
  const canopies = new Map<string, IAutoMovieSoftBounds | null>();

  domains.forEach((domain: IAutoMoviePlantingDomain, index: number): void => {
    if (recipes.has(domain.id))
      out.push(
        "type",
        `${root}.domains[${index}].id`,
        `planting recipe id "${domain.id}" is duplicated`,
        domain.id,
      );

    const validation = validatePlantingDomain({ domain });
    recipes.set(domain.id, growsPlanting(validation) ? domain : null);
    repath(out, `${root}.domains[${index}]`, validation);
  });

  clusters.forEach(
    (cluster: IAutoMoviePlantingCluster, index: number): void => {
      const path: string = `${root}.clusters[${index}]`;
      if (groups.has(cluster.id))
        out.push(
          "type",
          `${path}.id`,
          `planting cluster id "${cluster.id}" is duplicated`,
          cluster.id,
        );

      const validation = validatePlantingCluster({ cluster });
      groups.set(cluster.id, arrangesPlanting(validation) ? cluster : null);
      repath(out, path, validation);
      if (!recipes.has(cluster.domain))
        out.push(
          "type",
          `${path}.domain`,
          `planting recipe "${cluster.domain}" was not supplied with this binding`,
          cluster.domain,
        );
    },
  );

  if (installations.length === 0) return out.toValidation();
  const spaces = new Map(environment.spaces.map((space) => [space.id, space]));
  const surfaces = new Set(
    environment.spaces.flatMap(({ surfaces = [] }) => surfaces),
  );
  const elements = new Set(environment.elements.map((element) => element.id));
  const boundaries = new Set(
    environment.boundaries.map((boundary) => boundary.id),
  );
  const fluids = new Map(props.fluidDomains?.map((fluid) => [fluid.id, fluid]));
  const containment = new Map<string, (point: IAutoMovieVector3) => boolean>();
  const levels = new Map<string, (point: IAutoMovieVector3) => number | null>();

  installations.forEach(
    (installation: IAutoMoviePlantingInstallation, index: number): void => {
      const path: string = `${root}.installations[${index}]`;
      if (ids.has(installation.id))
        out.push(
          "type",
          `${path}.id`,
          `planting installation id "${installation.id}" is duplicated`,
          installation.id,
        );

      ids.add(installation.id);

      if (installation.environment !== environment.id)
        out.push(
          "type",
          `${path}.environment`,
          `planting installation must cite its owning built environment "${environment.id}"`,
          installation.environment,
        );

      const space: IAutoMovieBuiltSpace | undefined = spaces.get(installation.space);
      if (space === undefined)
        out.push(
          "type",
          `${path}.space`,
          `logical space "${installation.space}" does not resolve in built environment "${environment.id}"`,
          installation.space,
        );

      const support: IAutoMoviePlantingSupport = installation.support;
      if (support.kind === "surface" && !surfaces.has(support.surface))
        out.push(
          "type",
          `${path}.support.surface`,
          `support patch "${support.surface}" does not resolve in built environment "${environment.id}"`,
          support.surface,
        );
      if (support.kind === "element" && !elements.has(support.element))
        out.push(
          "type",
          `${path}.support.element`,
          `support element "${support.element}" does not resolve in built environment "${environment.id}"`,
          support.element,
        );
      if (support.kind === "boundary" && !boundaries.has(support.boundary))
        out.push(
          "type",
          `${path}.support.boundary`,
          `support boundary "${support.boundary}" does not resolve in built environment "${environment.id}"`,
          support.boundary,
        );

      const irrigation: IAutoMoviePlantingIrrigation | null =
        installation.irrigation;
      if (irrigation !== null) {
        if (!elements.has(irrigation.port))
          out.push(
            "type",
            `${path}.irrigation.port`,
            `irrigation port "${irrigation.port}" does not resolve in built environment "${environment.id}"`,
            irrigation.port,
          );
        if (irrigation.demandLitresPerDay <= 0)
          out.push(
            "range",
            `${path}.irrigation.demandLitresPerDay`,
            "irrigation demand must be strictly positive",
            irrigation.demandLitresPerDay,
          );
      }
      const submerged: string | null =
        irrigation === null ? null : irrigation.fluidDomain;
      const water: IAutoMovieFluidDomain | undefined =
        submerged === null ? undefined : fluids.get(submerged);
      if (submerged !== null && water === undefined)
        out.push(
          "type",
          `${path}.irrigation.fluidDomain`,
          `fluid domain "${submerged}" was not supplied with this binding`,
          submerged,
        );

      // A cluster is a world-space arrangement, so a second installation placing
      // it does not put a second bed anywhere: it draws the same members twice,
      // at the same coordinates, and charges a render budget for both.
      const placedBy: string | undefined = placements.get(installation.cluster);
      if (placedBy !== undefined)
        out.push(
          "type",
          `${path}.cluster`,
          `planting cluster "${installation.cluster}" is already placed by installation "${placedBy}"`,
          installation.cluster,
        );
      else placements.set(installation.cluster, installation.id);

      const cluster = groups.get(installation.cluster);
      if (cluster === undefined) {
        out.push(
          "type",
          `${path}.cluster`,
          `planting cluster "${installation.cluster}" was not supplied with this binding`,
          installation.cluster,
        );
        return;
      }
      if (cluster === null) return;
      let arrangement = arrangements.get(cluster.id);
      if (arrangement === undefined) {
        arrangement = arrangePlantingCluster(cluster);
        arrangements.set(cluster.id, arrangement);
      }
      // The canopy is checked, not only the rooting point. A bed whose members
      // all stand inside the room while their crowns grow through its wall is
      // exactly the collision this binding exists to catch, and testing one point
      // per member would report it clean. The recipe is derived once and its
      // corner box is carried through each member's own transform.
      let contains = containment.get(installation.space);
      if (
        contains === undefined && space !== undefined && builtSpaceStatesVolume(space)
      ) {
        contains = prepareEnvironmentContainsPoint(environment, installation.space);
        containment.set(installation.space, contains);
      }
      let freeSurfaceAt = water === undefined ? undefined : levels.get(water.id);
      if (water !== undefined && freeSurfaceAt === undefined) {
        freeSurfaceAt = prepareFreeSurfaceAt(water);
        levels.set(water.id, freeSurfaceAt);
      }
      const footing: IAutoMoviePlantingFooting = recipes.get(cluster.domain)?.footing ?? {};
      if (footing.slope !== undefined) {
        const { normal } = support;
        if (normal === undefined || (normal.x === 0 && normal.y === 0 && normal.z === 0))
          out.push(
            "type",
            `${path}.support.normal`,
            `recipe "${cluster.domain}" states the slope that it stands on, and the support states no normal`,
            normal,
          );
        else
          for (const { reason, measured, excess } of plantMisfits(footing, { slope: slopeAngle(normal), depth: null, size: 1 }))
            out.push("range", `${path}.support.normal`, `recipe "${cluster.domain}" ${reason}`, measured, excess);
      }
      const wet: boolean = footing.depth !== undefined;
      if (contains === undefined && freeSurfaceAt === undefined && !wet) return;
      let canopy = canopies.get(cluster.domain);
      if (contains !== undefined && canopy === undefined) {
        const recipe = recipes.get(cluster.domain);
        canopy = recipe ? growPlant(recipe).bounds : null;
        canopies.set(cluster.domain, canopy);
      }
      const corners: (
        placement: IAutoMoviePlantingPlacement,
      ) => IAutoMovieVector3[] = prepareCorners(canopy ?? null);
      for (const placement of arrangement.placements) {
        const outside: IAutoMovieVector3 | undefined =
          contains !== undefined
            ? [placement.translation, ...corners(placement)].find(
                (point: IAutoMovieVector3): boolean =>
                  !contains(point),
              )
            : undefined;
        if (outside !== undefined) {
          out.push(
            "type",
            `${path}.cluster`,
            `member "${placement.id}" reaches outside space "${installation.space}"`,
            outside,
          );
          break;
        }
        // A cited domain that was not supplied is told above, and its depth is not known.
        if (submerged !== null && water === undefined) continue;
        const level: number | null = freeSurfaceAt?.(placement.translation) ?? null;
        const [misfit] = plantMisfits(footing, {
          slope: null,
          depth: level === null ? 0 : Math.max(0, level - placement.translation.y),
          size: placement.scale.y,
        });
        if (misfit !== undefined) {
          out.push(
            "range",
            `${path}.cluster`,
            `member "${placement.id}" ${misfit.reason}`,
            misfit.measured,
            misfit.excess,
          );
          break;
        }
        // A stated depth has judged the water already.
        if (water === undefined || wet) continue;
        if (level === null) {
          out.push(
            "type",
            `${path}.irrigation.fluidDomain`,
            `fluid domain "${water.id}" states no free surface under member "${placement.id}"`,
            placement.translation,
          );
          break;
        }
        if (placement.translation.y > level) {
          out.push(
            "range",
            `${path}.irrigation.fluidDomain`,
            `member "${placement.id}" is rooted above the free surface of "${water.id}" at ${level}`,
            placement.translation.y,
            placement.translation.y - level,
          );
          break;
        }
      }
    },
  );

  return out.toValidation();
}
