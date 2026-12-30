import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandwear as Hand } from "../../models/garment/AutoMovieArchetypeHandwear";
import { declareStrip } from "../garment-assembly/declareStrip";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";

/** The parts of a hand that the four stalls go round, in the order of the finger roots. */
const FINGERS: readonly string[] = ["Index", "Middle", "Ring", "Little"];

/** Walk the thumb side first, then the finger roots from index to little finger. */
export function declareHandwear(
  location: IAutoMovieCompilerLocation | undefined,
  params: Hand.IParams,
): D {
  const { kind, side, palm, thumbBase, thumb, fingers, allowance, density, fabric, spacing } = params;
  const width: number = fingers.reduce(
    (total, digit) => total + digit.width,
    0,
  );
  const mirror: boolean = side === "left";
  /** The way of the thumb across a part of this hand, which looks where the palm does. */
  const out: number = side === "left" ? -1 : 1;
  const hand: string = `${side}Hand`;
  /** Before or behind a part, facing away from it. */
  const face = (
    around: string,
    before: boolean,
    wide: number,
    level: number,
  ): D.IPlacement => ({
    around,
    within: true,
    pivot: { x: wide / 2, y: 0 },
    translation: { x: 0, y: level, z: before ? wide : -wide },
    turn: { y: before ? 0 : 180 },
  });
  const count: number = kind === "mitten" ? 1 : 4;
  const limits: IAutoMovieGarmentLimit[] = [
    {
      path: "fingers",
      value: fingers.length,
      minimum: count,
      maximum: count,
      reason: "each finger or shared pouch needs a root",
    },
    {
      path: "thumbBase",
      value: thumbBase,
      above: 0,
      below: palm - thumb.width,
      reason: "the thumb opens between wrist and knuckles",
    },
    {
      path: "allowance",
      value: allowance,
      minimum: 0,
      reason: "the cut encloses the seam",
    },
  ];
  const runs: D.IRun[] = [
    // Each face needs a bend between its two seams, even on the coarsest cut.
    { id: "wrist", from: { x: 0, y: 0 }, through: [{ x: width / 2, y: 0 }], opening: "wrist", allowance },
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
  const pieces: D.IPiece[] = [
    { id: "palm", grain, runs, mirror, placement: face(hand, true, width, 0) },
    {
      id: "back",
      grain,
      runs,
      mirror: !mirror,
      placement: face(hand, false, width, 0),
    },
  ];
  const unknowns: D.IUnknown[] = [];
  const solve: D.IFitting[] = [];
  const seams: IAutoMovieGarmentSeam[] = ["lower", "upper", "outside"].map(
    (key) => sewRuns(key, "palm", "back", [key]),
  );
  for (const [i, digit] of [thumb, ...fingers].entries()) {
    const id: string = i ? `finger${i - 1}` : "thumb";
    const path: string = i ? `fingers[${i - 1}]` : "thumb";
    const { width: w, length, gusset, root = 0 } = digit;
    // The shared pouch goes on along the hand.
    const [around, level]: readonly [string, number] = i && kind === "mitten"
      ? [hand, palm]
      : [`${side}${i ? FINGERS[i - 1] : "Thumb"}`, root];
    limits.push(
      ...garmentLimits(path, digit, ["width", "length"], { above: 0, reason: "each digit has positive dimensions" }),
      {
        path: `${path}.gusset`,
        value: gusset,
        above: 0,
        below: length,
        reason: "the gusset tapers to both ends",
      },
    );
    const front: string = `${id}.palm`;
    const back: string = `${id}.back`;
    for (const part of ["palm", "back"]) {
      const panel: string = `${id}.${part}`;
      pieces.push(...declareStrip({
        id: panel, width: w, length, allowance, mirror: part === "palm" ? mirror : !mirror,
        placement: face(around, part === "palm", w, level),
        free: { top: kind === "fingerless" ? `${id}.tip` : undefined },
      }, kind === "fingerless" ? ["top"] : []).pieces);
      seams.push(sewRuns(panel, part, panel, [id], ["bottom"]));
    }
    if (kind !== "fingerless")
      seams.push(sewRuns(`${id}.tip`, front, back, ["top"]));
    // Both diamonds share one rise. Fit one folded edge to its stall.
    if (gusset >= length || gusset <= 0) continue;
    const rise: string = `${id}.rise`;
    unknowns.push({ id: rise, from: length / 2, below: length });
    solve.push({
      unknowns: [rise],
      lengths: [{
        runs: [{ piece: `${id}.left`, run: "right" }],
        equals: { runs: [{ piece: front, run: "left" }] },
      }],
    });
    const middle: D.Coordinate = { at: 0, plus: { [rise]: 0.5 } };
    for (const edge of ["left", "right"]) {
      const panel: string = `${id}.${edge}`;
      const other: string = edge === "left" ? "right" : "left";
      const way: number = edge === "right" ? out : -out;
      pieces.push({
        id: panel,
        grain,
        mirror,
        placement: {
          around,
          within: true,
          translation: { x: way * w, y: level, z: 0 },
          turn: { y: way * 90 },
        },
        runs: [
          {
            id: "right",
            from: { x: 0, y: 0 },
            through: [{ x: gusset / 2, y: middle }],
            allowance,
          },
          {
            id: "left",
            from: { x: 0, y: { at: 0, plus: { [rise]: 1 } } },
            through: [{ x: -gusset / 2, y: middle }],
            allowance,
          },
        ],
      });
      seams.push(
        sewRuns(`${panel}.palm`, front, panel, [edge], [other]),
        sewRuns(`${panel}.back`, back, panel, [edge], [edge]),
      );
    }
  }
  return {
    type: "garment",
    location,
    id: "handwear",
    name: kind,
    density,
    fabric,
    spacing,
    unknowns,
    solve,
    pieces,
    seams,
    limits,
    holds: [{ opening: "wrist", around: hand }],
    sites: [
      {
        type: "socket",
        id: "mouth",
        at: { type: "opening", opening: "wrist" },
        depth: palm,
      },
    ],
  };
}
