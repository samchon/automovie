import { STAGE_WEAPON_PROP_REFERENCE } from "./STAGE_WEAPON_PROP_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../../../templates/props/AutoMovieArchetypeStageWeaponProp";
import { MEASURE } from "../authored-measures/MEASURE";
import { quantity } from "../authored-measures/quantity";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodPiece } from "../object-parts/rodPiece";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { STAGE_AXE } from "../stage-prop-geometry/STAGE_AXE";
import { STAGE_POLE_BLADE_PROP_BLADES } from "../stage-prop-geometry/STAGE_POLE_BLADE_PROP_BLADES";
import { STAGE_POLE_BLADE_PROP_SIDE_BLADE } from "../stage-prop-geometry/STAGE_POLE_BLADE_PROP_SIDE_BLADE";
import { STAGE_WEAPON_COLORS } from "../stage-prop-geometry/STAGE_WEAPON_COLORS";
import { STAGE_WEAPON_FORMS } from "../stage-prop-geometry/STAGE_WEAPON_FORMS";
import type { StagePoleBladePropSection } from "../stage-prop-geometry/StagePoleBladePropSection";
import { stageShaftDraw } from "../stage-prop-geometry/stageShaftDraw";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A padded stage shafted weapon (mace, pike, halberd, pole blade, hammer or flail) along `+Y`. */
export function declareStageWeaponPropPart(
  params: AutoMovieArchetypeStageWeaponProp.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeStageWeaponProp.REFERENCE = STAGE_WEAPON_PROP_REFERENCE;
  const kind: AutoMovieArchetypeStageWeaponProp.Kind = params.kind ?? "mace";
  const form = { ...STAGE_WEAPON_FORMS[kind], ...params.form };
  const axe = { ...STAGE_AXE, ...params.axe };
  const colors = { shaft: form.color, ...STAGE_WEAPON_COLORS, ...params.colors };
  const draw = stageShaftDraw(kind, form, axe.root);
  const names = Object.keys(draw.laws) as Exclude<AutoMovieArchetypeStageWeaponProp.Dimension, "mass">[];
  const bindings = {
    height: params.height ?? reference[kind].height,
    ...Object.fromEntries(names.flatMap((key) =>
      params[key] === undefined ? [] : [[key, params[key]]],
    )),
  };
  const unchanged = params.height === undefined &&
    !(form.head === "upright" && params.form?.axe !== undefined) &&
    !(form.head === "blade" && params.form?.sideBlade !== undefined) &&
    !(form.head === "upright" && form.axe && params.axe !== undefined) &&
    names.every((name) => params[name] === undefined);

  const height = quantity("height");
  const shaftDiameter = quantity("shaftDiameter");
  const gripLength = quantity("gripLength");
  const headWidth = quantity("headWidth");
  const headLength = quantity("headLength");
  const headDepth = quantity("headDepth");
  const shaftLength = quantity("shaftLength");
  const gripHeight = quantity("gripHeight");
  const headR: Measure = times(0.5, headWidth);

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
      color: colors.head,
      at: [0, plus(less(height, headLength), headR), 0],
    };
    sites["tip"] = { at: [0, height, 0], surface: { type: "point" }, matter: "foam" };
    if (form.axe) {
      const axeReach = quantity("axeReach");
      const axeLength = quantity("axeLength");
      const axeHeight = quantity("axeHeight");
      const hookReach = quantity("hookReach");
      const extrude = (
        sign: 1 | -1,
        reach: Measure,
        outline: readonly (readonly [number, Measure])[],
        contacts: IObjectPart.IPiece["sites"],
      ): IObjectPart.IPiece => ({
        shape: {
          type: "extrusion",
          depth: headDepth,
          outer: (sign === 1 ? outline : [...outline].reverse()).map(([x, y]) => ({
            x: times(times(sign, x), reach),
            y: times(y, axeLength),
          })),
        },
        matter: "foam",
        color: colors.head,
        at: [0, axeHeight, 0],
        sites: contacts,
      });
      pieces["sideOrnament"] = extrude(1, axeReach, [
        [0, times(-0.5, axe.root)],
        [axe.corner, -0.5],
        [1, times(-0.5, axe.edge)],
        [1, times(0.5, axe.edge)],
        [axe.corner, 0.5],
        [0, times(0.5, axe.root)],
      ], {
        edge: {
          project: { type: "edge", edge: 2, at: 0.5 },
          surface: { type: "rectangle", width: times(axe.edge, axeLength), depth: headDepth },
          matter: "foam",
        },
      });
      pieces["hook"] = extrude(-1, hookReach, [
        [0, times(0.5, axe.hook)],
        [1, times(-1, axe.droop)],
        [0, times(-0.5, axe.hook)],
      ], {
        rear: {
          project: { type: "farthest", toward: [-1, 0, 0] },
          facing: { out: [-1, 0, 0], along: [0, 1, 0] },
          surface: { type: "point" },
          matter: "foam",
        },
      });
    }
  } else if (form.head === "block") {
    const headOffset = quantity("headOffset");
    const centerY: Measure = less(height, times(0.5, headLength));
    pieces["ornament"] = boxPiece([headWidth, headLength, headDepth], {
      matter: "foam",
      color: colors.head,
      at: [headOffset, centerY, 0],
    });
    sites["face"] = {
      at: [plus(headOffset, headR), centerY, 0],
      facing: { out: [1, 0, 0], along: [0, 0, 1] },
      surface: { type: "rectangle", width: headDepth, depth: headLength },
      matter: "foam",
    };
  } else if (form.head === "links") {
    const linkDiameter = quantity("linkDiameter");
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
      facing: { out: [1, 0, 0], along: [0, 1, 0] },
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
      contacts: IObjectPart.IPiece["sites"],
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
      color: colors.head,
      at: [0, shaftLength, 0],
      sites: contacts,
    });
    const edge = (index: number): NonNullable<IObjectPart.IPiece["sites"]>[string] => ({
      project: { type: "edge", edge: index, at: 0.5 },
      surface: { type: "point" },
      matter: "foam",
    });
    pieces["blade"] = bladePiece(outline.sections, headLength, headWidth, {
      edge: edge(outline.edge),
      rear: edge(outline.rear),
      tip: {
        project: { type: "edge", edge: outline.tip, at: 0.5, axes: "leaf" },
        facing: { out: [0, 1, 0] },
        surface: { type: "point" },
        matter: "foam",
      },
    });
    if (form.sideBlade) {
      pieces["sideBlade"] = bladePiece(
        STAGE_POLE_BLADE_PROP_SIDE_BLADE,
        quantity("sideLength"),
        quantity("sideReach"),
        { sideEdge: edge(0) },
      );
    }
    const gripLower = quantity("gripLower");
    const gripUpper = quantity("gripUpper");
    sites["shaftGrip"] = bodyGrip([0, times(0.5, shaftLength), 0], "y-z", shaftLength, shaftR, {
      matter: "foam",
    });
    sites["lowerGrip"] = bodyGrip([0, gripLower, 0], "y-z", gripLength, shaftR, { matter: "foam" });
    sites["upperGrip"] = bodyGrip([0, gripUpper, 0], "y-z", gripLength, shaftR, { matter: "foam" });
  }

  const prop = declareObjectPart({
    kg: params.kg ?? (unchanged ? reference[kind].mass : undefined),
    pieces: dressPieces(pieces, FITTING_DETAILS.stageWeaponProp),
    moves,
    sites,
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(prop, { draw, bindings }) },
    joins: {},
    ...forwarded("drawn", prop),
  });
}
