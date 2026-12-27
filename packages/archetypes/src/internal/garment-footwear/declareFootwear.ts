import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import type { AutoMovieArchetypeFootwear as Foot } from "../../models/garment/AutoMovieArchetypeFootwear";
import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import { assembleGarment } from "../garment-assembly/assembleGarment";
import { declareStrip } from "../garment-assembly/declareStrip";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";

/** On the right quarter X runs back from the toe, on the left it runs forward. */
export function declareFootwear(
  location: IAutoMovieCompilerLocation | undefined,
  params: Foot.IParams,
): D {
  const { length, width, height, vamp, tongue, allowance, density, fabric, spacing } = params;
  const strip = (
    id: string,
    depth: number,
    cloth?: D.IPiece["fabric"],
    free?: G.IStrip["free"],
  ): G.IBlock =>
    declareStrip({ id, width, length: depth, allowance, fabric: cloth, free });
  const quarter = (id: "left" | "right"): D.IPiece => {
    const right: boolean = id === "right";
    const throat = { id: "throat", allowance, opening: "mouth" };
    const roof = { id: "vamp", allowance };
    return {
      id,
      grain: { x: 1, y: 0 },
      runs: [
        { id: "sole", from: { x: 0, y: 0 }, allowance },
        { id: right ? "heel" : "toe", from: { x: length, y: 0 }, allowance },
        { ...right ? throat : roof, from: { x: length, y: height } },
        {
          ...right ? roof : throat,
          from: { x: right ? vamp : length - vamp, y: height },
        },
        { id: right ? "toe" : "heel", from: { x: 0, y: height }, allowance },
      ],
    };
  };
  return assembleGarment(location, {
    id: "footwear", density, fabric, spacing,
    parts: [
      strip("sole", length, params.sole),
      { pieces: [quarter("left"), quarter("right")] },
      strip("toe", height),
      strip("counter", height, params.counter, { top: "mouth" }),
      strip("vamp", vamp),
      strip("tongue", tongue, undefined, { left: "mouth", right: "mouth", top: "mouth" }),
      ...(params.fastenings ?? []),
    ],
    seams: [
      sewRuns("toe", "sole", "toe", ["top"], ["bottom"]),
      sewRuns("heel", "sole", "counter", ["bottom"]),
      sewRuns("front", "toe", "vamp", ["top"], ["bottom"]),
      sewRuns("tongue", "vamp", "tongue", ["top"], ["bottom"]),
      ...["left", "right"].flatMap((side) => {
        const opposite: string = side === "left" ? "right" : "left";
        return [
          sewRuns(`${side}.sole`, "sole", side, [side], ["sole"]),
          sewRuns(`${side}.toe`, "toe", side, [side], ["toe"]),
          sewRuns(`${side}.heel`, "counter", side, [opposite], ["heel"]),
          sewRuns(`${side}.vamp`, "vamp", side, [side], ["vamp"]),
        ];
      }),
    ],
    sites: [
      { type: "socket", id: "mouth", at: { type: "opening", opening: "mouth" }, depth: height },
      { type: "ledge", id: "tongueGrip", at: { type: "run", piece: "tongue", run: "top" } },
    ],
    limits: [
      ...garmentLimits("", params, ["width", "length", "height", "tongue"], { above: 0, reason: "the upper encloses a volume" }),
      { path: "vamp", value: vamp, above: 0, below: length, reason: "the vamp leaves a throat" },
      { path: "allowance", value: allowance, minimum: 0, reason: "the seam lies inside the cut" },
    ],
  });
}
