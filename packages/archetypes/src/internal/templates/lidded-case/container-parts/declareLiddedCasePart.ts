import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeLiddedCase } from "../../../../templates/props/AutoMovieArchetypeLiddedCase";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { LIDDED_CASE_BUILD } from "../container-geometry/LIDDED_CASE_BUILD";
import { LIDDED_CASE_MODELS } from "../container-geometry/LIDDED_CASE_MODELS";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { boxSites } from "../object-parts/boxSites";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { openBoxPieces } from "../object-parts/openBoxPieces";
import { ownSizes } from "../object-parts/ownSizes";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const SIDES = [
  { side: "left", sign: 1, lay: "z+x" },
  { side: "right", sign: -1, lay: "z-x" },
] as const;

/** A flight case whose lid opens only while both of its latches are turned down. */
export function declareLiddedCasePart(
  params: AutoMovieArchetypeLiddedCase.IPartParams = {},
): IAutoMoviePartAssembly {
  const { latch, corner, opening } = LIDDED_CASE_BUILD;
  const matter: IObjectPart.Matter = params.matter ?? "wood";
  const { size, kg } = ownSizes(LIDDED_CASE_MODELS[params.model ?? "thon60"], params, [
    params.matter,
    params.lid,
    params.leftHandle,
    params.rightHandle,
  ]);
  const { width, height, depth, wall } = size;
  const rim: Measure = difference<string>(height, wall);
  const z: Measure = scaled<string>(0.5, depth);
  const lidMiddle: Measure = difference<string>(height, scaled<string>(0.5, wall));
  const front: Measure = sum<string>(z, scaled<never>(0.5, latch.thickness));
  const box = { width, height: rim, depth, wall };
  const pieces: Record<string, IObjectPart.IPiece> = openBoxPieces(box, { matter });
  const moves: Record<string, IObjectPart.IMove> = {
    lid: {
      type: "hinge",
      at: [0, rim, scaled<string>(-1, z)],
      turn: OBJECT_TURNS.Y_TO_NEG_X,
      range: [0, params.opening ?? opening],
    },
  };
  const components: Record<string, IObjectPart.IComponent> = {};
  const sites: Record<string, IObjectPart.ISite> = boxSites(box, matter);
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];

  if (params.lid === undefined) {
    const upper: IObjectPart.ISite = {
      on: "lid",
      at: [0, height, 0],
      surface: { type: "rectangle", width, depth },
      matter,
    };
    pieces["lidBoard"] = boxPiece([width, wall, depth], {
      matter,
      on: "lid",
      at: [0, lidMiddle, 0],
    });
    sites["top"] = upper;
    sites["label"] = upper;
    sites["lidGrip"] = {
      on: "lid",
      at: [0, lidMiddle, z],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "rectangle", width, depth: wall },
      matter,
    };
  } else
    components["lidPart"] = {
      part: params.lid,
      on: "lid",
      at: [0, rim, scaled<string>(-1, z)],
      sites: { lidGrip: "grip", top: "top", label: "top" },
    };

  for (const { side, sign, lay } of SIDES) {
    const out: Measure = scaled<string>(scaled<never>(0.5, sign), width);
    const supplied = params[`${side}Handle`];
    const middle: IObjectPart.Point = [out, scaled<string>(0.5, height), 0];
    if (supplied === undefined)
      sites[`${side}Grip`] = {
        at: middle,
        turn: BAR_LAYS[lay].site,
        surface: { type: "rectangle", width: depth, depth: rim },
        matter,
      };
    else
      components[`${side}Handle`] = {
        part: supplied,
        at: middle,
        turn: BAR_LAYS[lay].site,
        sites: { [`${side}Grip`]: "grip" },
      };
    // The latch stands on the front with its keeper over the lid's edge, and turns out and down.
    const name = `${side}Latch`;
    const x: Measure = scaled<string>(scaled<never>(scaled<never>(0.5, sign), latch.apart), width);
    const foot: Measure = difference<string>(height, latch.height);
    const baseHeight: Measure = scaled<never>(latch.base, latch.height);
    const keeperHeight: Measure = scaled<string>(latch.keeper, wall);
    pieces[`${name}Base`] = boxPiece([latch.width, baseHeight, latch.thickness], {
      matter: "steel",
      drawn: true,
      at: [x, difference<string>(foot, scaled<string>(0.5, baseHeight)), front],
    });
    pieces[`${name}Keeper`] = boxPiece([latch.width, keeperHeight, latch.thickness], {
      matter: "steel",
      drawn: true,
      on: "lid",
      at: [x, difference<string>(height, scaled<string>(0.5, keeperHeight)), front],
    });
    pieces[`${name}Plate`] = boxPiece([latch.width, latch.height, latch.thickness], {
      matter: "steel",
      on: name,
      at: [x, sum<string>(foot, scaled<never>(0.5, latch.height)), front],
    });
    for (const [end, zSign] of [
      ["Front", 1],
      ["Back", -1],
    ] as const) {
      const stripX: Measure = scaled<string>(
        sign,
        difference<string>(scaled<string>(0.5, width), scaled<never>(0.5, corner.thickness)),
      );
      const stripZ: Measure = scaled<string>(
        zSign,
        difference<string>(z, scaled<never>(0.5, corner.leg)),
      );
      pieces[`${side}${end}Corner`] = boxPiece([corner.thickness, rim, corner.leg], {
        matter: "aluminium",
        drawn: true,
        at: [stripX, scaled<string>(0.5, rim), stripZ],
      });
    }
    moves[name] = {
      type: "hinge",
      at: [x, foot, front],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      range: [0, latch.turn],
    };
    sites[`${name}Grip`] = {
      on: name,
      at: [x, height, front],
      surface: { type: "rectangle", width: latch.width, depth: latch.thickness },
      matter: "steel",
    };
    couplings.push({
      type: "latch",
      id: `${name}Lock`,
      locked: { of: "lid" },
      by: { of: name },
      free: { least: scaled<never>(latch.release, latch.turn), most: latch.turn },
    });
  }
  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, PROP_DETAILS.liddedCase),
    moves,
    components,
    sites,
    rig: { couplings },
  });
}
