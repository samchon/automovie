import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import type { AutoMovieArchetypeHeadwear as Head } from "../../models/garment/AutoMovieArchetypeHeadwear";
import { declareStrip } from "../garment-assembly/declareStrip";
import { garmentCount } from "../garment-pattern/garmentCount";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";

export function declareHeadwear(
  location: IAutoMovieCompilerLocation | undefined,
  params: Head.IParams,
): D {
  const { girth, band, crown, gores, allowance, density, fabric, spacing, brim, ears } = params;
  const width: number = girth / gores;
  const pieces: D.IPiece[] = [];
  const seams: IAutoMovieGarmentSeam[] = [];
  for (let i = 0; Number.isInteger(gores) && i < gores; ++i) {
    const id: string = `gore${i}`;
    const base: string = `band${i}`;
    const next: number = (i + 1) % gores;
    const depth: number | undefined = i === 0
      ? brim
      : i === 1 || next === 0
        ? ears
        : undefined;
    pieces.push({
      id, grain: { x: 0, y: 1 },
      runs: [
        { id: "base", from: { x: 0, y: 0 }, allowance },
        { id: "right", from: { x: width, y: 0 }, allowance },
        { id: "left", from: { x: width / 2, y: crown }, allowance },
      ],
    }, ...declareStrip({
      id: base, width, length: band, allowance, fabric: params.bandFabric,
      free: { bottom: depth === undefined ? "mouth" : undefined },
    }).pieces);
    seams.push(
      sewRuns(id, id, `gore${next}`, ["right"], ["left"]),
      sewRuns(base, base, `band${next}`, ["right"], ["left"]),
      sewRuns(`${base}.top`, base, id, ["top"], ["base"]),
    );
    if (depth === undefined) continue;
    const extension: string = i === 0
      ? "brim"
      : i === 1
        ? "leftEar"
        : "rightEar";
    pieces.push(...declareStrip({
      id: extension, width, length: depth, allowance,
      free: { left: "mouth", right: "mouth", bottom: "mouth" },
    }).pieces);
    seams.push(sewRuns(extension, base, extension, ["bottom"], ["top"]));
  }
  return {
    type: "garment",
    name: "headwear",
    id: "headwear",
    location,
    density,
    fabric,
    spacing,
    pieces,
    seams,
    holds: [{ opening: "mouth" }],
    sites: [
      {
        type: "socket",
        id: "mouth",
        at: { type: "opening", opening: "mouth" },
        depth: crown + band,
      },
    ],
    limits: [
      ...garmentLimits("", params, ["girth", "band", "crown"], { above: 0, reason: "a panel has positive dimensions" }),
      {
        path: "allowance",
        value: allowance,
        minimum: 0,
        reason: "the cut encloses the seam",
      },
      garmentCount("gores", gores, 4),
      ...(brim === undefined ? [] : [{ path: "brim", value: brim, above: 0, reason: "the brim projects" }]),
      ...(ears === undefined ? [] : [{ path: "ears", value: ears, above: 0, reason: "ear panels have depth" }]),
    ],
  };
}
