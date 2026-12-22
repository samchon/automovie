import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { BAR_HOSPITALITY_UNITS } from "./BAR_HOSPITALITY_UNITS";

type Dimension = AutoMovieArchetypeBarHospitality.Dimension;
type Affordance = AutoMovieArchetypeBarHospitality.Affordance;

const BODY: string = "#b9bec4";
const DARK: string = "#24272c";

/**
 * An espresso machine facing `+Z`: a plinth with its cup tray, a back column, an
 * overhanging head with a group and locking portafilter, a steam wand, a brew
 * button and its tamper resting on top.
 */
export function createEspressoMachine(
  params: AutoMovieArchetypeBarHospitality.IEspressoParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const height = quantity<Dimension>("height");
  const plinth = quantity<Dimension>("plinthHeight");
  const column = quantity<Dimension>("columnDepth");
  const head = quantity<Dimension>("headHeight");
  const group = scaled(0.5, quantity<Dimension>("groupDiameter"));
  const drop = quantity<Dimension>("groupDrop");
  const basket = quantity<Dimension>("basketHeight");
  const handleLength = quantity<Dimension>("handleLength");
  const handleRadius = scaled(0.5, quantity<Dimension>("handleDiameter"));
  const trayDepth = quantity<Dimension>("trayDepth");
  const trayHeight = quantity<Dimension>("trayHeight");
  const wandRadius = scaled(0.5, quantity<Dimension>("wandDiameter"));
  const wandLength = quantity<Dimension>("wandLength");
  const travel = quantity<Dimension>("buttonTravel");
  const tamper = scaled(0.5, quantity<Dimension>("tamperDiameter"));
  const tamperHeight = quantity<Dimension>("tamperHeight");
  const halfDepth = scaled(0.5, depth);
  const back = scaled(-1, halfDepth);
  const under = difference<Dimension>(height, head);
  const groupBottom = difference<Dimension>(under, drop);
  const spout = difference<Dimension>(halfDepth, scaled(2, group));
  const basketMid = difference<Dimension>(groupBottom, scaled(0.5, basket));
  const trayTop = sum<Dimension>(plinth, trayHeight);
  const wandX = scaled(-0.35, width);
  const headMid = sum<Dimension>(under, scaled(0.5, head));
  return {
    type: "model",
    location,
    id: id ?? "barHospitality",
    name: "espressoMachine",
    draw: {
      family: "barHospitality",
      units: BAR_HOSPITALITY_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "espressoMachine",
          options: {
            cocktailShaker: {},
            espressoMachine: {
              limits: authoredLimits(BAR_HOSPITALITY_UNITS, {
                width: "The machine has a positive width.",
                depth: "The machine has a positive depth.",
                height: "The machine stands above the counter.",
                plinthHeight: "The plinth has a positive height.",
                columnDepth: "The column stands behind the tray.",
                headHeight: "The head has a positive height.",
                groupDiameter: "The group is a positive diameter.",
                groupDrop: "The group hangs under the head.",
                basketHeight: "The basket has a positive height.",
                handleLength: "The portafilter handle reaches forward.",
                handleDiameter: "A hand closes round a positive handle.",
                trayDepth: "The tray has a positive depth.",
                trayHeight: "The tray has a positive height.",
                wandDiameter: "The wand is a positive tube.",
                wandLength: "The wand reaches down from the head.",
                buttonDiameter: "The button has a positive diameter.",
                buttonTravel: "The button is pressed a positive distance.",
                tamperDiameter: "The tamper has a positive face.",
                tamperHeight: "The tamper has a positive height.",
                mass: "The machine has a positive mass.",
              }),
            },
          },
        },
      },
      constraints: [
        {
          terms: {
            height: 1,
            headHeight: -1,
            groupDrop: -1,
            basketHeight: -1,
            plinthHeight: -1,
            trayHeight: -1,
          },
          minimum: 0.07,
          reason: "A cup fits under the portafilter.",
        },
        {
          terms: { handleLength: 1 },
          minimum: 0.1,
          reason: "A whole hand fits along the portafilter handle.",
        },
        {
          terms: { depth: 1, columnDepth: -1, trayDepth: -1 },
          minimum: 0,
          reason: "The tray lies in front of the column.",
        },
      ],
    },
    parts: [
      {
        id: "plinth",
        shape: { type: "box", width, height: plinth, depth },
        color: BODY,
        surface: "steel",
      },
      {
        id: "column",
        shape: {
          type: "box",
          width,
          height: difference(under, plinth),
          depth: column,
        },
        color: BODY,
        surface: "steel",
      },
      {
        id: "head",
        shape: { type: "box", width, height: head, depth },
        color: BODY,
        surface: "steel",
      },
      {
        id: "tray",
        shape: {
          type: "box",
          width: scaled(0.8, width),
          height: trayHeight,
          depth: trayDepth,
        },
        color: DARK,
        surface: "steel",
      },
      {
        id: "group",
        shape: { type: "cylinder", radius: group, height: drop },
        color: DARK,
        surface: "steel",
      },
      {
        id: "basket",
        shape: { type: "cylinder", radius: scaled(0.9, group), height: basket },
        color: "#8a8d91",
        surface: "steel",
      },
      {
        id: "portafilterHandle",
        shape: {
          type: "strut",
          radius: handleRadius,
          from: { part: null, offset: { y: basketMid, z: spout } },
          to: {
            part: null,
            offset: { y: basketMid, z: sum(spout, handleLength) },
          },
        },
        color: DARK,
        surface: "plastic",
      },
      {
        id: "wand",
        shape: {
          type: "path",
          radius: wandRadius,
          round: true,
          points: [
            { x: wandX, y: under, z: spout },
            { x: wandX, y: difference(under, scaled(0.5, wandLength)), z: spout },
            {
              x: wandX,
              y: difference(under, wandLength),
              z: sum(spout, scaled(0.25, wandLength)),
            },
          ],
        },
        color: "#d8d8da",
        surface: "steel",
      },
      {
        id: "brewButton",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity<Dimension>("buttonDiameter")),
          height: scaled(2, travel),
        },
        color: "#e05a3a",
        surface: "plastic",
      },
      {
        id: "tamperFace",
        shape: {
          type: "cylinder",
          radius: tamper,
          height: scaled(0.25, tamperHeight),
        },
        color: "#d8d8da",
        surface: "steel",
      },
      {
        id: "tamperKnob",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, tamper),
          height: scaled(0.75, tamperHeight),
        },
        color: DARK,
        surface: "wood",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "plinth", align: { y: "min" } } },
      {
        parent: { part: null, offset: { y: plinth, z: back } },
        child: { part: "column", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: null, offset: { y: under } },
        child: { part: "head", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: plinth, z: halfDepth } },
        child: { part: "tray", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: null, offset: { y: under, z: spout } },
        child: { part: "group", align: { y: "max" } },
      },
      {
        parent: { part: null, offset: { y: groupBottom, z: spout } },
        child: { part: "basket", align: { y: "max" } },
      },
      {
        parent: {
          part: null,
          offset: { y: headMid, z: halfDepth },
          turn: { x: 90 },
        },
        child: { part: "brewButton", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "tamperFace", align: { y: "min" } },
      },
      {
        parent: { part: "tamperFace", align: { y: "max" } },
        child: { part: "tamperKnob", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "portafilter",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: groupBottom, z: spout },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: 45,
        carries: ["basket", "portafilterHandle"],
        rides: null,
      },
      {
        id: "steamWand",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: wandX, y: under, z: spout },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        travel: 90,
        carries: ["wand"],
        rides: null,
      },
      {
        id: "brewButton",
        kind: "button",
        at: {
          part: null,
          offset: { y: headMid, z: sum(halfDepth, scaled(2, travel)) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel,
        carries: ["brewButton"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "groupHead",
        kind: "surface",
        at: {
          part: null,
          offset: { y: groupBottom, z: spout },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(2, group),
        depth: scaled(2, group),
        rides: null,
      },
      {
        id: "portafilterGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: {
            y: basketMid,
            z: sum(spout, scaled(0.5, handleLength)),
          },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: scaled(2, handleRadius),
        length: handleLength,
        rides: "portafilter",
      },
      {
        id: "cupTray",
        kind: "surface",
        at: {
          part: null,
          offset: {
            y: trayTop,
            z: difference(halfDepth, scaled(0.5, trayDepth)),
          },
        },
        width: scaled(0.8, width),
        depth: trayDepth,
        rides: null,
      },
      {
        id: "tamper",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "tamperKnob",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: tamper,
        length: tamper,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
