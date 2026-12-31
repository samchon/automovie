import { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypeGarmentDraft } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import type { AutoMovieArchetypeFootwear } from "../../../../../templates/garments/AutoMovieArchetypeFootwear";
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
    free?: AutoMovieArchetypeGarmentPiece.IStrip["free"],
  ): AutoMovieArchetypeGarmentPiece.IBlock =>
    AutoMovieArchetypeGarmentPiece.strip({ id, width, length: depth, allowance, fabric: cloth, free });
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
  return AutoMovieArchetypeGarmentDraft.draft(location, {
    id: "footwear", density, fabric, spacing,
    figures: [{ id: "vamp", value: vamp }],
    parts: [
      strip("sole", length, params.sole),
      AutoMovieArchetypeGarmentPiece.panel(quarter("left")), AutoMovieArchetypeGarmentPiece.panel(quarter("right")),
      strip("toe", height),
      strip("counter", height, params.counter, { top: "mouth" }),
      strip("vamp", vamp),
      strip("tongue", tongue, undefined, { left: "mouth", right: "mouth", top: "mouth" }),
      ...(params.fastenings ?? []),
    ],
    seams: [
      ...AutoMovieArchetypeGarmentSeam.sew({ id: "toe", a: "sole", b: "toe", runs: ["top"], others: ["bottom"] }).seams!,
      ...AutoMovieArchetypeGarmentSeam.sew({ id: "heel", a: "sole", b: "counter", runs: ["bottom"] }).seams!,
      ...AutoMovieArchetypeGarmentSeam.sew({ id: "front", a: "toe", b: "vamp", runs: ["top"], others: ["bottom"] }).seams!,
      ...AutoMovieArchetypeGarmentSeam.sew({ id: "tongue", a: "vamp", b: "tongue", runs: ["top"], others: ["bottom"] }).seams!,
      ...["left", "right"].flatMap((side) => {
        const opposite: string = side === "left" ? "right" : "left";
        return [
          ...AutoMovieArchetypeGarmentSeam.sew({ id: `${side}.sole`, a: "sole", b: side, runs: [side], others: ["sole"] }).seams!,
          ...AutoMovieArchetypeGarmentSeam.sew({ id: `${side}.toe`, a: "toe", b: side, runs: [side], others: ["toe"] }).seams!,
          ...AutoMovieArchetypeGarmentSeam.sew({ id: `${side}.heel`, a: "counter", b: side, runs: [opposite], others: ["heel"] }).seams!,
          ...AutoMovieArchetypeGarmentSeam.sew({ id: `${side}.vamp`, a: "vamp", b: side, runs: [side], others: ["vamp"] }).seams!,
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
