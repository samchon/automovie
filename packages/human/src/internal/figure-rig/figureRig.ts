import type {
  IAutoMovieModelProducts,
  IAutoMovieRigChannel,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigSite,
} from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import { AutoMovieHumanSounds } from "../../skeleton/rig/AutoMovieHumanSounds";
import { activateHumanCalves } from "../muscle-bellies/activateHumanCalves";
import { FIGURE_SIDES } from "./FIGURE_SIDES";
import type { IFigureGirdle } from "./IFigureGirdle";
import type { IHumanFigure } from "./IHumanFigure";
import type { PreparedFigureTurns } from "./PreparedFigureTurns";
import { SKIN_PRESSED } from "./SKIN_PRESSED";
import { chestChannel } from "./chestChannel";
import { eyeSite } from "./eyeSite";
import { figureChannels } from "./figureChannels";
import { figureCouplings } from "./figureCouplings";
import { figureEyes } from "./figureEyes";
import { figureGirdle } from "./figureGirdle";
import { figureJaw } from "./figureJaw";
import { figureJoints } from "./figureJoints";
import { figureLandmarks } from "./figureLandmarks";
import { figureLinks } from "./figureLinks";
import { figureMirror } from "./figureMirror";
import { figurePart } from "./figurePart";
import { figureRest } from "./figureRest";
import { figureShares } from "./figureShares";
import { footSites } from "./footSites";
import { handSites } from "./handSites";
import { hullPoints } from "./hullPoints";
import { regionSites } from "./regionSites";
import type { shoulderBorder } from "./shoulderBorder";

/**
 * Write the rig of a person: the rigid parts of the polygon figure, the clinical ranges
 * of their joints, the shoulder girdles, the eyes, the jaw, the weights of the drawn face,
 * the give of the breastbone, the mouths of speech, the surfaces that touch and what the
 * arms keep from the trunk.
 *
 * Nobody measured a comfort, a speed or a stiffness of these joints, so none is stated.
 */
export function figureRig(
  id: string,
  figure: IHumanFigure,
  readBorder: typeof shoulderBorder,
): IAutoMovieModelProducts["rig"] {
  const { ENDS, SKIN } = AutoMovieHumanRigIds;
  const eyes = figureEyes(figure);
  const jaw = figureJaw(figure);
  const girdles: readonly IFigureGirdle[] = FIGURE_SIDES.flatMap(
    (side) => figureGirdle(figure, side) ?? [],
  );
  const links: readonly IAutoMovieRigLink[] = [
    ...figureLinks(figure),
    ...girdles.map(({ link }) => link),
    ...eyes.links,
    ...jaw.links,
  ];
  const prepared: PreparedFigureTurns = new Map();
  const joints: readonly IAutoMovieRigJoint[] = [
    ...figureJoints(figure, girdles, prepared, readBorder),
    ...eyes.joints,
    ...jaw.joints,
  ];
  const own: readonly IAutoMovieRigSite[] = [
    ...FIGURE_SIDES.flatMap((side) => [...handSites(figure, side), ...footSites(figure.solids, side)]),
    ...eyeSite(figure),
  ];
  const sites: readonly IAutoMovieRigSite[] = [
    ...own,
    ...regionSites(figure, new Set(own.map((site) => site.id))),
  ];
  const { ends, relations }: ReturnType<typeof figureRest> = figureRest(figure, joints, sites);
  const channels: readonly IAutoMovieRigChannel[] = [
    ...figureChannels(eyes.joints.length > 0),
    ...activateHumanCalves.channels,
    chestChannel(hullPoints(figurePart(figure.solids, "chest")).map(({ z }) => z)),
  ];
  return {
    type: "rig",
    id,
    links,
    joints,
    sites,
    ends,
    channels,
    couplings: [
      ...figureCouplings(links, figure.limits, prepared),
      ...girdles.flatMap(({ coupling, whole }) => [coupling, whole]),
      ...jaw.couplings,
    ],
    shares: figureShares(figure),
    relations,
    carriers: [
      {
        link: "hips",
        ends: [ENDS.leftHeel, ENDS.leftToes, ENDS.rightHeel, ENDS.rightToes],
      },
    ],
    symmetries: [
      figureMirror(
        [links, joints, sites, ends].flatMap((parts) =>
          parts.map((part) => part.id),
        ),
        channels.map((channel) => channel.id),
      ),
    ],
    materials: [{ id: SKIN, friction: SKIN_FRICTION, pressed: SKIN_PRESSED }],
    landmarks: figureLandmarks(figure),
    sounds: Object.entries(AutoMovieHumanSounds).map(([id, values]) => ({
      id,
      values,
    })),
  };
}

/**
 * Coefficient of friction of the ridged skin of palms and soles on another matter.
 *
 * It is the mean of the palm over aluminium, nylon, silicone, a cotton sock and Pelite, with
 * a deviation of 0.22 and single values from 0.24 to 1.26 over all sites. Ten adults had a
 * ring turned on their clean, untreated skin, so it holds for a surface that slides. The
 * study measured no sole, which is assumed to be like the palm.
 *
 * @reference Zhang and Mak, "In vivo friction properties of human skin", Prosthetics and
 *   Orthotics International 23(2), 1999, 135-141.
 */
const SKIN_FRICTION: number = 0.62;
