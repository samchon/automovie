import type {
  IAutoMovieGarmentControl,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { cutNear } from "./cutNear";
import { cutPlace } from "./cutPlace";
import { placeGarmentParticles } from "./placeGarmentParticles";
import { sewPanels } from "./sewPanels";

/**
 * Sew a cut garment again at a larger spacing.
 *
 * The cut keeps the stitch lines as they were drafted, so its corners, notches, folds,
 * overlays, closures and sites are those of the garment, and both sides of a seam get
 * the same stations again. Refuse a mesh that is no coarser or that loses an opening.
 */
export function coarsenGarment(
  cut: IAutoMovieGarmentCut,
  spacing: number,
): IAutoMovieResult<IAutoMovieGarmentControl, IAutoMovieGeometryError, null> {
  const full: IAutoMovieGarmentTopology | null = cut.topology;
  if (!full || cut.density === null)
    return refuseGeometry("mesh", "A flat pattern has no sewn cloth to coarsen.", { path: "cut.topology" });
  let topology: IAutoMovieGarmentTopology;
  try {
    const panels: IAutoMovieGarmentPanel[] = cut.pattern.panels.map(
      ({ spacing: _, ...panel }) => panel,
    );
    const near: number = cutNear(panels);
    const sewn = sewPanels()(
      panels,
      cut.seams,
      cut.overlays,
      cut.folds,
      cut.closures,
      full.finishes ?? [],
      cut.density,
      spacing,
      near,
    ).topology!;
    const sites = cut.sites.map((site) => cutPlace(site, sewn, panels, near));
    topology = { ...sewn, ...(sites.length && { sites }) };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return refuseGeometry("mesh", error.message, {
      path: "spacing",
      value: spacing,
    });
  }
  if (topology.masses.length >= full.masses.length)
    return refuseGeometry("mesh", "The spacing leaves as many particles as the garment has.", { path: "spacing", value: spacing });
  const order = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;
  const names = ({ rims }: IAutoMovieGarmentTopology): string[] =>
    rims.map((rim) => JSON.stringify([...new Set(rim.names)].sort(order))).sort(order);
  const [kept, before] = [names(topology), names(full)];
  if (kept.length !== before.length || kept.some((name, i) => name !== before[i]) ||
    topology.rims.some(({ particles }) => particles.length < AROUND))
    return refuseGeometry("mesh", "The spacing closes or joins an opening of the garment.", { path: "spacing", value: spacing });
  try {
    return {
      success: true,
      value: { spacing, topology, ...placeGarmentParticles(full, topology) },
    };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return refuseGeometry("mesh", error.message, { path: "spacing", value: spacing });
  }
}

/** Fewest particles around an opening. Two lie on one line and leave no opening. */
const AROUND: number = 3;
