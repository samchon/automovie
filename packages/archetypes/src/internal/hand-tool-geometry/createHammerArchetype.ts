import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeHammer } from "../../models/props/tool/AutoMovieArchetypeHammer";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sectionBar } from "../device-parts/sectionBar";
import { roundedPanel } from "../table-geometry/roundedPanel";
import { HAMMER_COLORS } from "./HAMMER_COLORS";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/**
 * A hammer, its shaft along `+Y` and a steel head across the shaft's top, the
 * striking face toward `+Z` and a claw or a ball behind.
 */
export function createHammerArchetype(
  { colors: chosen, detail, ...params }: AutoMovieArchetypeHammer.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHammer.Affordance,
  HandToolDrawDimension
> {
  const colors = { ...HAMMER_COLORS, ...chosen };
  const peen = params.peen ?? "claw";
  const height = quantity<HandToolDrawDimension>("headHeight");
  const span = quantity<HandToolDrawDimension>("headSpan");
  const peenLength = quantity<HandToolDrawDimension>("peenLength");
  const headMass = quantity<HandToolDrawDimension>("headMass");
  const shaft = difference<HandToolDrawDimension>(quantity("length"), height);
  const width = quantity<HandToolDrawDimension>("headWidth");
  const depth = peen === "plain" ? span : difference(span, peenLength);
  const handle = declareToolHandle(shaft, colors.handle, {
    atButt: true,
  });
  const back = { part: "head", align: { z: "min" } } as const;
  const ballAt = {
    ...back,
    offset: { z: difference(scaled(0.5, height), peenLength) },
  } as const;
  const behind: Readonly<
    Record<
      typeof peen,
      {
        parts: readonly Node<IAutoMovieModelElement>[];
        connections: readonly Node<IAutoMovieModelConnection>[];
      }
    >
  > = {
    claw: {
      parts: [clawArm("Left", colors.head), clawArm("Right", colors.head)],
      connections: (["clawLeft", "clawRight"] as const).map((part) => ({
        parent: { ...back, turn: { x: -90 } },
        child: { part },
      })),
    },
    ball: {
      parts: [
        {
          id: "neck",
          shape: {
            type: "strut",
            radius: scaled(0.5, quantity("neckDiameter")),
            from: back,
            to: ballAt,
          },
          color: colors.head,
        },
        {
          id: "ball",
          shape: { type: "sphere", radius: scaled(0.5, height) },
          color: colors.head,
        },
      ],
      connections: [{ parent: ballAt, child: { part: "ball" } }],
    },
    plain: { parts: [], connections: [] },
  };
  const { parts, connections } = behind[peen];
  const draw = drawHandTool("hammer", params, seed);
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeHammer.Affordance, HandToolDrawDimension> = {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "hammer",
    draw,
    parts: [
      { roughness: 0.8, ...handle.part },
      {
        id: "head",
        shape: {
          type: "box",
          width,
          height,
          depth,
        },
        color: colors.head,
        roughness: 0.8,
        ...(peen === "plain" ? { mass: headMass } : {}),
      },
      ...parts.map((part) => ({ roughness: 0.8, ...part })),
    ],
    // The ball is forged round the end of its neck.
    fits: peen === "ball" ? [{ parts: ["neck", "ball"], depth: scaled(0.5, height) }] : [],
    connections: [
      {
        // The whole head lies across the shaft's middle.
        parent: {
          part: "handle",
          align: { y: "max" },
          offset: { z: scaled(0.5, span) },
          axes: "model",
        },
        child: { part: "head", align: { y: "min", z: "max" } },
      },
      ...connections,
    ],
    sites: touching([
      handle.site,
      {
        id: "face",
        at: {
          part: "head",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
      ...(peen === "plain"
        ? {}
        : {
            shares: [
              { parts: ["head", ...parts.map(({ id }) => id)], mass: headMass },
            ],
          }),
    },
  };
  if (detail !== "high") return model;
  const radius = scaled(0.5, quantity<HandToolDrawDimension>("gripDiameter"));
  const half = scaled(0.5, shaft);
  // A grip that reaches the head leaves no stock to turn above it.
  const grip = quantity<HandToolDrawDimension>("gripLength");
  const tapered = { operator: ">", left: shaft, right: grip } as const;
  const start = difference(grip, half);
  const waist = sum(start, scaled(0.6, difference(half, start)));
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: [
      { part: "head", form: roundedPanel(width, height, depth, 0.12) },
      {
        part: "handle",
        enabled: tapered,
        // Straight segments along the meridian keep the whole grip cylindrical.
        // A natural spline through the waist would bow out between the grip ends.
        form: AutoMovieArchetypeSketch.revolve<HandToolDrawDimension>([
          { y: scaled(-1, half), x: radius },
          { y: start, x: radius },
          { y: waist, x: scaled(0.74, radius) },
          { y: half, x: scaled(0.82, radius) },
        ]),
      },
      {
        part: "handle",
        enabled: difference<HandToolDrawDimension>(1, tapered),
        form: AutoMovieArchetypeSketch.revolve<HandToolDrawDimension>([
          { y: scaled(-1, half), x: radius },
          { y: half, x: radius },
        ]),
      },
    ],
  });
}

type Node<T> = IAutoMovieModelDeclaration.INode<T, HandToolDrawDimension>;

/**
 * One arm of the claw, bent down and thinned to its end, on the head's back. The
 * slot between the two opens from nothing at the root to its whole width.
 */
function clawArm(
  side: "Left" | "Right",
  color: string,
): Node<IAutoMovieModelElement> {
  const sign: number = side === "Left" ? 1 : -1;
  const height = quantity<HandToolDrawDimension>("headHeight");
  const width = quantity<HandToolDrawDimension>("headWidth");
  const gap = quantity<HandToolDrawDimension>("clawGap");
  // Along local Y from the head, local Z up, as the connection turns it.
  return sectionBar<HandToolDrawDimension>(
    `claw${side}`,
    [0, 0.25, 0.5, 0.75, 1].map((along) => ({
      y: scaled(along, quantity("peenLength")),
      width: scaled(0.5, difference(width, scaled(along, gap))),
      depth: sum(
        scaled(difference<HandToolDrawDimension>(1, along), height),
        scaled(along, quantity("clawThickness")),
      ),
      x: scaled(scaled<HandToolDrawDimension>(0.25, sign), sum(width, scaled(along, gap))),
      z: scaled(scaled<HandToolDrawDimension>(-along, along), quantity("clawDrop")),
    })),
    color,
  );
}
