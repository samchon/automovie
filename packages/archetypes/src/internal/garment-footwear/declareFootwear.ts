import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import type { AutoMovieArchetypeFootwear } from "../../models/garment/AutoMovieArchetypeFootwear";
import { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";
import { garmentLimits } from "../garment-pattern/garmentLimits";

/** On the right quarter X runs back from the toe, on the left it runs forward. */
export function declareFootwear(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeFootwear.IParams,
): IAutoMovieGarmentDeclaration {
  const { length, width, height, vamp, tongue, allowance, density, fabric, spacing } = params;
  const strip = (
    id: string,
    depth: number,
    cloth?: IAutoMovieGarmentDeclaration.IPiece["fabric"],
    free?: AutoMovieArchetypeGarment.IStrip["free"],
  ): AutoMovieArchetypeGarment.IBlock =>
    AutoMovieArchetypeGarment.strip({ id, width, length: depth, allowance, fabric: cloth, free });
  const quarter = (id: "left" | "right"): IAutoMovieGarmentDeclaration.IPiece => {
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
          from: { x: right ? vamp : { at: length, plus: { vamp: -1 } }, y: height },
        },
        { id: right ? "toe" : "heel", from: { x: 0, y: height }, allowance },
      ],
    };
  };
  return AutoMovieArchetypeGarment.draft(location, {
    id: "footwear", density, fabric, spacing,
    figures: [{ id: "vamp", value: vamp }],
    parts: [
      strip("sole", length, params.sole),
      AutoMovieArchetypeGarment.panel(quarter("left")), AutoMovieArchetypeGarment.panel(quarter("right")),
      strip("toe", height),
      strip("counter", height, params.counter, { top: "mouth" }),
      strip("vamp", vamp),
      strip("tongue", tongue, undefined, { left: "mouth", right: "mouth", top: "mouth" }),
      ...(params.fastenings ?? []),
    ],
    seams: [
      ...AutoMovieArchetypeGarment.sew({ id: "toe", a: "sole", b: "toe", runs: ["top"], others: ["bottom"] }).seams!,
      ...AutoMovieArchetypeGarment.sew({ id: "heel", a: "sole", b: "counter", runs: ["bottom"] }).seams!,
      ...AutoMovieArchetypeGarment.sew({ id: "front", a: "toe", b: "vamp", runs: ["top"], others: ["bottom"] }).seams!,
      ...AutoMovieArchetypeGarment.sew({ id: "tongue", a: "vamp", b: "tongue", runs: ["top"], others: ["bottom"] }).seams!,
      ...["left", "right"].flatMap((side) => {
        const opposite: string = side === "left" ? "right" : "left";
        return [
          ...AutoMovieArchetypeGarment.sew({ id: `${side}.sole`, a: "sole", b: side, runs: [side], others: ["sole"] }).seams!,
          ...AutoMovieArchetypeGarment.sew({ id: `${side}.toe`, a: "toe", b: side, runs: [side], others: ["toe"] }).seams!,
          ...AutoMovieArchetypeGarment.sew({ id: `${side}.heel`, a: "counter", b: side, runs: [opposite], others: ["heel"] }).seams!,
          ...AutoMovieArchetypeGarment.sew({ id: `${side}.vamp`, a: "vamp", b: side, runs: [side], others: ["vamp"] }).seams!,
        ];
      }),
    ],
    passages: params.passages,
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
