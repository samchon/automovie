import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { saggingBar } from "../rig-ties/saggingBar";
import { LOAD_COLORS } from "./LOAD_COLORS";
import { LOAD_SACK_BUILD } from "./LOAD_SACK_BUILD";
import { declareLoad } from "./declareLoad";

/**
 * A filled sack, held at half its thickness across either end.
 *
 * With a stated `sag` the channel `sackSag` lets its middle down between the two hands
 * that hold its ends. Without it the sack keeps its form.
 */
export function createSackLoad(
  params: AutoMovieArchetypeLoad.ISackParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLoad.Affordance, Dimension> {
  const edge = params.edge ?? LOAD_SACK_BUILD.edge;
  const edges = scaled<never>(2, edge);
  const depth = quantity<Dimension>("depth");
  const length = quantity<Dimension>("length");
  const height = quantity<Dimension>("height");
  const near = scaled(-0.5, depth);
  const far = scaled(0.5, depth);
  /** The sack across at one place of a rounded end, degrees round from its flat face. */
  const section = (end: 1 | -1, turn: number) => {
    const left = (part: "sin" | "cos") =>
      scaled<Dimension>(edge, difference(1, { function: part, of: turn }));
    const x = scaled(end, difference(scaled(0.5, length), left("sin")));
    const cut = left("cos");
    const high = difference<Dimension>(scaled(0.5, height), cut);
    const low = scaled(-1, high);
    return [
      { x, y: low, z: near },
      { x, y: low, z: far },
      { x, y: high, z: far },
      { x, y: high, z: near },
    ];
  };
  const hanging = params.sag === undefined
    ? undefined
    : saggingBar<Dimension>({
        part: "sack",
        span: length,
        sag: params.sag,
        about: { x: 0, y: 0, z: -1 },
      });
  const sack = declareLoad(params, seed, {
    name: "sack",
    parts: [
      {
        id: "sack",
        shape: {
          // @todo Extrude four round corners along the depth once an engine bend can run
          // along an extrusion's outline. Its course runs along the depth today.
          type: "loft",
          outer: [
            ...[90, 60, 30, 0].map((turn) => section(-1, turn)),
            ...[0, 30, 60, 90].map((turn) => section(1, turn)),
          ],
        },
        color: params.color ?? LOAD_COLORS.sack,
        surface: "fabric",
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "sack", align: { y: "min" } } },
    ],
    limits: {
      length: [edges, "Both rounded edges fit."],
      height: [edges, "Both rounded edges fit."],
      depth: [0, "The sack has a breadth."],
      mass: "Weighed sack with its contents.",
    },
    load: {
      minimum: 0,
      maximum: 0,
      unit: "kg",
      source: "A sack already includes its contents.",
    },
    holds: {
      left: { part: "sack", align: { x: "max" } },
      right: { part: "sack", align: { x: "min" } },
    },
    held: depth,
    mass: quantity<Dimension>("mass"),
    acoustic: "soft",
  });
  return hanging === undefined
    ? sack
    : {
        ...sack,
        bends: [hanging.bend],
        rig: { ...sack.rig, channels: hanging.channels },
      };
}

type Dimension = AutoMovieArchetypeLoad.Dimension;
