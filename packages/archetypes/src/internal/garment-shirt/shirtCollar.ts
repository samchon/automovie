import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import { AutoMovieArchetypeGarmentClosure as Closure } from "../../models/garment/AutoMovieArchetypeGarmentClosure";
import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { GARMENT_FASTENERS } from "../garment-pattern/GARMENT_FASTENERS";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";
import { SIMON_COLLAR } from "./SIMON_COLLAR";
import { neckReach } from "./neckReach";
import { shirtLeaf } from "./shirtLeaf";
import { shirtStand } from "./shirtStand";

const SIDES = ["left", "right"] as const;

/**
 * A standing band with one button and a leaf on top of it, each cut in one piece
 * from the wearer's left end round the back to the right one.
 *
 * The band runs along the whole neckline, `<side>.neckline` from the centre back to
 * the centre front, and the leaf along the band. The leaf starts turned down over the
 * band. It reads the figure `back.shoulderRise` of the shirt. It shows its inner side, so its sites are stated there.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): two cloths, both
 *   interlined
 */
export function shirtCollar(
  params: Pick<
    Shirt.IDraft,
    "left" | "right" | "torso" | "halfNeck" | "allowance" | "segments" | "plies" | "button"
  >,
  collar: Shirt.ICollar,
  /** How far both ends of the band lap past the centre front. */
  lap?: number,
): IGarmentPart {
  const { standHeight, leafWidth, spacing } = collar;
  const shape: Shirt.ILeaf = { ...SIMON_COLLAR, ...collar.leaf };
  const plies: number = params.plies?.collar ?? PLIES;
  const allowance: number = params.allowance.neck;
  // The turned leaf's edge starts as high above the neck's side points as the band
  // is wide, clear of the shoulders.
  const placement = (above: number) => ({
    translation: {
      x: 0,
      y: { at: above, plus: { "collar.width": 1, "back.shoulderRise": 1 } },
      z: GARMENT_STAND.collar.back,
    },
    around: "neck" as const,
  });
  const button = params.button ?? GARMENT_FASTENERS.shirtButton;
  const fine = spacing === undefined ? {} : { spacing };
  const end = (side: "left" | "right"): IAutoMovieGarmentDeclaration.IPoint => ({
    x: { at: 0, plus: { [`${side}.neckline`]: side === "left" ? -1 : 1 } },
    y: { at: 0, plus: { "collar.height": 0.5 } },
  });
  const mount = Closure.hardware({
    site: { type: "ledge", id: "topButton", at: { type: "run", piece: "stand", run: "left" } },
    body: { ...button, offset: { ...button.offset, y: "collar.buttonY" } },
  });
  return {
    figures: [
      ...neckReach(params),
      { id: "collar.height", value: standHeight },
      { id: "collar.lap", value: lap ?? 0 },
      { id: "collar.width", value: leafWidth },
      { id: "collar.angle", value: shape.angle },
      { id: "collar.bend", value: { type: "product", values: [-1, shape.bend] } },
      { id: "collar.leftHandle", value: { type: "product", values: [-1, shape.handle] } },
      { id: "collar.leftHinge", value: { type: "product", values: [-1, shape.hinge] } },
      { id: "collar.flare", value: shape.flare },
      { id: "collar.buttonY", value: {
        type: "sum", values: [button.offset?.y ?? 0, { type: "product", values: [-1, "collar.lap"] }],
      } },
    ],
    unknowns: SIDES.flatMap((side) => ["neckline", "leaf"].map((name) => ({
      id: `${side}.${name}`, from: params.halfNeck, below: `${side}.neckReach`,
    }))),
    solve: SIDES.flatMap((side) => [
      {
        unknowns: [`${side}.neckline`],
        lengths: [{
          runs: [{ piece: "stand", run: `bottom.${side}` }],
          equals: { runs: ["placket", "front", "back"].map((name) => ({ piece: `${side}.${name}`, run: "neck" })) },
        }],
      },
      {
        unknowns: [`${side}.leaf`],
        lengths: [{
          runs: [{ piece: "leaf", run: `bottom.${side}` }],
          equals: { runs: [{ piece: "stand", run: `top.${side}` }] },
        }],
      },
    ]),
    pieces: [
      { ...shirtStand({ height: standHeight, lapped: lap !== undefined, allowance, segments: params.segments }), ...fine, plies,
        placement: { ...placement(0), turn: { y: 180 } } },
      { ...shirtLeaf({ shape, width: leafWidth, allowance, segments: params.segments }), ...fine, plies,
        placement: { ...placement(standHeight), turn: { x: 180, y: 180 }, layer: 1 } },
    ],
    seams: [
      ...SIDES.map((side) => sewNeckline(side, lap !== undefined)),
      ...SIDES.map((side) => sewRuns(`${side}.fold`, "leaf", "stand", [`bottom.${side}`], [`top.${side}`])),
    ],
    // The leaf turns down over the stand along the seam between them.
    folds: [{
      id: "fold", piece: "leaf", points: { runs: SIDES.map((side) => `bottom.${side}`) }, degrees: 180,
    }],
    closures: [{ id: "collar", left: { panel: "stand", point: end("left") }, right: { panel: "stand", point: end("right") } }],
    sites: [
      ...(
        [
          ["leftCollar", "top.left"],
          ["rightCollar", "top.right"],
          ["backCollar", "top"],
        ] as const
      ).map(
        ([id, run]): IAutoMovieGarmentSite => ({
          type: "ledge",
          id,
          side: "inner",
          at: { type: "run", piece: "leaf", run },
        }),
      ),
      ...mount.sites!,
    ],
    solids: mount.solids,
    limits: [
      ...garmentLimits("collar", { standHeight, leafWidth }, ["standHeight", "leafWidth"], {
        above: 0,
        reason: "a collar stands up and turns down",
      }),
      ...(spacing === undefined ? [] : [
        { path: "collar.spacing", value: spacing, above: 0, reason: "a measure is positive" },
      ]),
    ],
  };
}

/** Two cloths with an interlining between them, as the source's cut list states for the stand. */
const PLIES: number = 3;

/** Half of the band against the neckline, the left one from its end to the centre back and the right one back. */
function sewNeckline(
  side: "left" | "right",
  lapped: boolean,
): IAutoMovieGarmentSeam {
  const band: string[] = [...(lapped ? [`lap.${side}`] : []), `bottom.${side}`];
  const neck: [string, string][] = [
    ...(lapped ? [["placket", "lap"] as [string, string]] : []),
    ["placket", "neck"],
    ["front", "neck"],
    ["back", "neck"],
  ];
  if (side === "right") {
    band.reverse();
    neck.reverse();
  }
  return {
    id: `${side}.neckline`,
    a: band.map((edge) => ({ panel: "stand", edge, from: 0, to: 1 })),
    b: neck.map(([name, edge]) => ({
      panel: `${side}.${name}`,
      edge,
      from: 1,
      to: 0,
    })),
  };
}
