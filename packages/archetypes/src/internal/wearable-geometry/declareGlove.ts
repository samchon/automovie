import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { GLOVE_COLORS } from "./GLOVE_COLORS";

/**
 * A ball glove lying open on its back, the wrist's opening toward `-Z`, the
 * fingers toward `+Z` and the palm up, its length halved by the origin.
 *
 * Half its closed thickness is one layer: palm and back with the hand's room
 * between them. The thumb, its heel and the web fold over the palm about the
 * palm's upper edge beside the first finger.
 */
export function declareGlove(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeGlove.IParams,
  {
    name,
    stalls,
  }: { name: string; stalls: readonly AutoMovieArchetypeGlove.IStall[] },
): IAutoMovieModelDeclaration<AutoMovieArchetypeGlove.Affordance, Dimension> {
  const { hand = "left", webStraps = 5 } = params;
  const colors = { ...GLOVE_COLORS, ...params.colors };
  // Palm up and fingers ahead, a left hand's thumb points to `+X`.
  const side: 1 | -1 = hand === "left" ? 1 : -1;
  const width = quantity<Dimension>("width");
  const wall = quantity<Dimension>("leather");
  const root = quantity<Dimension>("fingerRoot");
  const heel = quantity<Dimension>("heelLength");
  const tip = quantity<Dimension>("tipLength");
  const corner = quantity<Dimension>("corner");
  const thumbWidth = quantity<Dimension>("thumbWidth");
  const webBottom = quantity<Dimension>("webBottom");
  const webDepth = quantity<Dimension>("webDepth");
  const webThickness = quantity<Dimension>("webThickness");
  const strap = quantity<Dimension>("strapWidth");
  const pocketWidth = quantity<Dimension>("pocketWidth");
  const pocketLength = quantity<Dimension>("pocketLength");
  const layer = scaled(0.5, quantity<Dimension>("thickness"));
  const edge = scaled(0.5, width);
  const middle = scaled(0.5, layer);
  const room = difference(layer, scaled(2, wall));
  const upper = difference(layer, scaled(0.5, wall));
  const lower = scaled(0.5, wall);
  const back = sum(strap, quantity<Dimension>("backOpening"));
  const base = sum(webBottom, thumbWidth);
  /** The place along the glove that lies `reach` ahead of the wrist's opening. */
  const ahead = (reach: Length): Length =>
    difference(reach, scaled(0.5, quantity<Dimension>("length")));
  const parts: Part[] = [];
  const connections: Connection[] = [];

  /** One flat panel by its size and its middle, `x` counted toward the thumb. */
  const panel = (
    id: string,
    size: Point,
    x: Length,
    y: Length,
    z: Length,
  ): void => {
    parts.push({
      id,
      color: colors.leather,
      shape: { type: "box", width: size.x, height: size.y, depth: size.z },
    });
    connections.push({
      parent: { part: null, offset: { x: scaled(side, x), y, z: ahead(z) } },
      child: { part: id },
    });
  };

  /** A hollow stall with a solid tip, along `+Y` from its open root. */
  const stall = (id: string, across: Length, length: Length): void => {
    const half = scaled(0.5, across);
    const inside = (from: Length): Length => difference(from, wall);
    parts.push(
      {
        id,
        color: colors.leather,
        shape: {
          type: "loft",
          closed: true,
          outer: [0, length].map((y: Length) =>
            chamferedSection("xz", y, middle, half, corner),
          ),
          inner: [0, length].map((y: Length) =>
            chamferedSection("xz", y, inside(middle), inside(half), corner),
          ),
        },
      },
      {
        id: `${id}Tip`,
        color: colors.leather,
        shape: {
          type: "loft",
          outer: [
            chamferedSection("xz", 0, middle, half, corner),
            chamferedSection(
              "xz",
              tip,
              narrowed(middle),
              narrowed(half),
              narrowed(corner),
            ),
          ],
        },
      },
    );
    connections.push({
      parent: { part: id, align: { y: "max" } },
      child: { part: `${id}Tip` },
    });
  };

  panel("glove", { x: width, y: wall, z: root }, 0, upper, scaled(0.5, root));
  panel(
    "back",
    { x: width, y: wall, z: difference(root, back) },
    0,
    lower,
    scaled(0.5, sum(root, back)),
  );
  panel("strap", { x: width, y: wall, z: strap }, 0, lower, scaled(0.5, strap));
  panel(
    "outerEdge",
    { x: wall, y: room, z: root },
    difference(lower, edge),
    middle,
    scaled(0.5, root),
  );
  // Below it the hand's thumb leaves the palm for its own stall.
  panel(
    "innerEdge",
    { x: wall, y: room, z: difference(root, heel) },
    difference(edge, lower),
    middle,
    scaled(0.5, sum(root, heel)),
  );

  stalls.forEach(({ id, length }, index) => {
    stall(
      id,
      scaled<Dimension>(quotient<Dimension>(1, stalls.length), width),
      difference(difference(quantity<Dimension>(length), root), tip),
    );
    connections.push({
      parent: {
        part: null,
        offset: {
          x: scaled<Dimension>(scaled<Dimension>(side, difference<Dimension>(
            0.5, quotient<Dimension>(sum<Dimension>(index, 0.5), stalls.length),
          )), width),
          y: middle,
          z: ahead(root),
        },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
      },
      child: { part: id },
    });
  });
  const palm: string[] = parts.map(({ id }) => id);

  panel(
    "thumbPalm",
    { x: base, y: wall, z: heel },
    sum(edge, scaled(0.5, base)),
    upper,
    scaled(0.5, heel),
  );
  panel(
    "thumbBack",
    { x: base, y: wall, z: heel },
    sum(edge, scaled(0.5, base)),
    lower,
    scaled(0.5, heel),
  );
  panel(
    "thumbHeel",
    { x: difference(base, wall), y: room, z: wall },
    sum(edge, scaled(0.5, difference(base, wall))),
    middle,
    lower,
  );
  panel(
    "thumbEdge",
    { x: wall, y: room, z: heel },
    difference(sum(edge, base), lower),
    middle,
    scaled(0.5, heel),
  );
  panel(
    "crotch",
    { x: webBottom, y: room, z: wall },
    sum(edge, scaled(0.5, webBottom)),
    middle,
    difference(heel, lower),
  );
  stall(
    "thumb",
    thumbWidth,
    difference(difference(quantity<Dimension>("thumbLength"), heel), tip),
  );
  // The stall's side toward the fingers, its own `-Z` on a left glove.
  const inner: "min" | "max" = side > 0 ? "min" : "max";
  connections.push({
    parent: {
      part: null,
      offset: {
        x: scaled(side, sum(edge, webBottom)),
        y: middle,
        z: ahead(heel),
      },
      facing: {
        out: {
          x: scaled(side, difference(quantity<Dimension>("webTop"), webBottom)),
          y: 0,
          z: webDepth,
        },
        along: { x: 0, y: 1, z: 0 },
      },
    },
    child: { part: "thumb", align: { x: "center", y: "min", z: inner } },
  });
  // The thumb leans away from the palm, so a strap runs askew between them. Its
  // ends therefore follow the palm's edge and the flat of the thumb's palm side,
  // and its faces are level with the palm, on whose edge it turns.
  const gap = scaled(0.5, quantity<Dimension>("webGap"));
  type Scope = Dimension | IAutoMovieCountedGroup.Index<"strap">;
  const reaches = [
    sum<Scope>(scaled<Scope>(quotient<Scope>(quantity<Scope>("{strap}"), webStraps), webDepth), gap),
    difference<Scope>(scaled<Scope>(quotient<Scope>(quantity<Scope>("{strap.next}"), webStraps), webDepth), gap),
  ];
  const strapPart: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Scope> = {
    id: "web-{strap}",
    color: colors.web,
    shape: {
      type: "convex",
      points: [0, webThickness].flatMap((depth: Length) =>
        reaches.flatMap((reach) => [
          {
            x: scaled(side, edge),
            y: difference(layer, depth),
            z: difference<Scope>(sum<Scope>(heel, reach), scaled(0.5, quantity<Dimension>("length"))),
          },
          {
            part: "thumb",
            align: { x: "max" as const, y: "min" as const, z: inner },
            offset: {
              x: scaled(-1, depth),
              y: reach,
              z: scaled(side, corner),
            },
          },
        ]),
      ),
    },
  };
  const folding: string[] = parts
    .map(({ id }) => id)
    .filter((id) => !palm.includes(id));

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "glove",
    name,
    draw,
    parts,
    connections,
    groups: [{
      index: "strap",
      count: { name: "webStraps", value: webStraps, least: 0, reason: "The thumb may have an open web." },
      each: {
        parts: [strapPart],
        carries: { fold: ["web-{strap}"] },
        fitParts: { 0: ["web-{strap}"] },
        relations: [
          { type: "apart", things: ["web-{strap}"], from: palm },
          { type: "above", things: ["web-{strap}"] },
        ],
      },
    }],
    joints: [
      {
        id: "fold",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: scaled(side, edge), y: layer, z: ahead(scaled(0.5, root)) },
          facing: { out: { x: 0, y: 0, z: side }, along: { x: 1, y: 0, z: 0 } },
        },
        carries: folding,
        travel: quantity<Dimension>("foldAngle"),
      },
    ],
    sites: touching([
      {
        id: "hand",
        at: {
          part: "glove",
          align: { x: "center", y: "max", z: "min" },
          offset: { y: scaled(-1, middle) },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
      {
        id: "pocket",
        // In the corner between the web and the fingers.
        at: {
          part: "glove",
          align: { x: side > 0 ? "max" : "min", y: "max", z: "max" },
          offset: {
            x: scaled(scaled<Dimension>(-0.5, side), pocketWidth),
            z: scaled(-0.5, pocketLength),
          },
        },
        width: pocketWidth,
        depth: pocketLength,
      },
    ]),
    relations: [
      { type: "apart", things: folding, from: palm },
      { type: "on", things: [{ site: "pocket" }], of: "glove" },
      { type: "above", things: [...palm, ...folding] },
    ],
    fits: [
      {
        parts: ["thumb"],
        depth: { operator: "min", left: corner, right: webThickness },
      },
      {
        parts: ["thumb", "crotch", "thumbPalm", "thumbBack", "thumbEdge"],
        depth: wall,
      },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "leather" },
  };
}
type Dimension = AutoMovieArchetypeGlove.Dimension;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, Dimension>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

type Connection = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelConnection,
  Dimension
>;

/** What the tapering end leaves of a length at a stall's root. */
function narrowed(length: Length): Length {
  return {
    operator: "*",
    left: quantity<Dimension>("tipShare"),
    right: length,
  };
}
