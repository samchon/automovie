import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_HOSPITALITY_UNITS } from "./BAR_HOSPITALITY_UNITS";

type Dimension = AutoMovieArchetypeBarHospitality.Dimension;
type Affordance = AutoMovieArchetypeBarHospitality.Affordance;

const BODY: string = "#b9bec4";
const DARK: string = "#24272c";
const BRIGHT: string = "#d8d8da";

/** The slots of the cup grid by their place across it, a share of its width. */
const SLOTS = [-0.42, -0.3, -0.18, -0.06, 0.06, 0.18, 0.3, 0.42] as const;

/**
 * An espresso machine facing `+Z`: a plinth with its cup tray, a back column, an
 * overhanging head with a group, its hollow portafilter locked in with the
 * handle to the front, a steam wand on a ball, a brew button, and its tamper
 * standing on top.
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
  const knobHeight = scaled(0.75, tamperHeight);
  const halfDepth = scaled(0.5, depth);
  const back = scaled(-1, halfDepth);
  const under = difference<Dimension>(height, head);
  const groupBottom = difference<Dimension>(under, drop);
  const spout = difference<Dimension>(halfDepth, scaled(2, group));
  const cupWall = scaled(0.9, group);
  const cupHeight = scaled(0.65, basket);
  const cupMid = difference<Dimension>(groupBottom, scaled(0.5, cupHeight));
  const pipe = scaled(0.1, basket);
  const pipeLevel = difference<Dimension>(groupBottom, scaled(0.75, basket));
  const gripStart = scaled(1.3, group);
  const trayTop = sum<Dimension>(plinth, trayHeight);
  const gridWidth = scaled(0.8, width);
  const gridHeight = scaled(0.3, trayHeight);
  const halfGrid = scaled(0.4, width);
  const halfTray = scaled(0.5, trayDepth);
  const wandX = scaled(-0.35, width);
  const pivot = difference<Dimension>(under, scaled(2, wandRadius));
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
            shakerCap: {},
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
          terms: { handleLength: 1, groupDiameter: -0.65 },
          minimum: 0.1,
          reason: "A whole hand fits on the handle in front of the group.",
        },
        {
          terms: { depth: 1, columnDepth: -1, trayDepth: -1 },
          minimum: 0,
          reason: "The tray lies in front of the column.",
        },
        {
          terms: {
            height: 1,
            headHeight: -1,
            wandLength: -1,
            wandDiameter: -1.5,
            plinthHeight: -1,
            trayHeight: -1,
          },
          minimum: 0,
          reason: "The hanging wand ends above the tray.",
        },
        {
          terms: { width: 0.35, groupDiameter: -0.5, wandDiameter: -1.5 },
          minimum: 0,
          reason: "The wand hangs beside the group.",
        },
        {
          terms: { headHeight: 1, buttonDiameter: -1 },
          minimum: 0,
          reason: "The button lies on the head's front.",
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
          width: gridWidth,
          height: difference(trayHeight, gridHeight),
          depth: trayDepth,
        },
        color: DARK,
        surface: "steel",
      },
      {
        id: "trayGrid",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, halfGrid), y: scaled(-1, halfTray) },
            { x: halfGrid, y: scaled(-1, halfTray) },
            { x: halfGrid, y: halfTray },
            { x: scaled(-1, halfGrid), y: halfTray },
          ],
          holes: SLOTS.map((share) => [
            { x: scaled(share - 0.03, gridWidth), y: scaled(-0.8, halfTray) },
            { x: scaled(share + 0.03, gridWidth), y: scaled(-0.8, halfTray) },
            { x: scaled(share + 0.03, gridWidth), y: scaled(0.8, halfTray) },
            { x: scaled(share - 0.03, gridWidth), y: scaled(0.8, halfTray) },
          ]),
          depth: gridHeight,
        },
        color: BRIGHT,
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
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: scaled(0.8, group) },
            { y: scaled(0.12, cupHeight), outer: cupWall },
          ],
        },
        color: "#8a8d91",
        surface: "steel",
      },
      {
        id: "basketWall",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: cupWall, inner: scaled(0.78, group) },
            {
              y: scaled(0.88, cupHeight),
              outer: cupWall,
              inner: scaled(0.78, group),
            },
          ],
        },
        color: "#8a8d91",
        surface: "steel",
      },
      {
        id: "spoutBar",
        shape: {
          type: "strut",
          radius: pipe,
          round: true,
          from: {
            part: null,
            offset: { x: scaled(-0.4, group), y: pipeLevel, z: spout },
          },
          to: {
            part: null,
            offset: { x: scaled(0.4, group), y: pipeLevel, z: spout },
          },
        },
        color: "#8a8d91",
        surface: "steel",
      },
      {
        id: "spoutLeft",
        shape: {
          type: "cylinder",
          radius: pipe,
          height: scaled(0.25, basket),
        },
        color: "#8a8d91",
        surface: "steel",
      },
      {
        id: "spoutRight",
        shape: {
          type: "cylinder",
          radius: pipe,
          height: scaled(0.25, basket),
        },
        color: "#8a8d91",
        surface: "steel",
      },
      {
        id: "portafilterNeck",
        shape: {
          type: "strut",
          radius: scaled(0.4, handleRadius),
          from: {
            part: null,
            offset: { y: cupMid, z: sum(spout, scaled(0.85, group)) },
          },
          to: { part: null, offset: { y: cupMid, z: sum(spout, gripStart) } },
        },
        color: "#8a8d91",
        surface: "steel",
      },
      {
        id: "portafilterHandle",
        shape: {
          type: "strut",
          radius: handleRadius,
          from: { part: null, offset: { y: cupMid, z: sum(spout, gripStart) } },
          to: {
            part: null,
            offset: { y: cupMid, z: sum(spout, handleLength) },
          },
        },
        color: DARK,
        surface: "plastic",
      },
      {
        id: "wandMount",
        shape: {
          type: "strut",
          radius: wandRadius,
          from: { part: null, offset: { x: wandX, y: under, z: spout } },
          to: { part: null, offset: { x: wandX, y: pivot, z: spout } },
        },
        color: DARK,
        surface: "steel",
      },
      {
        id: "wandBall",
        shape: {
          type: "ellipsoid",
          radii: {
            x: scaled(1.5, wandRadius),
            y: scaled(1.5, wandRadius),
            z: scaled(1.5, wandRadius),
          },
          latitudes: 8,
          longitudes: 16,
        },
        color: DARK,
        surface: "steel",
      },
      {
        id: "wand",
        shape: {
          type: "path",
          radius: wandRadius,
          round: true,
          points: [
            { x: wandX, y: pivot, z: spout },
            { x: wandX, y: difference(pivot, scaled(0.5, wandLength)), z: spout },
            {
              x: wandX,
              y: difference(pivot, wandLength),
              z: sum(spout, scaled(0.25, wandLength)),
            },
          ],
        },
        color: BRIGHT,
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
        color: BRIGHT,
        surface: "steel",
      },
      {
        id: "tamperKnob",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: scaled(0.4, tamper) },
            { y: scaled(0.35, knobHeight), outer: scaled(0.35, tamper) },
            { y: scaled(0.75, knobHeight), outer: scaled(0.6, tamper) },
            { y: scaled(0.92, knobHeight), outer: scaled(0.55, tamper) },
            { y: knobHeight, outer: scaled(0.3, tamper) },
          ],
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
        parent: {
          part: null,
          offset: { y: trayTop, z: difference(halfDepth, halfTray) },
          turn: { x: -90 },
        },
        child: { part: "trayGrid", align: { z: "max" } },
      },
      {
        parent: { part: null, offset: { y: under, z: spout } },
        child: { part: "group", align: { y: "max" } },
      },
      {
        parent: {
          part: null,
          offset: { y: difference(groupBottom, cupHeight), z: spout },
        },
        child: { part: "basket", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: groupBottom, z: spout } },
        child: { part: "basketWall", align: { y: "max" } },
      },
      {
        parent: {
          part: null,
          offset: { x: scaled(0.4, group), y: pipeLevel, z: spout },
        },
        child: { part: "spoutLeft", align: { y: "max" } },
      },
      {
        parent: {
          part: null,
          offset: { x: scaled(-0.4, group), y: pipeLevel, z: spout },
        },
        child: { part: "spoutRight", align: { y: "max" } },
      },
      {
        parent: { part: null, offset: { x: wandX, y: pivot, z: spout } },
        child: { part: "wandBall" },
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
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: 45,
        carries: [
          "basket",
          "basketWall",
          "spoutBar",
          "spoutLeft",
          "spoutRight",
          "portafilterNeck",
          "portafilterHandle",
        ],
        rides: null,
      },
      {
        id: "steamWand",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: wandX, y: pivot, z: spout },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        travel: 60,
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
      {
        // @todo The tamper lies loose on the machine and a hand takes it away.
        // The compiler has no part that leaves its model; one replaces this
        // slider, which only lifts the tamper off.
        id: "tamperLift",
        kind: "slider",
        at: {
          part: null,
          offset: { y: height },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: tamperHeight,
        carries: ["tamperFace", "tamperKnob"],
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
            y: cupMid,
            z: sum(spout, scaled(0.5, sum<Dimension>(gripStart, handleLength))),
          },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: scaled(2, handleRadius),
        length: difference<Dimension>(handleLength, gripStart),
        rides: "portafilter",
      },
      {
        id: "cupTray",
        kind: "surface",
        at: {
          part: null,
          offset: { y: trayTop, z: difference(halfDepth, halfTray) },
        },
        width: gridWidth,
        depth: trayDepth,
        rides: null,
      },
      {
        id: "tamper",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: sum(height, scaled(0.8, tamperHeight)) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: scaled(1.2, tamper),
        length: scaled(0.4, tamperHeight),
        rides: "tamperLift",
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
