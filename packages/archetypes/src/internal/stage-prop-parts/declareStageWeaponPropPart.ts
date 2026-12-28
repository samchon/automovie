import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { STAGE_AXE } from "../stage-prop-geometry/STAGE_AXE";
import { STAGE_POLE_BLADE_PROP_BLADES } from "../stage-prop-geometry/STAGE_POLE_BLADE_PROP_BLADES";
import { STAGE_POLE_BLADE_PROP_SIDE_BLADE } from "../stage-prop-geometry/STAGE_POLE_BLADE_PROP_SIDE_BLADE";
import { STAGE_SHAFT_DISPLAY_HEIGHTS } from "../stage-prop-geometry/STAGE_SHAFT_DISPLAY_HEIGHTS";
import { STAGE_WEAPON_COLORS } from "../stage-prop-geometry/STAGE_WEAPON_COLORS";
import { STAGE_WEAPON_FORMS } from "../stage-prop-geometry/STAGE_WEAPON_FORMS";
import type { StagePoleBladePropSection } from "../stage-prop-geometry/StagePoleBladePropSection";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const KIND_SHARES: Readonly<
  Record<
    AutoMovieArchetypeStageWeaponProp.Kind,
    {
      readonly headLength?: number;
      readonly headWidth: number;
      readonly headDepth?: number;
      readonly headOffset?: number;
      readonly shaftLength?: number;
      readonly gripHeight?: number;
    }
  >
> = {
  mace: { headWidth: 0.23, gripHeight: 0.4 },
  pike: { headLength: 0.247, headWidth: 0.054, gripHeight: 0.4 },
  shuo: { headLength: 0.372, headWidth: 0.104, gripHeight: 0.4 },
  halberd: { headLength: 0.247, headWidth: 0.054, gripHeight: 0.4 },
  longBlade: { headLength: 0.38, headWidth: 0.064, headDepth: 0.024 },
  crescentBlade: { headLength: 0.38, headWidth: 0.118, headDepth: 0.024 },
  sideBlade: { headLength: 0.31, headWidth: 0.042, headDepth: 0.024 },
  serpentBlade: { headLength: 0.38, headWidth: 0.081, headDepth: 0.024 },
  offsetHammer: { headLength: 0.2, headWidth: 0.24, headDepth: 0.095, headOffset: 0.06, gripHeight: 0.4 },
  linked: { headWidth: 0.22, shaftLength: 0.5, gripHeight: 0.25 },
};

/** A padded stage shafted weapon (mace, pike, halberd, pole blade, hammer or flail) along `+Y`. */
export function declareStageWeaponPropPart(
  params: AutoMovieArchetypeStageWeaponProp.IPartParams,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeStageWeaponProp.Kind = params.kind ?? "mace";
  const form = { ...STAGE_WEAPON_FORMS[kind], ...params.form };
  const axe = { ...STAGE_AXE, ...params.axe };
  const colors = { shaft: form.color, ...STAGE_WEAPON_COLORS, ...params.colors };
  const s = KIND_SHARES[kind];

  const height: Measure = params.height ?? STAGE_SHAFT_DISPLAY_HEIGHTS[kind];
  const shaftDiameter: Measure = params.shaftDiameter ?? {
    operator: "min",
    left: 0.04,
    right: times(0.06, height),
  };
  const gripLength: Measure = params.gripLength ?? {
    operator: "min",
    left: 0.14,
    right: times(0.22, height),
  };
  const headWidth: Measure = params.headWidth ?? times(s.headWidth, height);
  const headR: Measure = times(0.5, headWidth);
  const headLength: Measure = params.headLength ?? times(s.headLength ?? 0.24, height);
  const headDepth: Measure = params.headDepth ?? times(s.headDepth ?? 0.024, height);
  const shaftLength: Measure =
    params.shaftLength ??
    (form.head === "ball"
      ? less(height, headR)
      : form.head === "upright"
        ? plus(less(height, headLength), headR)
        : form.head === "links"
          ? times(s.shaftLength ?? 0.5, height)
          : less(height, headLength));
  const gripHeight: Measure =
    params.gripHeight ??
    (form.head === "blade" ? times(0.5, shaftLength) : times(s.gripHeight ?? 0.4, height));
  const shaftR: Measure = times(0.5, shaftDiameter);

  const pieces: Record<string, IObjectPart.IPiece> = {
    shaft: rodPiece(shaftR, shaftLength, {
      matter: "foam",
      color: colors.shaft,
      at: [0, times(0.5, shaftLength), 0],
    }),
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {
    grip: bodyGrip([0, gripHeight, 0], "y-z", gripLength, shaftR, { matter: "foam" }),
  };

  if (form.head === "ball") {
    pieces["ornament"] = ballPiece(headR, {
      matter: "foam",
      color: colors.head,
      at: [0, less(height, headR), 0],
    });
    sites["tip"] = { at: [0, height, 0], surface: { type: "point" }, matter: "foam" };
    sites["face"] = {
      at: [0, less(height, headR), headR],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "point" },
      matter: "foam",
    };
  } else if (form.head === "upright") {
    const bodyLen: Measure = less(headLength, headWidth);
    pieces["ornament"] = {
      shape: {
        type: "path",
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: bodyLen, z: 0 },
        ],
        radius: headR,
        round: true,
      },
      matter: "foam",
      volume: product<string>(Math.PI, headR, headR, headLength),
      color: colors.head,
      at: [0, plus(less(height, headLength), headR), 0],
    };
    sites["tip"] = { at: [0, height, 0], surface: { type: "point" }, matter: "foam" };
    if (form.axe) {
      const axeReach: Measure = params.axeReach ?? times(0.2, height);
      const axeLength: Measure = params.axeLength ?? times(0.19, height);
      const axeHeight: Measure = params.axeHeight ?? times(0.83, height);
      const hookReach: Measure = params.hookReach ?? times(0.08, height);
      const extrude = (
        sign: 1 | -1,
        reach: Measure,
        outline: readonly (readonly [number, number])[],
      ): IObjectPart.IPiece => ({
        shape: {
          type: "extrusion",
          depth: headDepth,
          outer: (sign === 1 ? outline : [...outline].reverse()).map(([x, y]) => ({
            x: times(sign * x, reach),
            y: times(y, axeLength),
          })),
        },
        matter: "foam",
        volume: product<string>(reach, axeLength, headDepth, 0.5),
        color: colors.head,
        at: [0, axeHeight, 0],
      });
      pieces["sideOrnament"] = extrude(1, axeReach, [
        [0, -0.5 * axe.root],
        [axe.corner, -0.5],
        [1, -0.5 * axe.edge],
        [1, 0.5 * axe.edge],
        [axe.corner, 0.5],
        [0, 0.5 * axe.root],
      ]);
      pieces["hook"] = extrude(-1, hookReach, [
        [0, 0.5 * axe.hook],
        [1, -axe.droop],
        [0, -0.5 * axe.hook],
      ]);
      sites["edge"] = {
        at: [axeReach, axeHeight, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "rectangle", width: times(axe.edge, axeLength), depth: headDepth },
        matter: "foam",
      };
      sites["rear"] = {
        at: [times(-1, hookReach), less(axeHeight, times(axe.droop, axeLength)), 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "point" },
        matter: "foam",
      };
    }
  } else if (form.head === "block") {
    const headOffset: Measure = params.headOffset ?? times(s.headOffset ?? 0.06, height);
    const centerY: Measure = less(height, times(0.5, headLength));
    pieces["ornament"] = boxPiece([headWidth, headLength, headDepth], {
      matter: "foam",
      color: colors.head,
      at: [headOffset, centerY, 0],
    });
    sites["face"] = {
      at: [plus(headOffset, headR), centerY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      surface: { type: "rectangle", width: headDepth, depth: headLength },
      matter: "foam",
    };
  } else if (form.head === "links") {
    const linkDiameter: Measure = params.linkDiameter ?? times(0.32, shaftDiameter);
    const linkR: Measure = times(0.5, linkDiameter);
    const ballCenterY: Measure = less(height, headR);
    const middleY: Measure = times(0.5, plus(shaftLength, less(height, headWidth)));
    const lowerLen: Measure = less(middleY, shaftLength);
    const upperLen: Measure = less(ballCenterY, middleY);
    moves["link"] = {
      type: "hinge",
      at: [0, shaftLength, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      range: [0, 180],
    };
    moves["linkEnd"] = {
      type: "hinge",
      on: "link",
      at: [0, middleY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      range: [-90, 90],
    };
    pieces["connector"] = rodPiece(linkR, lowerLen, {
      matter: "foam",
      color: colors.links,
      at: [0, plus(shaftLength, times(0.5, lowerLen)), 0],
      on: "link",
    });
    pieces["connectorEnd"] = rodPiece(linkR, upperLen, {
      matter: "foam",
      color: colors.links,
      at: [0, plus(middleY, times(0.5, upperLen)), 0],
      on: "linkEnd",
    });
    pieces["ornament"] = ballPiece(headR, {
      matter: "foam",
      color: colors.head,
      at: [0, ballCenterY, 0],
      on: "linkEnd",
    });
    sites["end"] = {
      on: "linkEnd",
      at: [0, height, 0],
      surface: { type: "point" },
      matter: "foam",
    };
  } else {
    const outline = STAGE_POLE_BLADE_PROP_BLADES[kind as keyof typeof STAGE_POLE_BLADE_PROP_BLADES];
    const bladePiece = (
      sections: readonly StagePoleBladePropSection[],
      len: Measure,
      wid: Measure,
    ): IObjectPart.IPiece => ({
      shape: {
        type: "extrusion",
        depth: headDepth,
        outer: [
          ...sections.map(([y, , right]) => ({ x: times(right, wid), y: times(y, len) })),
          ...[...sections].reverse().map(([y, left]) => ({ x: times(left, wid), y: times(y, len) })),
        ],
      },
      matter: "foam",
      volume: product<string>(wid, len, headDepth, 0.5),
      color: colors.head,
      at: [0, shaftLength, 0],
    });
    pieces["blade"] = bladePiece(outline.sections, headLength, headWidth);
    const edgeRow = outline.sections[outline.edge]!;
    const nextRow = outline.sections[outline.edge + 1] ?? edgeRow;
    const edgeMidY: Measure = plus(shaftLength, times(0.5 * (edgeRow[0] + nextRow[0]), headLength));
    sites["tip"] = { at: [0, height, 0], surface: { type: "point" }, matter: "foam" };
    sites["edge"] = {
      at: [times(0.5 * (edgeRow[2] + nextRow[2]), headWidth), edgeMidY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      surface: { type: "point" },
      matter: "foam",
    };
    sites["rear"] = {
      at: [times(0.5 * (edgeRow[1] + nextRow[1]), headWidth), edgeMidY, 0],
      turn: OBJECT_TURNS.Y_TO_NEG_X,
      surface: { type: "point" },
      matter: "foam",
    };
    if (form.sideBlade) {
      const sideReach: Measure = params.sideReach ?? times(0.102, height);
      const sideLength: Measure = params.sideLength ?? times(0.165, height);
      pieces["sideBlade"] = bladePiece(STAGE_POLE_BLADE_PROP_SIDE_BLADE, sideLength, sideReach);
      sites["sideEdge"] = {
        at: [sideReach, plus(shaftLength, times(0.5, sideLength)), 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "point" },
        matter: "foam",
      };
    }
    const gripLower: Measure = params.gripLower ?? times(0.3, shaftLength);
    const gripUpper: Measure = params.gripUpper ?? times(0.7, shaftLength);
    sites["shaftGrip"] = bodyGrip([0, times(0.5, shaftLength), 0], "y-z", shaftLength, shaftR, {
      matter: "foam",
    });
    sites["lowerGrip"] = bodyGrip([0, gripLower, 0], "y-z", gripLength, shaftR, { matter: "foam" });
    sites["upperGrip"] = bodyGrip([0, gripUpper, 0], "y-z", gripLength, shaftR, { matter: "foam" });
  }

  return declareObjectPart({
    kg: params.kg ?? 0.2,
    pieces: dressPieces(pieces, FITTING_DETAILS.stageWeaponProp),
    moves,
    sites,
  });
}
