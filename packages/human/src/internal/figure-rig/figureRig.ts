import type { IAutoMovieModelProducts, IAutoMovieRigJoint, IAutoMovieRigLink, IAutoMovieRigSite } from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import { FIGURE_SIDES } from "./FIGURE_SIDES";
import type { IHumanFigure } from "./IHumanFigure";
import { eyeSite } from "./eyeSite";
import { figureCouplings } from "./figureCouplings";
import { figureEnds } from "./figureEnds";
import { figureJoints } from "./figureJoints";
import { figureLinks } from "./figureLinks";
import { figureMirror } from "./figureMirror";
import { figureShares } from "./figureShares";
import { footSites } from "./footSites";
import { handSites } from "./handSites";

/**
 * Write the rig of a person: the rigid parts of the polygon figure, the clinical ranges
 * of their joints and the surfaces that touch.
 *
 * Nobody measured a comfort, a speed or a stiffness of these joints, so none is stated,
 * and the shoulder girdle has no part of its own.
 */
export function figureRig(id: string, figure: IHumanFigure): IAutoMovieModelProducts["rig"] {
  const { ENDS, SKIN } = AutoMovieHumanRigIds;
  const links: readonly IAutoMovieRigLink[] = figureLinks(figure);
  const joints: readonly IAutoMovieRigJoint[] = figureJoints(figure);
  const sites: readonly IAutoMovieRigSite[] = [
    ...FIGURE_SIDES.flatMap((side) => [...handSites(figure, side), ...footSites(figure.solids, side)]),
    ...eyeSite(figure),
  ];
  const ends = figureEnds(joints, sites);
  return {
    type: "rig", id, links, joints, sites, ends,
    couplings: figureCouplings(links),
    shares: figureShares(),
    carriers: [{ link: "hips", ends: [ENDS.leftHeel, ENDS.leftToes, ENDS.rightHeel, ENDS.rightToes] }],
    symmetries: [figureMirror([links, joints, sites, ends].flatMap((parts) => parts.map((part) => part.id)))],
    materials: [{ id: SKIN, friction: 0.7 }],
  };
}
