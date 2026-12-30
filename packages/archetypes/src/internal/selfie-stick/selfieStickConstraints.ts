import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";

/** The tube groups and the fit rules use the same admitted count. */
export function selfieStickConstraints(tubes: number, checkOverlap: boolean) {
  const moving = difference<never>(tubes, 1);
  const count = {
    name: "tubes", value: tubes, least: 2, most: MOST_COPIES, reason: "A tube slides in a fixed tube.",
  };
  const constraints: readonly IAutoMovieModelConstraint<AutoMovieArchetypeSelfieStick.Dimension>[] = [
    ...(checkOverlap ? [{
      requires: [count],
      terms: { sectionLength: moving, overlap: scaled<never>(-1, moving), extension: -1 },
      minimum: 0,
      reason: "Each drawn tube keeps its overlap in the one before it.",
    }] : []),
    {
      terms: { gripDiameter: 1, shaftDiameter: -1, tubePlay: -2, tubeWall: -2 },
      minimum: 0,
      reason: "The tubes slide inside the grip.",
    },
    {
      requires: [count],
      terms: { shaftDiameter: 0.5, tubeWall: scaled<never>(-1, moving), tubePlay: scaled<never>(-1, moving) },
      minimum: 0,
      open: "minimum",
      reason: "The innermost tube has a thickness.",
    },
    {
      terms: { sectionLength: 1, gripFloor: 1, gripLength: -1 },
      minimum: 0,
      reason: "The tubes stand out of the grip.",
    },
    {
      terms: { buttonHeight: 1, buttonTravel: -1 },
      minimum: 0,
      reason: "The pressed button stays proud of the grip.",
    },
    {
      terms: { jawThickness: 1, headSeat: -1 },
      minimum: 0,
      reason: "The head ends inside the lower jaw.",
    },
    {
      terms: { strapRadius: 1, strapThickness: -0.5 },
      minimum: 0,
      reason: "The strap leaves room for a wrist.",
    },
  ];
  return { count, moving, constraints };
}
