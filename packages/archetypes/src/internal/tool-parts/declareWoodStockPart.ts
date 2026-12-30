import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWoodStock } from "../../models/props/tool/AutoMovieArchetypeWoodStock";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/** The lesser sizes of a sawhorse, as estimated shares of its greater ones. */
const LESSER = { legSpan: 0.8, rungRise: 0.3, rungDiameter: 0.7 } as const;

/** Depth of the line along which a board is cut, metres; an estimate of a saw's kerf. */
const KERF: number = 0.002;

/** A board that lies along `X`, or the sawhorse that carries it. */
export function declareWoodStockPart(
  params: AutoMovieArchetypeWoodStock.IPartParams,
  reference: typeof AutoMovieArchetypeWoodStock.REFERENCE,
): IAutoMoviePartAssembly {
  return params.kind === "sawhorse"
    ? sawhorse(params, reference.sawhorse)
    : board(params, reference.board);
}

/** A board measured from its `+X` end. A line across it parts it in two pieces that hold together. */
function board(
  params: AutoMovieArchetypeWoodStock.IBoardPartParams,
  { cut: _cut, hold: _hold, ...reference }: (typeof AutoMovieArchetypeWoodStock.REFERENCE)["board"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { length, width, thickness } = size;
  const { cut, hold } = params;
  const end: Measure = scaled<string>(0.5, length);
  const line: Measure = cut === undefined ? end : difference<string>(end, cut);
  const kept: Measure = cut === undefined ? length : difference<string>(length, cut);
  const middle: Measure = scaled<string>(0.5, sum<string>(line, scaled<string>(-1, end)));
  const half: Measure = scaled<string>(0.5, thickness);
  const matter = { matter: "wood" } as const;
  const offcut: Pick<IObjectPart.IPlaced, "on"> = cut === undefined ? {} : { on: "cut" };
  const face = (at: Measure, turn: IObjectPart.Turn): IObjectPart.ISite => ({
    ...matter,
    at: [at, half, 0],
    turn,
    surface: { type: "rectangle", width, depth: thickness },
  });
  // What cuts along the line parts the two pieces, which hold still on it until then.
  const parting: Pick<IObjectPart, "moves" | "rig"> =
    cut === undefined
      ? {}
      : {
          moves: { cut: { type: "hinge", range: [0, 0], at: [line, half, 0] } },
          rig: { loose: [{ type: "joints", id: "wood", joints: ["cut"] }] },
        };
  const grip = (distance: Measure): IObjectPart.ISite => ({
    ...matter,
    at: [difference<string>(end, distance), thickness, 0],
    turn: OBJECT_TURNS.X_TO_POS_Z,
    surface: { type: "point" },
  });
  // The cut line belongs to the retained board. Both carriers use the same rest frame.
  const groups: IObjectPart.IGroup[] = [];
  if (cut !== undefined && hold !== undefined) {
    const onOffcut = { operator: ">", left: cut, right: hold } as const;
    const count = { name: "grip", value: 1, least: 1, reason: "One piece carries the grip." };
    groups.push(
      { index: "held", count, enabled: onOffcut, each: { sites: { grip: { ...grip(hold), ...offcut } } } },
      {
        index: "held",
        count,
        enabled: difference<never>(1, onOffcut),
        each: { sites: { grip: grip(hold) } },
      },
    );
  }
  const assembly = declareObjectPart({
    kg,
    groups,
    pieces: dressPieces(
      {
        board: boxPiece([kept, thickness, width], { ...matter, at: [middle, half, 0] }),
        ...(cut !== undefined
          ? {
              offcut: boxPiece([cut, thickness, width], {
                ...matter,
                ...offcut,
                at: [difference<string>(end, scaled<string>(0.5, cut)), half, 0],
              }),
            }
          : {}),
      },
      [[/./, PROP_DRESSES.timberX]],
    ),
    ...parting,
    sites: {
      top: {
        ...matter,
        at: [middle, thickness, 0],
        surface: { type: "rectangle", width: kept, depth: width },
      },
      measureEnd: { ...face(end, OBJECT_TURNS.Y_TO_POS_X), ...offcut },
      farEnd: face(scaled<string>(-1, end), OBJECT_TURNS.Y_TO_NEG_X),
      ...(cut !== undefined
        ? {
            cutLine: {
              ...matter,
              at: [line, thickness, 0],
              turn: OBJECT_TURNS.X_TO_POS_Z,
              surface: { type: "rectangle", width, depth: KERF },
            } as const,
          }
        : {}),
      ...(cut === undefined && hold !== undefined ? { grip: grip(hold) } : {}),
      edge: {
        ...matter,
        at: [middle, half, scaled<string>(0.5, width)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width: kept, depth: thickness },
      },
    },
  });
  if (cut === undefined && hold === undefined) return assembly;
  const base = assembly.uses[assembly.base]!;
  return {
    ...assembly,
    uses: {
      ...assembly.uses,
      [assembly.base]: {
        ...base,
        bindings: { length },
        draw: {
          family: "woodStock",
          units: { length: "m", cut: "m", hold: "m" },
          fixed: { cut, hold },
          limits: {
            length: {
              unit: "m", minimum: 0, maximum: null, open: "minimum", required: true,
              source: "The tape runs along the board.",
            },
            cut: {
              unit: "m", minimum: 0, maximum: "length", open: "both",
              source: "The cut leaves wood on both sides.",
            },
            hold: {
              unit: "m", minimum: 0, maximum: "length", open: "minimum",
              source: "The hand holds the board in from the measured end.",
            },
          },
        },
      },
    },
  };
}

/** A beam along `X` on two pairs of legs that lean apart, each pair with a rung. */
function sawhorse(
  params: AutoMovieArchetypeWoodStock.ISawhorsePartParams,
  { legSpan: _legSpan, rungRise: _rungRise, rungDiameter: _rungDiameter, ...reference }: AutoMovieArchetypeWoodStock.ISawhorseMeasures,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [
    params.legSpan,
    params.rungRise,
    params.rungDiameter,
  ]);
  const { height, length, width, beamDepth, legDiameter } = size;
  const apart: Measure = params.legSpan ?? scaled<string>(LESSER.legSpan, length);
  const rise: Measure = params.rungRise ?? scaled<string>(LESSER.rungRise, height);
  const rung: Measure = scaled<string>(
    0.5,
    params.rungDiameter ?? scaled<string>(LESSER.rungDiameter, legDiameter),
  );
  const radius: Measure = scaled<string>(0.5, legDiameter);
  const middle: Measure = difference<string>(height, scaled<string>(0.5, beamDepth));
  const half: Measure = scaled<string>(0.5, size.spread);
  const wood = { matter: "wood" } as const;
  const pieces: Record<string, IObjectPart.IPiece> = {
    beam: boxPiece([length, beamDepth, width], { ...wood, at: [0, middle, 0] }),
  };
  for (const [end, sign] of [["Left", 1], ["Right", -1]] as const) {
    const x: Measure = scaled<string>(scaled<string>(0.5, sign), apart);
    const beam = { part: null, offset: { x, y: middle } };
    const foot = (side: 1 | -1) => ({
      part: null,
      offset: { x, z: scaled<string>(side, half) },
      facing: { out: { x: 0, y: middle, z: scaled<string>(scaled<string>(-1, side), half) } },
    });
    const front = foot(1);
    const back = foot(-1);
    for (const [face, from] of [["Front", front], ["Back", back]] as const)
      pieces[`leg${end}${face}`] = {
        ...wood,
        shape: { type: "strut", radius, from, to: beam, rim: "from" },
      };
    pieces[`rung${end}`] = {
      ...wood,
      shape: {
        type: "strut",
        radius: rung,
        from: { ...back, reach: { y: rise } },
        to: { ...front, reach: { y: rise } },
      },
    };
  }
  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, [
      [/^beam$/, PROP_DRESSES.timberX],
      [/^leg/, ROUND_DRESSES.legFromFoot],
      [/^rung/, ROUND_DRESSES.bar],
    ]),
    sites: {
      top: {
        ...wood,
        at: [0, height, 0],
        surface: { type: "rectangle", width: length, depth: width },
      },
      beamGrip: bodyGrip([0, middle, 0], "x+y", length, scaled<string>(0.5, width), wood),
    },
  });
}
