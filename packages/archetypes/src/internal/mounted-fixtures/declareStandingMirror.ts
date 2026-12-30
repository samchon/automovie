import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { rodPart } from "../device-parts/rodPart";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { MIRROR_BUILD } from "./MIRROR_BUILD";

type Dimension = AutoMovieArchetypeMirror.Dimension;

const SIDES = [
  { name: "left", side: 1, x: "max" },
  { name: "right", side: -1, x: "min" },
] as const;

/**
 * A glass on a board that hangs by two pins between two posts, each post on a
 * foot that runs front to back, and a rail from foot to foot.
 */
export function declareStandingMirror(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeMirror.IKindParams<"cheval">,
): IAutoMovieModelDeclaration<AutoMovieArchetypeMirror.Affordance, Dimension> {
  const colors = { ...FIXTURE_COLORS.chevalMirror, ...params.colors };
  const build = { ...MIRROR_BUILD, ...params.build };
  const panel = quantity<Dimension>("panel");
  const foot = quantity<Dimension>("foot");
  const glass = quantity<Dimension>("glass");
  const half = scaled(0.5, quantity<Dimension>("width"));
  const height = difference(quantity<Dimension>("height"), foot);
  // A post is as wide as the panel is thick where its author states no width.
  const post = params.post === undefined ? panel : quantity<Dimension>("post");
  // The pins hold the panel's middle where its author states no height.
  const pivot =
    params.pivot === undefined
      ? scaled(0.5, sum(quantity<Dimension>("height"), foot))
      : quantity<Dimension>("pivot");
  const edge = difference(difference(half, post), build.play);
  const across = scaled(2, edge);
  const feet = SIDES.flatMap(({ name }) => [`post-${name}`, `foot-${name}`]);
  return {
    type: "model",
    id: params.id ?? "mirror",
    location: params.location,
    draw,
    name: "standing mirror",
    relations: [
      { type: "apart", things: ["panel", "glass"], from: [...feet, "rail"] },
    ],
    parts: [
      boxPart<Dimension>(
        "panel",
        across,
        height,
        difference(panel, glass),
        colors.wood,
      ),
      {
        id: "glass",
        color: colors.glass,
        roughness: 0.05,
        shape: { type: "box", width: across, height, depth: glass },
      },
      ...SIDES.flatMap(
        ({
          name,
          side,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        >[] => [
          boxPart<Dimension>(
            `foot-${name}`,
            post,
            foot,
            quantity<Dimension>("depth"),
            colors.wood,
          ),
          boxPart<Dimension>(
            `post-${name}`,
            post,
            // Over the pin by half the post's own width.
            difference(sum(pivot, scaled(0.5, post)), foot),
            panel,
            colors.wood,
          ),
          rodPart<Dimension>(
            `pin-${name}`,
            scaled(build.pin, scaled(0.5, panel)),
            { x: scaled(side, difference(half, scaled(0.5, post))), y: pivot },
            { x: scaled(side, edge), y: pivot },
            colors.iron,
            false,
          ),
        ],
      ),
      rodPart<Dimension>(
        "rail",
        scaled(build.rail, scaled(0.5, foot)),
        { x: scaled(-1, difference(half, post)), y: scaled(0.5, foot) },
        { x: difference(half, post), y: scaled(0.5, foot) },
        colors.wood,
        false,
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: foot, z: scaled(-0.5, panel) } },
        child: { part: "panel", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "panel", align: { z: "max" } },
        child: { part: "glass", align: { z: "min" } },
      },
      ...SIDES.flatMap(
        ({
          name,
          side,
          x,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelConnection,
          Dimension
        >[] => [
          {
            parent: { part: null, offset: { x: scaled(side, half) } },
            child: { part: `foot-${name}`, align: { x, y: "min" } },
          },
          {
            parent: { part: `foot-${name}`, align: { y: "max" } },
            child: { part: `post-${name}`, align: { y: "min" } },
          },
        ],
      ),
    ],
    // Each pivot pin starts at its post's centre.
    fits: SIDES.map(({ name }) => ({
      parts: [`post-${name}`, `pin-${name}`],
      depth: scaled(0.5, post),
    })),
    joints:
      params.tilt === undefined
        ? []
        : [
            {
              id: "tilt",
              kind: "hinge",
              at: {
                part: null,
                offset: { y: pivot },
                facing: {
                  out: { x: 1, y: 0, z: 0 },
                  along: { x: 0, y: 1, z: 0 },
                },
              },
              travel: quantity<Dimension>("tilt"),
              reverse: quantity<Dimension>("tilt"),
              carries: ["panel", "glass"],
            },
          ],
    sites: touching([
      {
        id: "face",
        at: {
          part: "glass",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: across,
        depth: height,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "glass",
    },
  };
}
