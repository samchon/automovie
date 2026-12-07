import type { AutoMovieDrawingRole } from "@automovie/interface";

import { DRAWING_ROLES } from "../internal/drawing-linework/DRAWING_ROLES";

/**
 * Every drawing line role, in the order lines are sorted and pens are checked.
 *
 * Cut first and hidden last is the drafting precedence from the heaviest pen to
 * the lightest, so a sorted sheet lists what the plane passes through before
 * what lies beyond it.
 */
export const AutoMovieEngineDrawingRoles: readonly AutoMovieDrawingRole[] = DRAWING_ROLES;
