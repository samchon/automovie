import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";
import type { AutoMovieArchetypeFork } from "../../models/props/household/AutoMovieArchetypeFork";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { extrudedPart } from "../device-parts/extrudedPart";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

type Point = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  HandToolDrawDimension
>;

/**
 * A steel fork with its butt at Y zero and its tines toward `+Y`.
 *
 * Tines and gaps share the plate's width in equal strips.
 */
export function createForkArchetype(
  params: AutoMovieArchetypeFork.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFork.Affordance,
  HandToolDrawDimension
> {
  const blade = quantity<HandToolDrawDimension>("blade");
  const root = difference<HandToolDrawDimension>(blade, quantity("tineLength"));
  const tines: number = params.tines ?? 4;
  const strips: number = 2 * tines - 1;
  /** The line between two strips, counted from the plate's `-X` side. */
  const line = (
    index: number,
    y: IAutoMovieModelDeclaration.IBind<number, HandToolDrawDimension>,
  ): Point => ({
    x: scaled(index / strips - 0.5, quantity("bladeWidth")),
    y,
  });
  const plate: readonly Point[] = [
    line(0, 0),
    line(strips, 0),
    // Down each gap from the tine at `+X` to the one at `-X`.
    ...Array.from({ length: tines }, (_, back): readonly Point[] => {
      const left: number = 2 * (tines - 1 - back);
      const tine: readonly Point[] = [line(left + 1, blade), line(left, blade)];
      return left === 0
        ? tine
        : [...tine, line(left, root), line(left - 1, root)];
    }).flat(),
  ];
  const handle = declareToolHandle(difference(quantity("length"), blade), {
    steel: true,
    precision: true,
  });
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "fork",
    draw: drawHandTool("fork", params, seed),
    parts: [
      handle.part,
      {
        ...extrudedPart("tines", plate, quantity("sheet"), "#b9bcc0"),
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "tines", align: { y: "min" } },
      },
    ],
    sites: [
      handle.site,
      {
        id: "face",
        kind: "surface",
        direction: "along",
        at: { part: "tines", align: { y: "max" } },
      },
    ],
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  };
}
