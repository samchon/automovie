import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { saggingBar } from "../rig-ties/saggingBar";
import { TRAINING_COLORS } from "./TRAINING_COLORS";

/**
 * An upright trunk with two upper arms, a middle arm below them and one leg
 * that leaves the trunk level and bends down to the floor, all toward `+Z`.
 *
 * Arms and leg are rooted in the trunk, which reaches below the leg.
 *
 * A mount carries the trunk on two slats through it, from post to post. Arms
 * with play turn a little about their roots.
 *
 * On slats that give, the trunk slides back with its arms and its leg, and both slats
 * bend by as much between the posts. The staging moves it.
 */
export function declareWoodenDummy(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeWoodenDummy.Dimension>,
  params: Pick<AutoMovieArchetypeWoodenDummy.IParams, "id" | "location" | "mount" | "play" | "colors">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWoodenDummy.Affordance,
  AutoMovieArchetypeWoodenDummy.Dimension
> {
  const colors = { ...TRAINING_COLORS.woodenDummy, ...params.colors };
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const arm = { dimension: "arm" } as const;
  const leg = { dimension: "leg" } as const;
  const shoulder = { dimension: "shoulder" } as const;
  const mass = { dimension: "mass" } as const;
  const upperDrop = { dimension: "upperDrop" } as const;
  const lowerDrop = { dimension: "lowerDrop" } as const;
  const armRadius = { dimension: "armRadius" } as const;
  const legRadius = { dimension: "legRadius" } as const;
  const root = { dimension: "root" } as const;
  const tip = { dimension: "tip" } as const;
  const kneeReach = { dimension: "kneeReach" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const middle = { operator: "-", left: shoulder, right: upperDrop } as const;
  const knee = { operator: "-", left: middle, right: lowerDrop } as const;
  const reach = { operator: "+", left: radius, right: arm } as const;
  const foot = { operator: "+", left: radius, right: leg } as const;
  const bend = { operator: "+", left: radius, right: kneeReach } as const;
  const along = { x: 1, y: 0, z: 0 };
  const { mount, play } = params;
  const gives: boolean = mount?.give !== undefined;
  /** What stands on the trunk: it rides the slide where the slats give. */
  const rides = gives ? "trunkGive" : null;
  type Dimension = AutoMovieArchetypeWoodenDummy.Dimension;
  type Affordance = AutoMovieArchetypeWoodenDummy.Affordance;
  type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
  const span = quantity<Dimension>("mountSpan");
  const post = quantity<Dimension>("post");
  const slats = [
    ["slat-upper", "mountUpper"],
    ["slat-lower", "mountLower"],
  ] as const;
  const posts = [
    ["post-left", 0.5],
    ["post-right", -0.5],
  ] as const;
  const mounting: Node<IAutoMovieModelElement>[] = mount === undefined ? [] : [
    ...slats.map(([id]): Node<IAutoMovieModelElement> => ({
      id, color: colors.wood,
      shape: { type: "box", width: sum(span, post), height: quantity<Dimension>("slat"), depth: quantity<Dimension>("slatDepth") },
    })),
    // Each post ends level with the upper slat's top.
    ...posts.map(([id]): Node<IAutoMovieModelElement> => ({
      id, color: colors.posts,
      shape: { type: "box", width: post, height: sum(quantity<Dimension>("mountUpper"), scaled(0.5, quantity<Dimension>("slat"))), depth: post },
    })),
  ];
  const mounted: Node<IAutoMovieModelConnection>[] = mount === undefined ? [] : [
    ...slats.map(([id, level]): Node<IAutoMovieModelConnection> => ({
      parent: { part: null, offset: { y: quantity<Dimension>(level) } }, child: { part: id },
    })),
    ...posts.map(([id, side]): Node<IAutoMovieModelConnection> => ({
      parent: { part: null, offset: { x: scaled(side, span) } }, child: { part: id, align: { y: "min" } },
    })),
  ];
  const arms = [
    { name: "armLeft", from: root, to: tip, y: shoulder },
    {
      name: "armRight",
      from: { operator: "*", left: -1, right: root },
      to: { operator: "*", left: -1, right: tip },
      y: shoulder,
    },
    { name: "armMiddle", from: 0, to: 0, y: middle },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "woodenDummy",
    name: "wooden dummy",
    draw,
    parts: [
      {
        id: "trunk",
        color: colors.wood,
        shape: {
          type: "cylinder",
          radius,
          height,
        },
      },
      ...arms.map(
        (
          { name, from, to, y },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeWoodenDummy.Dimension> => ({
          id: name,
          color: colors.wood,
          shape: {
            type: "strut",
            radius: armRadius,
            from: { part: null, offset: { x: from, y } },
            to: { part: null, offset: { x: to, y, z: reach } },
          },
        }),
      ),
      {
        id: "legUpper",
        color: colors.wood,
        shape: {
          type: "strut",
          radius: legRadius,
          from: { part: null, offset: { y: knee } },
          to: { part: null, offset: { y: knee, z: bend } },
        },
      },
      {
        id: "legLower",
        color: colors.wood,
        shape: {
          type: "strut",
          radius: legRadius,
          from: { part: null, offset: { y: knee, z: bend } },
          to: { part: null, offset: { z: foot } },
          // Its flat end's rim, not its axis, meets the floor.
          rim: "to",
        },
      },
      ...mounting,
    ],
    ...(gives && {
      bends: slats.map(([id]) => saggingBar<Dimension>({
        part: id, span: sum(span, post), sag: quantity<Dimension>("give"),
        // This way about, the middle of the slat goes toward -Z.
        about: { x: 0, y: 1, z: 0 },
        by: "trunkGive",
      }).bend),
    }),
    joints: [
      ...(gives
        ? [{
            id: "trunkGive" as const, kind: "slider" as const,
            at: {
              part: null, offset: { y: shoulder },
              facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
            },
            travel: quantity<Dimension>("give"),
            carries: ["trunk", "legUpper", "legLower", ...(play === undefined ? arms.map((
              { name },
            ) => name) : [])],
            rides: null,
          }]
        : []),
      // Each arm turns a little to either side, then up and down, about its root.
      ...(play === undefined ? [] : arms.flatMap((
      { name, from, y },
    ): Node<IAutoMovieModelJoint<Affordance>>[] => [
      {
        id: `${name}Sway`, kind: "hinge",
        at: { part: null, offset: { x: from, y }, facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } } },
        travel: quantity<Dimension>("play"), reverse: quantity<Dimension>("play"),
        carries: [], rides,
      },
      {
        id: `${name}Lift`, kind: "hinge",
        at: { part: null, offset: { x: from, y }, facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } } },
        travel: quantity<Dimension>("play"), reverse: quantity<Dimension>("play"),
        carries: [name], rides: `${name}Sway`,
      },
    ])),
    ],
    connections: [
      ...mounted,
      {
        // The trunk rises from below the leg, past the upper arms.
        parent: { part: null, offset: { y: { operator: "-", left: knee, right: quantity<Dimension>("below") } } },
        child: { part: "trunk", align: { y: "min" } },
      },
    ],
    fits: [
      { parts: ["trunk", "armLeft", "armRight", "armMiddle"], depth: sum(radius, armRadius) },
      { parts: ["trunk", "legUpper"], depth: radius },
      { parts: ["legUpper", "legLower"], depth: legRadius },
      ...(mount === undefined
        ? []
        : [
            {
              parts: ["trunk", "slat-upper", "slat-lower"],
              depth: sum(radius, scaled(0.5, quantity<Dimension>("slatDepth"))),
            },
            {
              parts: ["post-left", "post-right", "slat-upper", "slat-lower"],
              depth: {
                operator: "min" as const,
                left: post,
                right: scaled(0.5, sum(post, quantity<Dimension>("slatDepth"))),
              },
            },
          ]),
    ],
    sites: touching([
      {
        id: "trunk",
        at: {
          part: null,
          offset: {
            y: { operator: "-", left: shoulder, right: { operator: "*", left: 0.5, right: upperDrop } },
            z: radius,
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along },
        },
        width: diameter,
        depth: diameter,
        rides,
      },
      ...arms.map(
        ({
          name,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeWoodenDummy.Affordance>, AutoMovieArchetypeWoodenDummy.Dimension> => ({
          id: name === "armLeft" ? "leftArm" : name === "armRight" ? "rightArm" : name,
          at: {
            part: name,
            axes: "model",
            align: { y: "max" },
            offset: { y: armRadius },
          },
          width: { operator: "*", left: 2, right: armRadius },
          depth: { operator: "*", left: 2, right: armRadius },
        }),
      ),
      {
        id: "leg",
        // The front of the lower leg under the knee, square to the way it runs down.
        at: {
          part: null,
          offset: { y: knee, z: bend },
          facing: { out: { x: 0, y: { operator: "-", left: leg, right: kneeReach }, z: knee }, along },
          reach: { y: legRadius },
        },
        width: { operator: "*", left: 2, right: legRadius },
        depth: { operator: "*", left: 2, right: legRadius },
        rides,
      },
    ]),
    // Arms with play are read at both ends of it.
    relations: [
      { type: "apart", things: arms.map(({ name }) => name), from: arms.map((
        { name },
      ) => name) },
      { type: "apart", things: ["armMiddle"], from: ["legUpper"] },
      { type: "above", things: ["legUpper", "trunk"] },
      { type: "inside", things: [...arms.map(({ name }) => name), "legUpper"].map((
        part,
      ) => ({ part, end: "y-min" } as const)), of: "trunk" },
      ...(mount === undefined ? [] : [
        { type: "apart", things: ["trunk"], from: posts.map(([id]) => id) },
        { type: "apart", things: ["slat-upper"], from: ["slat-lower"] },
      ] as const),
    ],
    physics: { mass, material: "wood" },
  };
}
