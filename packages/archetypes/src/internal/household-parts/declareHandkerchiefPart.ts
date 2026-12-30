import type { IAutoMovieModelCoupling, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHandkerchief } from "../../models/props/household/AutoMovieArchetypeHandkerchief";
import { quotient } from "../authored-measures/quotient";
import { sum } from "../authored-measures/sum";
import { MEASURE } from "../authored-measures/MEASURE";
import { HANDKERCHIEF_COLOR } from "../handkerchief/HANDKERCHIEF_COLOR";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareLoosePart } from "../object-parts/declareLoosePart";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { product } from "../object-parts/product";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { clothPinch } from "./clothPinch";
import { flatPanel } from "./flatPanel";
import { limpSheet } from "./limpSheet";

type Measure = IObjectPart.Measure;

const { times } = MEASURE;

/** The eight layers of a square folded in half three times. */
const LAYERS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

/** The folds of the packet and which layer each carries, matching `createHandkerchiefArchetype`. */
const FOLDS = [
  { id: "quarterFold", step: 0, edge: "right", at: 4, turns: 1, layer: 7, rides: undefined },
  { id: "quarterFoldOver", step: 0, edge: "right", at: 4, turns: 1, layer: 4, rides: "halfFold" },
  { id: "halfFold", step: 1, edge: "left", at: 2, turns: -1, layer: 3, rides: undefined },
  { id: "lengthFold1", step: 2, edge: "back", at: 1, turns: -1, layer: 1, rides: undefined },
  { id: "lengthFold2", step: 2, edge: "back", at: 3, turns: 1, layer: 2, rides: "halfFold" },
  { id: "lengthFold3", step: 2, edge: "back", at: 5, turns: -1, layer: 5, rides: "quarterFoldOver" },
  { id: "lengthFold4", step: 2, edge: "back", at: 7, turns: 1, layer: 6, rides: "quarterFold" },
] as const;

/** Corner pinch facing out along `(+X, 0, +Z)` with `+X` along `(+X, 0, -Z)`. */
const CORNER = { out: [1, 0, 1], along: [1, 0, -1] } as const;

/**
 * A square handkerchief: folded in eighths with channel `opened` unfolding the seven hinges,
 * or one limp square sheet when `sheet` is supplied.
 */
export function declareHandkerchiefPart(
  params: AutoMovieArchetypeHandkerchief.IPartParams,
  reference: typeof AutoMovieArchetypeHandkerchief.REFERENCE,
): IAutoMoviePartAssembly {
  const side: Measure = params.sideLength ?? reference.sideLength;
  const thickness: Measure = params.thickness ?? reference.thickness;
  const arealMass: Measure = params.arealMass ?? reference.arealMass;
  const color: string = params.color ?? HANDKERCHIEF_COLOR;
  if (params.sheet !== undefined) {
    return declareLoosePart({
      ...flatPanel([side, thickness, side], arealMass),
      ...limpSheet(params.sheet),
      color,
      drawing: APPARATUS_DRESSES.matY,
      sites: {
        centerDab: {
          at: [0, thickness, 0],
          surface: { type: "rectangle", width: side, depth: side },
          matter: "fabric",
        },
        middlePinch: clothPinch([0, thickness, 0], times(2, thickness)),
        cornerPinch: clothPinch(
          [times(0.5, side), times(0.5, thickness), times(0.5, side)],
          thickness,
          CORNER,
        ),
      },
    });
  }

  const across: Measure = times(0.25, side);
  const deep: Measure = times(0.5, side);
  const stack: Measure = times(LAYERS.length, thickness);
  const middle: Measure = times(0.5, stack);
  const layerKg: Measure = product<string>(arealMass, across, deep);
  const carrierOf: ReadonlyMap<number, string> = new Map(FOLDS.map(({ layer, id }) => [layer, id]));
  const pieces: Record<string, IObjectPart.IPiece> = {};
  for (const layer of LAYERS) {
    const on: string | undefined = carrierOf.get(layer);
    pieces[`layer-${layer}`] = boxPiece([across, thickness, deep], {
      matter: "fabric",
      color,
      kg: layerKg,
      at: [0, times(sum<never>(layer, 0.5), thickness), 0],
      ...(on !== undefined ? { on } : {}),
    });
  }
  const steps = 3;
  const moves: Record<string, IObjectPart.IMove> = {};
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];
  for (const { id, step, edge, at, turns, rides } of FOLDS) {
    const foldAt: IObjectPart.Point =
      edge === "back"
        ? [0, times(at, thickness), times(-0.5, deep)]
        : [times(edge === "left" ? 0.5 : -0.5, across), times(at, thickness), 0];
    const foldTurn: IObjectPart.Turn =
      edge === "back"
        ? turns === 1
          ? OBJECT_TURNS.Y_TO_POS_X
          : OBJECT_TURNS.Y_TO_NEG_X
        : turns === 1
          ? OBJECT_TURNS.Y_TO_POS_Z
          : OBJECT_TURNS.Y_TO_NEG_Z;
    moves[id] = {
      type: "hinge",
      range: [0, 180],
      drive: "follower",
      at: foldAt,
      turn: foldTurn,
      ...(rides !== undefined ? { on: rides } : {}),
    };
    couplings.push({
      type: "table",
      id: `${id}#opening`,
      leader: { of: "opened" },
      follower: { of: id },
      rows: [
        ...(step > 0 ? [{ leader: 0, follower: 0 }] : []),
        { leader: quotient<never>(step, steps), follower: 0 },
        { leader: quotient<never>(sum<never>(step, 1), steps), follower: 180 },
        ...(step < 2 ? [{ leader: 1, follower: 180 }] : []),
      ],
    });
  }
  return declareObjectPart({
    pieces: dressPieces(pieces, [[/./, APPARATUS_DRESSES.sheetY]]),
    moves,
    sites: {
      centerDab: {
        at: [0, stack, 0],
        surface: { type: "rectangle", width: across, depth: deep },
        matter: "fabric",
      },
      middlePinch: clothPinch(
        [times(0.5, across), thickness, times(-0.5, deep)],
        times(2, thickness),
      ),
      cornerPinch: clothPinch([times(0.5, across), middle, times(0.5, deep)], stack, CORNER),
      grip: {
        at: [0, middle, times(0.5, deep)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "span", length: across, radius: times(0.5, stack) },
        matter: "fabric",
      },
      pocketFold: {
        at: [0, middle, times(-0.5, deep)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width: across, depth: stack },
        matter: "fabric",
      },
    },
    rig: {
      channels: [{ id: "opened", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
      couplings,
    },
  });
}
