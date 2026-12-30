import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

/**
 * A limp strip that hangs down along -Y from its socket at the origin, as equal
 * lengths on hinges across it.
 */
export function declareFootballFlag(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeFootballFlag.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...SPORT_COLORS.footballFlag, ...params.colors };
  const count = {
    name: "lengths", value: params.lengths ?? 5, least: 1,
    reason: "A flag hangs in one length at least.",
  };
  const thickness = quantity<Dimension>("thickness");
  const height = scaled(quotient<Dimension>(1, quantity<Dimension>("lengths")), quantity<Dimension>("length"));
  const fold = quantity<Dimension>("fold");
  const part = "strip{strip}";
  const previous = "strip{strip.previous}";
  const grip = (y: "max" | "center") => touching([{
    id: "grip", symmetry: "half",
    at: { part, align: { y } },
    aperture: thickness,
    length: height,
  }]);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "footballFlag",
    name: "football flag",
    draw,
    parts: [],
    sites: touching([{ id: "mount", at: { part: null } }]),
    groups: [
      {
        index: "strip", first: 1, count,
        each: {
          parts: [{
            id: part,
            color: colors.flag,
            shape: { type: "box", width: quantity<Dimension>("width"), height, depth: thickness },
          }],
        },
        atFirst: {
          connections: [{ parent: { part: null }, child: { part, align: { y: "max" } } }],
        },
        afterFirst: {
          connections: [{
            parent: { part: previous, align: { y: "min" } },
            child: { part, align: { y: "max" } },
          }],
          joints: [{
            id: "fold{strip.previous}",
            kind: "hinge",
            at: {
              part: previous,
              align: { y: "min" },
              facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
            },
            travel: fold,
            reverse: fold,
            carries: [part],
          }],
        },
        atMiddle: { sites: grip("center") },
        atLast: { sites: touching([{ id: "tip", at: { part, align: { y: "min" } } }]) },
      },
      // In an even row, the next strip starts on the centre fold.
      { index: "strip", first: 1, count, extra: 1, atMiddle: { sites: grip("max") } },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "fabric" },
  };
}
type Dimension = AutoMovieArchetypeFootballFlag.Dimension;
type Affordance = AutoMovieArchetypeFootballFlag.Affordance;
