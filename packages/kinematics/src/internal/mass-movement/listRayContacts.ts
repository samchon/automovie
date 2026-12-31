import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";

/**
 * Tell contacts that slide or roll freely as contacts without friction that give the same forces.
 *
 * Friction in motion grows with what presses, so the force of a sliding corner keeps one direction, and a corner
 * that pushes along that direction alone gives just the same. A free wheel gives nothing along its way, which leaves
 * of its friction cone the part between two directions, and two such corners at one place give all of it. A greatest
 * or stated force counts along the normal, so along the direction of sliding it is told by so much greater.
 *
 * One that pulls as well moves its cone, and an axle that bounds a size stays a limit. Both stay as they are.
 */
export function listRayContacts(
  contacts: readonly Contact[],
): readonly Contact[] {
  if (!contacts.some(({ slides, passes }) => slides || passes)) return contacts;
  return contacts.flatMap((contact): readonly Contact[] => {
    const { slides, passes, ...held } = contact;
    const { normal, friction, pull, most, force, share } = held;
    if (!normal || pull) return [contact];
    /** The contact that pushes along one direction, which leans from the normal by a coefficient of friction. */
    const push = (aside: IAutoMovieVector3, rough: number): Contact => {
      const longer: number = AutoMovieGeometryMath.hypot(1, rough);
      return {
        ...held,
        normal: AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.addScaled(normal, aside, rough), 1 / longer),
        friction: 0,
        most: most === null ? null : most * longer,
        force: force === null ? null : force * longer,
      };
    };
    if (slides) return [push(slides.against, slides.friction)];
    if (
      !passes || passes.least !== 0 || passes.most !== 0 || friction === null || friction === Infinity ||
      most !== null || force !== null || share !== null
    )
      return [contact];
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(normal, passes.along);
    return friction === 0 ? [{ ...held }] : [push(across, friction), push(across, -friction)];
  });
}

type Contact = AutoMovieKinematicsMassSupport.IContact;
