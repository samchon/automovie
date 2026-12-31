import { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypeGarmentDraft } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandwear } from "../../../../../templates/garments/AutoMovieArchetypeHandwear";
import { garmentDifference } from "../garment-pattern/garmentDifference";
import { garmentLimits } from "../garment-pattern/garmentLimits";

/** The parts of a hand that the four stalls go round, in the order of the finger roots. */
const FINGERS: readonly string[] = ["Index", "Middle", "Ring", "Little"];

/** Walk the thumb side first, then the finger roots from index to little finger. */
export function declareHandwear(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeHandwear.IParams,
): IAutoMovieGarmentDeclaration {
  const { kind, side, palm, thumbBase, thumb, fingers, allowance, density, fabric, spacing } = params;
  const figures: IAutoMovieGarmentDeclaration.IFigure[] = [
    { id: "thumb.width", value: thumb.width },
    ...fingers.map((digit, i) => ({ id: `finger${i}.width`, value: digit.width })),
    { id: "palmWidth", value: { type: "sum", values: [0, ...fingers.map((_, i) => `finger${i}.width`)] } },
    { id: "thumbLimit", value: garmentDifference(palm, "thumb.width") },
    { id: "thumbEnd", value: { type: "sum", values: [thumbBase, "thumb.width"] } },
  ];
  const across = (id: string, times: number = 1): IAutoMovieGarmentDeclaration.Coordinate => ({ at: 0, plus: { [id]: times } });
  const width: IAutoMovieGarmentDeclaration.Coordinate = across("palmWidth");
  const mirror: boolean = side === "left";
  const hand: string = params.hand ?? `${side}Hand`;
  /** Before or behind a part, facing away from it. */
  const face = (
    around: string,
    before: boolean,
    wide: string,
    level: IAutoMovieGarmentDeclaration.Coordinate,
  ): IAutoMovieGarmentDeclaration.IPlacement => ({
    around,
    within: true,
    pivot: { x: across(wide, 0.5), y: 0 },
    translation: { x: 0, y: level, z: across(wide, before ? 1 : -1) },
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
      below: "thumbLimit",
      reason: "the thumb opens between wrist and knuckles",
    },
    {
      path: "allowance",
      value: allowance,
      minimum: 0,
      reason: "the cut encloses the seam",
    },
  ];
  const runs: IAutoMovieGarmentDeclaration.IRun[] = [
    // Each face needs a bend between its two seams, even on the coarsest cut.
    { id: "wrist", from: { x: 0, y: 0 }, through: [{ x: across("palmWidth", 0.5), y: 0 }], opening: "wrist", allowance },
    { id: "lower", from: { x: width, y: 0 }, allowance },
    { id: "thumb", from: { x: width, y: thumbBase }, allowance },
    { id: "upper", from: { x: width, y: across("thumbEnd") }, allowance },
  ];
  for (const i of fingers.keys()) {
    const start: string = i === 0 ? "palmWidth" : `finger${i}.start`;
    runs.push({ id: `finger${i}`, from: { x: across(start), y: palm }, allowance });
    if (i + 1 < fingers.length)
      figures.push({
        id: `finger${i + 1}.start`,
        value: garmentDifference(start, `finger${i}.width`),
      });
  }
  runs.push({ id: "outside", from: { x: 0, y: palm }, allowance });
  const grain = { x: 0, y: 1 };
  const pieces: IAutoMovieGarmentDeclaration.IPiece[] = [
    { id: "palm", grain, runs, mirror, placement: face(hand, true, "palmWidth", 0) },
    {
      id: "back",
      grain,
      runs,
      mirror: !mirror,
      placement: face(hand, false, "palmWidth", 0),
    },
  ];
  const unknowns: IAutoMovieGarmentDeclaration.IUnknown[] = [];
  const solve: IAutoMovieGarmentDeclaration.IFitting[] = [];
  const seams: IAutoMovieGarmentSeam[] = ["lower", "upper", "outside"].flatMap(
    (key) => AutoMovieArchetypeGarmentSeam.sew({ id: key, a: "palm", b: "back", runs: [key] }).seams!,
  );
  for (const [i, digit] of [thumb, ...fingers].entries()) {
    const id: string = i ? `finger${i - 1}` : "thumb";
    const path: string = i ? `fingers[${i - 1}]` : "thumb";
    const { length, gusset, root = 0 } = digit;
    // A shared pouch starts at the knuckles in the hand frame.
    const shared: boolean = i !== 0 && kind === "mitten";
    const around: string = shared
      ? hand
      : digit.ring ?? `${side}${i ? FINGERS[i - 1] : "Thumb"}`;
    if (shared)
      figures.push({ id: `${id}.root`, value: { type: "sum", values: [palm, root] } });
    const level: IAutoMovieGarmentDeclaration.Coordinate = shared ? across(`${id}.root`) : root;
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
    figures.push(
      { id: `${id}.gusset`, value: gusset },
      { id: `${id}.startRise`, value: { type: "product", values: [length, 0.5] } },
    );
    const front: string = `${id}.palm`;
    const back: string = `${id}.back`;
    for (const part of ["palm", "back"]) {
      const panel: string = `${id}.${part}`;
      pieces.push(...AutoMovieArchetypeGarmentPiece.strip({
        id: panel, width: `${id}.width`, length, allowance, mirror: part === "palm" ? mirror : !mirror,
        placement: face(around, part === "palm", `${id}.width`, level),
        free: { top: kind === "fingerless" ? `${id}.tip` : undefined },
      }, kind === "fingerless" ? ["top"] : []).pieces);
      seams.push(...AutoMovieArchetypeGarmentSeam.sew({ id: panel, a: part, b: panel, runs: [id], others: ["bottom"] }).seams!);
    }
    if (kind !== "fingerless")
      seams.push(...AutoMovieArchetypeGarmentSeam.sew({ id: `${id}.tip`, a: front, b: back, runs: ["top"] }).seams!);
    // Both diamonds share one rise. Fit one folded edge to its stall.
    const rise: string = `${id}.rise`;
    unknowns.push({ id: rise, from: `${id}.startRise`, below: length });
    solve.push({
      unknowns: [rise],
      lengths: [{
        runs: [{ piece: `${id}.left`, run: "right" }],
        equals: { runs: [{ piece: front, run: "left" }] },
      }],
    });
    const middle: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { [rise]: 0.5 } };
    for (const edge of ["left", "right"]) {
      const panel: string = `${id}.${edge}`;
      const other: string = edge === "left" ? "right" : "left";
      // The thumb lies on the positive X side of the right palm, mirrored on the left.
      const positive = edge === side;
      pieces.push({
        id: panel,
        grain,
        mirror,
        placement: {
          around,
          within: true,
          translation: { x: across(`${id}.width`, positive ? 1 : -1), y: level, z: 0 },
          turn: { y: positive ? 90 : -90 },
        },
        runs: [
          {
            id: "right",
            from: { x: 0, y: 0 },
            through: [{ x: across(`${id}.gusset`, 0.5), y: middle }],
            allowance,
          },
          {
            id: "left",
            from: { x: 0, y: { at: 0, plus: { [rise]: 1 } } },
            through: [{ x: across(`${id}.gusset`, -0.5), y: middle }],
            allowance,
          },
        ],
      });
      seams.push(
        ...AutoMovieArchetypeGarmentSeam.sew({ id: `${panel}.palm`, a: front, b: panel, runs: [edge], others: [other] }).seams!,
        ...AutoMovieArchetypeGarmentSeam.sew({ id: `${panel}.back`, a: back, b: panel, runs: [edge], others: [edge] }).seams!,
      );
    }
  }
  return AutoMovieArchetypeGarmentDraft.draft(location, {
    id: "handwear",
    name: kind,
    density,
    fabric,
    spacing,
    figures,
    unknowns,
    solve,
    parts: pieces.map(AutoMovieArchetypeGarmentPiece.panel),
    seams,
    limits,
    holds: [{
      opening: "wrist",
      around: hand,
      ...(params.wristDepth !== undefined && { depth: params.wristDepth }),
    }],
    passages: params.passages,
    sites: [
      {
        type: "socket",
        id: "mouth",
        at: { type: "opening", opening: "wrist" },
        depth: palm,
      },
    ],
  });
}
