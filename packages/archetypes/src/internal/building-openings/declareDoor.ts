import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { CREATE_DOOR_MEASURES_BREAKING } from "./CREATE_DOOR_MEASURES_BREAKING";
import { CREATE_DOOR_MEASURES_PLATE as PLATE } from "./CREATE_DOOR_MEASURES_PLATE";
import { CREATE_DOOR_MEASURES_PLATE_HEIGHT } from "./CREATE_DOOR_MEASURES_PLATE_HEIGHT";
import { CREATE_DOOR_MEASURES_PULL as PULL } from "./CREATE_DOOR_MEASURES_PULL";
import { CREATE_DOOR_MEASURES_PULL_HEIGHT } from "./CREATE_DOOR_MEASURES_PULL_HEIGHT";
import { DOOR_BAR as BAR } from "./DOOR_BAR";
import type { DoorDrawDimension } from "./DoorDrawDimension";

/**
 * A leaf in a frame of two jambs and a head. A sliding frame has no jamb on the
 * side its leaf runs out past.
 *
 * A hinged leaf breaks out of its frame whole, with its hardware, and the frame
 * stays.
 */
export function declareDoor(
  params: AutoMovieArchetypeDoor.IParams,
  picks: Readonly<{
    kind: AutoMovieArchetypeDoor.Kind;
    hinge: "left" | "right";
    hardware: AutoMovieArchetypeDoor.Hardware;
  }>,
  draw: IAutoMovieModelDraw<DoorDrawDimension>,
  joint: "leaf" | "hinge",
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDoor.Affordance | "leaf",
  DoorDrawDimension
> {
  type Node<T> = IAutoMovieModelDeclaration.INode<T, DoorDrawDimension>;
  type Length = IAutoMovieModelDeclaration.IBind<number, DoorDrawDimension>;
  const { id = "door", location } = params;
  const { kind, hinge } = picks;
  const hardware = kind === "sliding" ? undefined : picks.hardware;
  const deadbolt = kind === "sliding" ? undefined : params.deadbolt;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const backset = { dimension: "backset" } as const;
  const grip = { dimension: "grip" } as const;
  const sliding = kind === "sliding";
  const turns = hardware === "lever" || hardware === "knob";
  const grasp: Length = hardware === "plate" ? CREATE_DOOR_MEASURES_PULL_HEIGHT : { dimension: "hardwareHeight" };
  const above: Length = {
    operator: "+",
    left: grasp,
    right: { dimension: "deadboltRise" },
  };
  // The hinges' side, toward which a sliding leaf runs.
  const side = hinge === "right"
    ? ({ sign: 1, hinge: "max", latch: "min", pin: "min" } as const)
    : ({ sign: -1, hinge: "min", latch: "max", pin: "max" } as const);

  // What an open leaf still covers lies on its hinges' side.
  const opening: Length = sliding
    ? { operator: "-", left: width, right: SLIDING_REST }
    : { dimension: "opening" };
  const middle: Length = {
    operator: "*",
    left: -side.sign * 0.5,
    right: { operator: "-", left: width, right: opening },
  };
  const inward: IAutoMovieVector3 = { x: side.sign, y: 0, z: 0 };
  const jambs = (
    [
      { id: "jamb-left", of: "max", on: "min", side: "right" },
      { id: "jamb-right", of: "min", on: "max", side: "left" },
    ] as const
  ).filter((jamb) => !sliding || jamb.side !== hinge);
  const faces = [
    { id: "pull", edge: "max", out: 1 },
    { id: "push", edge: "min", out: -1 },
  ] as const;

  // From the latch edge toward the hinges: the backset, and there a lever's arm.
  const axis: Length = { operator: "*", left: side.sign, right: backset };
  const tip: Length = { operator: "*", left: side.sign, right: { operator: "+", left: backset, right: grip } };

  /** The hardware's axis on one face, so high and so far off the face. */
  const at = (
    edge: "min" | "max",
    offset: { x?: Length; y: Length; z?: Length },
  ): Node<IAutoMovieModelAnchor> => ({
    part: "leaf",
    align: { x: side.latch, y: "min", z: edge },
    offset: {
      x: offset.x ?? axis,
      y: offset.y,
      z: offset.z ?? 0,
    },
  });

  const parts: Node<IAutoMovieModelElement>[] = [
    ...jambs.map(
      (jamb): Node<IAutoMovieModelElement> => ({
        id: jamb.id,
        color: FRAME,
        shape: {
          type: "box",
          width: JAMB,
          height: { operator: "+", left: height, right: JAMB },
          depth: 0.1,
        },
      }),
    ),
    {
      id: "head",
      color: FRAME,
      shape: { type: "box", width, height: JAMB, depth: 0.1 },
    },
    {
      id: "leaf",
      color: "#b08a60",
      shape: { type: "box", width, height, depth: thickness },
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "leaf", align: { y: "min" } } },
    ...jambs.map(
      (jamb): Node<IAutoMovieModelConnection> => ({
        parent: { part: "leaf", align: { x: jamb.of, y: "min" } },
        child: { part: jamb.id, align: { x: jamb.on, y: "min" } },
      }),
    ),
    {
      parent: { part: "leaf", align: { y: "max" } },
      child: { part: "head", align: { y: "min" } },
    },
  ];
  const sites: Node<IAutoMovieModelSite<AutoMovieArchetypeDoor.Affordance>>[] = [
    {
      id: "aperture",
      kind: "aperture",
      at: { part: null, offset: { x: middle } },
      width: opening,
      height,
    },
  ];
  const fixed: string[] = ["leaf"];
  const latched: string[] = [];
  const deadbolted: string[] = [];
  for (const { id: face, edge, out } of faces) {
    const outward: IAutoMovieVector3 = { x: 0, y: 0, z: out };
    if (turns) {
      const off: Length = { operator: "*", left: out, right: { dimension: "projection" } };
      latched.push(`${face}-stem`, `${face}-grip`);
      parts.push({
        id: `${face}-stem`,
        color: METAL,
        shape: {
          type: "strut",
          radius: BAR,
          from: at(edge, { y: grasp }),
          to: at(edge, { y: grasp, z: off }),
        },
      });
      if (hardware === "lever")
        parts.push({
          id: `${face}-grip`,
          color: METAL,
          shape: {
            type: "strut",
            radius: BAR,
            from: at(edge, { y: grasp, z: off }),
            to: at(edge, { x: tip, y: grasp, z: off }),
            round: true,
          },
        });
      else {
        parts.push({
          id: `${face}-grip`,
          color: METAL,
          shape: {
            type: "sphere",
            radius: { operator: "/", left: grip, right: 2 },
          },
        });
        connections.push({
          parent: at(edge, { y: grasp, z: off }),
          child: { part: `${face}-grip` },
        });
      }
      sites.push({
        id: face,
        kind: "handle",
        symmetry: "none",
        grip: "power",
        at: {
          part: `${face}-grip`,
          axes: "model",
          facing:
            hardware === "lever"
              ? { out: UP, along: inward }
              : { out: outward, along: UP },
        },
        ...(hardware === "lever"
          ? {
              aperture: 2 * BAR,
              length: grip,
            }
          : { aperture: grip }),
      });
    } else if (face === "push" && !sliding) {
      fixed.push("push-plate");
      parts.push({
        id: "push-plate",
        color: METAL,
        shape: {
          type: "box",
          width: PLATE.width,
          height: PLATE.height,
          depth: 0.002,
        },
      });
      connections.push({
        parent: at(edge, { y: CREATE_DOOR_MEASURES_PLATE_HEIGHT }),
        child: { part: "push-plate", align: { z: "max" } },
      });
      sites.push({
        id: face,
        kind: "surface",
        at: {
          part: "push-plate",
          facing: { out: outward, along: { x: 1, y: 0, z: 0 } },
        },
        width: PLATE.width,
        depth: PLATE.height,
      });
    } else {
      const off = out * (PULL.clearance + BAR);
      fixed.push(`${face}-bar`);
      parts.push({
        id: `${face}-bar`,
        color: METAL,
        shape: {
          type: "strut",
          radius: BAR,
          from: at(edge, {
            y: { operator: "-", left: grasp, right: PULL.length / 2 },
            z: off,
          }),
          to: at(edge, {
            y: { operator: "+", left: grasp, right: PULL.length / 2 },
            z: off,
          }),
        },
      });
      sites.push({
        id: face,
        kind: "handle",
        symmetry: "none",
        grip: "power",
        at: {
          part: `${face}-bar`,
          axes: "model",
          facing: { out: outward, along: UP },
        },
        aperture: 2 * BAR,
        length: PULL.length,
      });
    }
  }

  if (deadbolt !== undefined) {
    fixed.push("deadbolt-cylinder", "deadbolt-keyway", "deadbolt-rose");
    deadbolted.push("deadbolt-thumbturn");
    parts.push({
      id: "deadbolt-cylinder",
      color: BRASS,
      shape: {
        type: "strut",
        radius: {
          operator: "*",
          left: 0.5,
          right: { dimension: "deadboltCylinderDiameter" },
        },
        from: at("max", { y: above }),
        to: at("max", {
          y: above,
          z: { dimension: "deadboltCylinderProjection" },
        }),
      },
    });
    parts.push({
      id: "deadbolt-keyway",
      color: KEYWAY,
      shape: {
        type: "box",
        width: {
          operator: "*",
          left: 0.12,
          right: { dimension: "deadboltCylinderDiameter" },
        },
        height: {
          operator: "*",
          left: 0.45,
          right: { dimension: "deadboltCylinderDiameter" },
        },
        depth: KEYWAY_DEPTH,
      },
    });
    connections.push({
      // Half sunk in the cylinder's face, so its dark mouth shows.
      parent: at("max", {
        y: above,
        z: { dimension: "deadboltCylinderProjection" },
      }),
      child: { part: "deadbolt-keyway" },
    });
    parts.push({
      id: "deadbolt-rose",
      color: BRASS,
      shape: {
        type: "strut",
        radius: {
          operator: "*",
          left: 0.5,
          right: { dimension: "deadboltCylinderDiameter" },
        },
        from: at("min", { y: above }),
        to: at("min", { y: above, z: -ROSE_DEPTH }),
      },
    });
    parts.push({
      id: "deadbolt-thumbturn",
      color: BRASS,
      shape: {
        type: "box",
        width: { dimension: "deadboltThumbturnLength" },
        height: THUMBTURN_HEIGHT,
        depth: THUMBTURN_DEPTH,
      },
    });
    connections.push({
      parent: at("min", {
        y: above,
        z: -(ROSE_DEPTH + THUMBTURN_DEPTH / 2),
      }),
      child: { part: "deadbolt-thumbturn" },
    });
    sites.push({
      id: "keyhole",
      kind: "socket",
      at: {
        ...at("max", {
          y: above,
          z: { dimension: "deadboltCylinderProjection" },
        }),
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
    });
  }
  // Across the face from the hinges' edge until the first plane that touches a
  // piece of hardware, so whatever reaches farthest from the latch ends it.
  const hingeEdge = {
    part: "leaf",
    align: { x: side.hinge, z: "max" },
  } as const;
  const hardwareEdge = {
    part: "leaf",
    cast: {
      from: hingeEdge,
      toward: { x: -side.sign, y: 0, z: 0 },
      stop: [
        ...(turns ? ["pull-stem", "pull-grip"] : ["pull-bar"]),
        ...(deadbolt === undefined ? [] : ["deadbolt-cylinder"]),
      ].map((part) => ({
        plane: {
          part,
          farthest: inward,
          axes: "model" as const,
          facing: { out: inward, along: UP },
        },
      })),
    },
  };
  sites.push({
    id: "knockPanel",
    kind: "surface",
    at: {
      ...hingeEdge,
      // Midway between the two edges.
      spread: { index: 1, count: 3, to: hardwareEdge },
      facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
    },
    width: { between: [hingeEdge, hardwareEdge] },
    depth: height,
  });

  return {
    type: "model",
    location,
    id,
    name: sliding ? "sliding door" : "hinged door",
    draw,
    parts,
    connections,
    sites,
    joints: [
      sliding
        ? {
            id: "slide",
            kind: "slider",
            at: {
              ...at("max", { y: grasp }),
              facing: { out: { x: 0, y: 0, z: 1 }, along: inward },
            },
            travel: opening,
            carries: fixed,
            rides: null,
          }
        : {
            id: joint,
            kind: "hinge",
            at: {
              part: "leaf",
              align: { x: side.hinge, y: "min", z: "max" },
              offset: { y: grasp },
              facing: {
                out: { x: 0, y: side.sign, z: 0 },
                along: { x: -side.sign, y: 0, z: 0 },
              },
            },
            travel: { dimension: "swing" },
            carries: fixed,
            rides: null,
          },
      // One spindle joins both levers or knobs. Its axis leaves the face about which a positive turn takes a lever's arm down.
      ...(turns
        ? [
            {
              id: "latch" as const,
              kind: "knob" as const,
              at: {
                ...at(side.pin, { y: grasp }),
                facing: {
                  out: { x: 0, y: 0, z: -side.sign },
                  along: inward,
                },
              },
              travel: { dimension: "latchTurn" } as const,
              carries: latched,
            },
          ]
        : []),
      ...(deadbolt === undefined
        ? []
        : [
            {
              id: "deadboltThumbturn" as const,
              kind: "knob" as const,
              at: {
                ...at("min", {
                  y: above,
                  z: -(ROSE_DEPTH + THUMBTURN_DEPTH / 2),
                }),
                facing: { out: { x: 0, y: 0, z: -1 }, along: inward },
              },
              travel: { dimension: "deadboltTurn" } as const,
              carries: deadbolted,
            },
          ]),
    ],
    ...(sliding
      ? {}
      : {
          fragments: [
            { id: "leaf", parts: [...fixed, ...latched, ...deadbolted] },
          ],
        }),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "wood",
      ...(sliding
        ? {}
        : { outcome: { fracture: CREATE_DOOR_MEASURES_BREAKING } }),
    },
  };
}

/** Width of a sliding leaf that stays in its frame when open, metres: an authored shape. */
const SLIDING_REST: number = 0.1;

/** Width of a jamb's and height of a head's face, metres. */
const JAMB: number = 0.05;

/** Height of the thumbturn's bar across the leaf, metres: an authored shape. */
const THUMBTURN_HEIGHT: number = 0.012;

/** Depth of the thumbturn's bar off the interior face, metres: an authored shape. */
const THUMBTURN_DEPTH: number = 0.012;

/** Depth of the deadbolt's round rose off the interior face, metres: an authored shape. */
const ROSE_DEPTH: number = 0.008;

/** Depth of the dark block that marks the keyway, metres: an authored shape. */
const KEYWAY_DEPTH: number = 0.0006;

const KEYWAY: string = "#1f1a12";

const FRAME: string = "#d8d2c4";

const METAL: string = "#8a8d91";

const BRASS: string = "#b08d57";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
