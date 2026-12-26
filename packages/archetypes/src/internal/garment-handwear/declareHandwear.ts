import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandwear as Hand } from "../../models/garment/AutoMovieArchetypeHandwear";
import { declareStrip } from "../garment-assembly/declareStrip";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";

/** Walk the thumb side first, then the finger roots from index to little finger. */
export function declareHandwear(location: IAutoMovieCompilerLocation | undefined, params: Hand.IParams): D {
  const { kind, side, palm, thumbBase, thumb, fingers, allowance, density, fabric, spacing } = params;
  const width: number = fingers.reduce((total, digit) => total + digit.width, 0);
  const mirror: boolean = side === "left";
  const count: number = kind === "mitten" ? 1 : 4;
  const limits: IAutoMovieGarmentLimit[] = [
    { path: "fingers", value: fingers.length, minimum: count, maximum: count, reason: "each finger or shared pouch needs a root" },
    { path: "thumbBase", value: thumbBase, above: 0, below: palm - thumb.width, reason: "the thumb opens between wrist and knuckles" },
    { path: "allowance", value: allowance, minimum: 0, reason: "the cut encloses the seam" },
  ];
  const runs: D.IRun[] = [
    { id: "wrist", from: { x: 0, y: 0 }, opening: "wrist", allowance },
    { id: "lower", from: { x: width, y: 0 }, allowance },
    { id: "thumb", from: { x: width, y: thumbBase }, allowance },
    { id: "upper", from: { x: width, y: thumbBase + thumb.width }, allowance },
  ];
  let x: number = width;
  for (const [i, finger] of fingers.entries()) {
    runs.push({ id: `finger${i}`, from: { x, y: palm }, allowance });
    x -= finger.width;
  }
  runs.push({ id: "outside", from: { x: 0, y: palm }, allowance });
  const grain = { x: 0, y: 1 };
  const pieces: D.IPiece[] = [{ id: "palm", grain, runs, mirror }, { id: "back", grain, runs, mirror: !mirror }];
  const seams: IAutoMovieGarmentSeam[] = ["lower", "upper", "outside"].map((key) =>
    sewRuns(key, "palm", "back", [key]));
  for (const [i, digit] of [thumb, ...fingers].entries()) {
    const id: string = i ? `finger${i - 1}` : "thumb";
    const path: string = i ? `fingers[${i - 1}]` : "thumb";
    const { width: w, length, gusset } = digit;
    limits.push(
      ...garmentLimits(path, digit, ["width", "length"], { above: 0, reason: "each digit has positive dimensions" }),
      { path: `${path}.gusset`, value: gusset, above: 0, below: length, reason: "the gusset tapers to both ends" },
    );
    const front: string = `${id}.palm`;
    const back: string = `${id}.back`;
    for (const face of ["palm", "back"]) {
      const panel: string = `${id}.${face}`;
      pieces.push(...declareStrip({
        id: panel, width: w, length, allowance, mirror: face === "palm" ? mirror : !mirror,
        free: { top: kind === "fingerless" ? `${id}.tip` : undefined },
      }).pieces);
      seams.push(sewRuns(panel, face, panel, [id], ["bottom"]));
    }
    if (kind !== "fingerless") seams.push(sewRuns(`${id}.tip`, front, back, ["top"]));
    // Each half of the diamond's edge has half the seam length.
    if (gusset >= length || gusset <= 0) continue;
    const rise: number = Math.sqrt((length - gusset) * (length + gusset));
    for (const edge of ["left", "right"]) {
      const panel: string = `${id}.${edge}`;
      const other: string = edge === "left" ? "right" : "left";
      pieces.push({
        id: panel, grain, mirror,
        runs: [
          { id: "right", from: { x: 0, y: 0 }, through: [{ x: gusset / 2, y: rise / 2 }], allowance },
          { id: "left", from: { x: 0, y: rise }, through: [{ x: -gusset / 2, y: rise / 2 }], allowance },
        ],
      });
      seams.push(sewRuns(`${panel}.palm`, front, panel, [edge], [other]),
        sewRuns(`${panel}.back`, back, panel, [edge], [edge]));
    }
  }
  return {
    type: "garment", location, id: "handwear", name: kind, density, fabric, spacing,
    pieces, seams, limits, holds: [{ opening: "wrist" }],
    sites: [{ type: "socket", id: "mouth", at: { type: "opening", opening: "wrist" }, depth: palm }],
  };
}
