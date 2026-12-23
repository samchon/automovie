import type { IHumanCondyleLaw } from "./IHumanCondyleLaw";

/**
 * The condyles of an adult mandible and their paths, population means.
 *
 * ESTIMATE: the path levels out evenly between the last measured point, 5 mm,
 * and the end of a full protrusion, about 11 mm. The sources measure the angle
 * against each patient's own horizontal reference; the figure's forward
 * direction stands for it.
 *
 * @reference Mehl et al. 2025, doi:10.1007/s00784-025-06619-4: near a full
 *   opening the centre of rotation stands 32.4 mm below and 0.2 mm behind the
 *   condyle.
 * @reference Hernandez et al. 2010, doi:10.1179/crn.2010.008, 45 adults: the
 *   path's angle is 48.8 degrees at 3 mm and 48.2 at 5 mm, the Bennett angle 7.7
 *   and 7.9.
 * @reference University of Maryland, Baltimore, thesis
 *   d681a052-e3a1-42c7-8f48-ac88e8151213, computed tomography of 434 adults: the
 *   condyles stand 100.9 mm apart.
 */
export const HUMAN_CONDYLE_LAW: IHumanCondyleLaw = {
  centre: [0.2, 32.4],
  width: 100.9,
  slope: 48.5,
  straight: 5,
  end: 11,
  inward: 7.8,
};
