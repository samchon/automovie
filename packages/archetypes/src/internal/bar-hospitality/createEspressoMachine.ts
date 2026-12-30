import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { streamsOf } from "../vessel-contents/streamsOf";
import { BAR_HOSPITALITY_BUILD } from "./BAR_HOSPITALITY_BUILD";
import { BAR_HOSPITALITY_COLORS } from "./BAR_HOSPITALITY_COLORS";
import { BAR_HOSPITALITY_UNITS } from "./BAR_HOSPITALITY_UNITS";
import { declareTamper } from "./declareTamper";

/**
 * An espresso machine facing `+Z`: a plinth with its cup tray, a back column, an
 * overhanging head with a group, its hollow portafilter locked in with the
 * handle to the front, a steam wand on a ball and a brew button. A machine given
 * a tamper's sizes has it standing on top.
 */
export function createEspressoMachine(
  params: AutoMovieArchetypeBarHospitality.IEspressoParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const {
    kind: _kind,
    location,
    id,
    build,
    colors: chosen,
    stream,
    ...fixed
  } = params;
  const made = { ...BAR_HOSPITALITY_BUILD.espressoMachine, ...build };
  const colors = { ...BAR_HOSPITALITY_COLORS.espressoMachine, ...chosen };
  const { basketFoot: foot, portafilterNeck: neck } = made;
  const tamped: boolean =
    params.tamperDiameter !== undefined || params.tamperHeight !== undefined;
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
  const tamper = declareTamper({
    on: { part: null, offset: { y: height } },
    build: made,
    colors,
  });
  const halfDepth = scaled(0.5, depth);
  const back = scaled(-1, halfDepth);
  const under = difference<Dimension>(height, head);
  const groupBottom = difference<Dimension>(under, drop);
  const spout = difference<Dimension>(halfDepth, scaled(2, group));
  const cupWall = scaled(made.cupOuter, group);
  const cupInner = scaled(made.cupInner, group);
  const cupHeight = scaled(made.cupHeight, basket);
  const cupMid = difference<Dimension>(groupBottom, scaled(0.5, cupHeight));
  const pipe = scaled(made.spoutRadius, basket);
  const pipeLevel = difference<Dimension>(
    groupBottom,
    scaled(difference<never>(1, made.spoutLength), basket),
  );
  const spoutLength = scaled(made.spoutLength, basket);
  const spoutLeft = scaled(made.spoutPlace, group);
  const spoutRight = scaled(scaled<never>(-1, made.spoutPlace), group);
  const gripStart = scaled(made.gripStart, group);
  const trayTop = sum<Dimension>(plinth, trayHeight);
  const gridWidth = scaled(made.trayWidth, width);
  const gridHeight = scaled(made.gridHeight, trayHeight);
  const halfGrid = scaled(0.5, gridWidth);
  const halfTray = scaled(0.5, trayDepth);
  const wandX = scaled(scaled<never>(-1, made.wandPlace), width);
  const pivot = difference<Dimension>(under, scaled(2, wandRadius));
  const headMid = sum<Dimension>(under, scaled(0.5, head));
  const coffee =
    stream === undefined
      ? null
      : streamsOf<Dimension>({
          ...stream,
          id: "coffee",
          at: ["spoutLeft", "spoutRight"].map((part) => ({
            part,
            align: { y: "min" as const },
            turn: { x: 180 },
          })),
        });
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
                ...(tamped && {
                  tamperDiameter: "The tamper has a positive face.",
                  tamperHeight: "The tamper has a positive height.",
                }),
                mass: "The machine has a positive mass.",
              }),
            },
            tamper: {},
          },
        },
      },
      constraints: [
        {
          terms: { handleLength: 1, groupDiameter: scaled<never>(-0.5, made.gripStart) },
          minimum: made.gripRoom ?? 0,
          reason: "A whole hand fits on the handle in front of the group.",
        },
        // This row keeps the buttons on their panel, read from the sizes, since a
        // pressed button no longer rests on the face.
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
        color: colors.body,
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
        color: colors.body,
        surface: "steel",
      },
      {
        id: "head",
        shape: { type: "box", width, height: head, depth },
        color: colors.body,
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
        color: colors.dark,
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
          holes: made.slots.map((share) =>
            (
              [
                [-1, -1],
                [1, -1],
                [1, 1],
                [-1, 1],
              ] as const
            ).map(([x, y]) => ({
              x: scaled(sum<never>(share, scaled<never>(scaled<never>(0.5, x), made.slotWidth)), gridWidth),
              y: scaled(scaled<never>(y, made.slotLength), halfTray),
            })),
          ),
          depth: gridHeight,
        },
        color: colors.bright,
        surface: "steel",
      },
      {
        id: "group",
        shape: { type: "cylinder", radius: group, height: drop },
        color: colors.dark,
        surface: "steel",
      },
      {
        id: "basket",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(foot.wide, group) },
            { y: scaled(foot.high, cupHeight), outer: cupWall },
          ],
        },
        color: colors.filter,
        surface: "steel",
      },
      {
        id: "basketWall",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: cupWall, inner: cupInner },
            {
              y: scaled(difference<never>(1, foot.high), cupHeight),
              outer: cupWall,
              inner: cupInner,
            },
          ],
        },
        color: colors.filter,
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
            offset: { x: spoutRight, y: pipeLevel, z: spout },
          },
          to: {
            part: null,
            offset: { x: spoutLeft, y: pipeLevel, z: spout },
          },
        },
        color: colors.filter,
        surface: "steel",
      },
      {
        id: "spoutLeft",
        shape: {
          type: "cylinder",
          radius: pipe,
          height: spoutLength,
        },
        color: colors.filter,
        surface: "steel",
      },
      {
        id: "spoutRight",
        shape: {
          type: "cylinder",
          radius: pipe,
          height: spoutLength,
        },
        color: colors.filter,
        surface: "steel",
      },
      {
        id: "portafilterNeck",
        shape: {
          type: "strut",
          radius: scaled(neck.thick, handleRadius),
          from: {
            part: null,
            offset: { y: cupMid, z: sum(spout, scaled(neck.from, group)) },
          },
          to: { part: null, offset: { y: cupMid, z: sum(spout, gripStart) } },
        },
        color: colors.filter,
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
        color: colors.dark,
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
        color: colors.dark,
        surface: "steel",
      },
      {
        id: "wandBall",
        shape: {
          type: "ellipsoid",
          radii: {
            x: scaled(made.wandBall, wandRadius),
            y: scaled(made.wandBall, wandRadius),
            z: scaled(made.wandBall, wandRadius),
          },
        },
        color: colors.dark,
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
              z: sum(spout, scaled(made.wandBend, wandLength)),
            },
          ],
        },
        color: colors.bright,
        surface: "steel",
      },
      {
        id: "brewButton",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity<Dimension>("buttonDiameter")),
          height: scaled(made.buttonStand, travel),
        },
        color: colors.button,
        surface: "plastic",
      },
      ...(tamped ? tamper.parts : []),
      ...(coffee?.parts ?? []),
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
          offset: { x: spoutLeft, y: pipeLevel, z: spout },
        },
        child: { part: "spoutLeft", align: { y: "max" } },
      },
      {
        parent: {
          part: null,
          offset: { x: spoutRight, y: pipeLevel, z: spout },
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
      ...(tamped ? tamper.connections : []),
      ...(coffee?.connections ?? []),
    ],
    fits: [
      // Each spout meets the round spout bar on its axis.
      { parts: ["spoutBar", "spoutLeft", "spoutRight"], depth: pipe },
      // The portafilter neck is seated inside the basket wall.
      {
        enabled: { operator: ">", left: made.cupOuter, right: neck.from },
        parts: ["basketWall", "portafilterNeck"],
        depth: scaled(difference<never>(made.cupOuter, neck.from), group),
      },
      // The wand mount and steam wand meet inside the ball joint.
      {
        parts: ["wandMount", "wandBall", "wand"],
        depth: larger(wandRadius, scaled(made.wandBall, wandRadius)),
      },
    ],
    ...(coffee && { outputs: coffee.outputs }),
    ...(coffee || tamped
      ? {
          rig: {
            ...(coffee && { channels: coffee.channels }),
            ...(tamped && {
              coordinates: [
                {
                  coordinate: { of: "tamperLift" },
                  stiffness: 0,
                  damping: 0,
                  friction: 0,
                },
              ],
              loose: [
                {
                  type: "joints" as const,
                  id: "tamperLoose",
                  joints: ["tamperLift"],
                },
              ],
            }),
          },
        }
      : {}),
    relations: [
      // A cup fits under the spouts, locked in and turned out.
      {
        type: "apart",
        things: ["spoutLeft", "spoutRight"],
        from: ["trayGrid"],
        distance: made.cupRoom,
      },
      { type: "apart", things: ["tray", "trayGrid"], from: ["column"] },
      // The wand ends above the tray and hangs beside the group.
      { type: "apart", things: ["wand"], from: ["trayGrid", "plinth"] },
      { type: "apart", things: ["wandBall", "wand"], from: ["group"] },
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
        travel: made.portafilterTurn,
        carries: [
          "basket",
          "basketWall",
          "spoutBar",
          "spoutLeft",
          "spoutRight",
          "portafilterNeck",
          "portafilterHandle",
          ...(coffee?.parts.map((part) => part.id) ?? []),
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
        travel: made.wandSwing,
        carries: ["wand"],
        rides: null,
      },
      {
        id: "brewButton",
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: {
          part: null,
          offset: { y: headMid, z: sum(halfDepth, scaled(made.buttonStand, travel)) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel,
        carries: ["brewButton"],
        rides: null,
      },
      ...(tamped
        ? [
            {
              // Lifts the tamper off its place. A tamper that a hand carries away
              // is the kind `tamper`, a model of its own, which no machine
              // carries.
              id: "tamperLift",
              kind: "slider",
              at: {
                part: null,
                offset: { y: height },
                facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
              },
              travel: quantity<Dimension>("tamperHeight"),
              carries: ["tamperFace", "tamperKnob"],
              rides: null,
            } as const,
          ]
        : []),
    ],
    sites: touching([
      {
        id: "groupHead",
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
        symmetry: "none",
        at: {
          part: null,
          offset: {
            y: cupMid,
            z: sum(spout, scaled(0.5, sum<Dimension>(gripStart, handleLength))),
          },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: scaled(2, handleRadius),
        length: difference<Dimension>(handleLength, gripStart),
        rides: "portafilter",
      },
      {
        id: "cupTop",
        at: {
          part: null,
          offset: { y: trayTop, z: difference(halfDepth, halfTray) },
        },
        width: gridWidth,
        depth: trayDepth,
        rides: null,
      },
      ...(tamped ? [tamper.grip] : []),
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
type Dimension = AutoMovieArchetypeBarHospitality.Dimension;

type Affordance = AutoMovieArchetypeBarHospitality.Affordance;
