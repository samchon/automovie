import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHammer } from "../../models/props/tool/AutoMovieArchetypeHammer";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { sectionBar } from "../device-parts/sectionBar";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/**
 * A hammer, its shaft along `+Y` and a steel head across the shaft's top, the
 * striking face toward `+Z` and a claw or a ball behind.
 */
export function createHammerArchetype(
  params: AutoMovieArchetypeHammer.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHammer.Affordance,
  HandToolDrawDimension
> {
  const peen = params.peen ?? "claw";
  const height = quantity<HandToolDrawDimension>("headHeight");
  const span = quantity<HandToolDrawDimension>("headSpan");
  const peenLength = quantity<HandToolDrawDimension>("peenLength");
  const headMass = quantity<HandToolDrawDimension>("headMass");
  const handle = declareToolHandle(difference(quantity("length"), height), {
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
      parts: [clawArm("Left"), clawArm("Right")],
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
            radius: scaled(0.35, height),
            from: back,
            to: ballAt,
          },
          color: STEEL,
        },
        {
          id: "ball",
          shape: { type: "sphere", radius: scaled(0.5, height) },
          color: STEEL,
        },
      ],
      connections: [{ parent: ballAt, child: { part: "ball" } }],
    },
    plain: { parts: [], connections: [] },
  };
  const { parts, connections } = behind[peen];
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "hammer",
    draw: drawHandTool("hammer", params, seed),
    parts: [
      handle.part,
      {
        id: "head",
        shape: {
          type: "box",
          width: quantity("headWidth"),
          height,
          depth: peen === "plain" ? span : difference(span, peenLength),
        },
        color: STEEL,
        ...(peen === "plain" ? { mass: headMass } : {}),
      },
      ...parts,
    ],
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
        kind: "surface",
        direction: "normal",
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
}

type Node<T> = IAutoMovieModelDeclaration.INode<T, HandToolDrawDimension>;

const STEEL: string = "#55595f";

/** One arm of the claw, bent down and thinned to its end, on the head's back. */
function clawArm(side: "Left" | "Right"): Node<IAutoMovieModelElement> {
  const sign: number = side === "Left" ? 1 : -1;
  const height = quantity<HandToolDrawDimension>("headHeight");
  const width = quantity<HandToolDrawDimension>("headWidth");
  // Along local Y from the head, local Z up, as the connection turns it.
  return sectionBar<HandToolDrawDimension>(
    `claw${side}`,
    [0, 0.25, 0.5, 0.75, 1].map((along) => ({
      y: scaled(along, quantity("peenLength")),
      width: scaled(0.48 - 0.2 * along, width),
      depth: scaled(1 - 0.85 * along, height),
      x: scaled(sign * (0.26 + 0.1 * along), width),
      z: scaled(-0.45 * along ** 2, height),
    })),
    STEEL,
  );
}
