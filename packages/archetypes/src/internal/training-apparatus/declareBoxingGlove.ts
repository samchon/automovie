import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { TRAINING_COLORS } from "./TRAINING_COLORS";

type Dimension = AutoMovieArchetypeBoxingGlove.Dimension;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = IAutoMovieModelDeclaration.INode<IAutoMovieModelPoint, Dimension>;

/** The corners of a section in order: which way each lies, and the side it is cut back along. */
const CORNERS = [
  { x: 1, y: 1, cut: "y" },
  { x: 1, y: 1, cut: "x" },
  { x: -1, y: 1, cut: "x" },
  { x: -1, y: 1, cut: "y" },
  { x: -1, y: -1, cut: "y" },
  { x: -1, y: -1, cut: "x" },
  { x: 1, y: -1, cut: "x" },
  { x: 1, y: -1, cut: "y" },
] as const;

/**
 * A glove lying on its palm, the fist toward `+Z` and the cuff back along
 * `-Z`, the thumb along the inner side of the fist.
 */
export function declareBoxingGlove(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeBoxingGlove.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBoxingGlove.Affordance, Dimension> {
  const colors = { ...TRAINING_COLORS.boxingGlove, ...params.colors };
  const length = quantity<Dimension>("length");
  const height = quantity<Dimension>("height");
  const width = quantity<Dimension>("width");
  const cuff = quantity<Dimension>("cuff");
  const share = quantity<Dimension>("cuffShare");
  const knuckles = quantity<Dimension>("knuckles");
  /** From the fist's middle to either end of its full section. */
  const full: Length = {
    operator: "*",
    left: difference(0.5, quantity<Dimension>("swell")),
    right: length,
  };
  const thumb = scaled(0.5, quantity<Dimension>("thumb"));
  // Its round ends lie within its length.
  const straight = difference(
    quantity<Dimension>("thumbLength"),
    quantity<Dimension>("thumb"),
  );
  const along = { x: 1, y: 0, z: 0 };
  const padding = params.squeeze === undefined
    ? {}
    : { yields: params.squeeze };
  // Seen from behind with the palm down, a left hand's thumb lies toward -X.
  const inner = params.hand === "right" ? 1 : -1;
  /** What a cut corner leaves of half a section's size. */
  const left: Length = difference(1, quantity<Dimension>("bevel"));
  const section = (z: Length, size: Length): Corner[] => {
    const cut: Length = { operator: "*", left: size, right: left };
    return CORNERS.map((corner) => ({
      x: {
        operator: "*",
        left: scaled(scaled<Dimension>(corner.x, 0.5), width),
        right: corner.cut === "x" ? cut : size,
      },
      y: {
        operator: "*",
        left: scaled(scaled<Dimension>(corner.y, 0.5), height),
        right: corner.cut === "y" ? cut : size,
      },
      z,
    }));
  };
  return {
    type: "model", location: params.location, id: params.id ?? "boxingGlove",
    name: "boxing glove",
    draw,
    parts: [
      {
        id: "fist",
        color: colors.leather,
        shape: {
          type: "loft",
          outer: [
            section(scaled(-0.5, length), share),
            section(scaled(-1, full), 1),
            section(full, 1),
            section(scaled(0.5, length), knuckles),
          ],
        },
        ...padding,
      },
      {
        id: "cuff",
        color: colors.leather,
        shape: { type: "loft", outer: [section(scaled(-0.5, cuff), share), section(scaled(0.5, cuff), share)] },
      },
      {
        id: "thumb",
        color: colors.leather,
        shape: {
          type: "strut",
          round: true,
          radius: thumb,
          // Sunk by half its thickness into the fist's side.
          from: { part: "fist", offset: { x: scaled(scaled<Dimension>(inner, 0.5), width), z: scaled(-0.5, straight) } },
          to: { part: "fist", offset: { x: scaled(scaled<Dimension>(inner, 0.5), width), z: scaled(0.5, straight) } },
        },
        ...padding,
      },
    ],
    fits: [{ parts: ["fist", "thumb"], depth: thumb }],
    connections: [
      {
        parent: { part: null, offset: { y: scaled(0.5, height), z: scaled(0.5, length) } },
        child: { part: "fist" },
      },
      {
        parent: { part: null, offset: { y: scaled(0.5, height), z: scaled(-0.5, cuff) } },
        child: { part: "cuff" },
      },
    ],
    sites: touching([
      {
        id: "wear",
        at: { part: "fist", facing: { out: { x: 0, y: 0, z: -1 }, along } },
      },
      {
        id: "face",
        at: {
          part: "fist",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along },
        },
        width: { operator: "*", left: knuckles, right: width },
        depth: { operator: "*", left: knuckles, right: height },
      },
    ]),
    relations: [{ type: "above", things: ["fist", "cuff", "thumb"] }],
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "soft" },
  };
}
