import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { shutUntil } from "../rig-ties/shutUntil";
import { stroked } from "../rig-ties/stroked";
import { DOOR_COLORS } from "./DOOR_COLORS";
import type { DoorDrawDimension } from "./DoorDrawDimension";
import type { IDoorMotion } from "./IDoorMotion";

/**
 * A leaf in a frame of two jambs and a head. A sliding leaf runs out between the
 * two halves of the jamb on its side, as into the pocket of a wall.
 *
 * The latch's bolt stands out of the leaf's edge and goes in as the lever or the
 * knob turns; the deadbolt's comes out as its thumbturn does. Each lies in an
 * opening of the jamb. The leaf is one solid, so a drawn bolt lies inside its
 * wood. A shut leaf stays shut while either bolt still lies in its opening.
 *
 * A hinged leaf breaks out of its frame whole, with its hardware, and the frame
 * stays.
 */
export function declareDoor(
  params: AutoMovieArchetypeDoor.IParams,
  draw: IAutoMovieModelDraw<DoorDrawDimension>,
  joint: "leaf" | "hinge" | "slide",
  build: AutoMovieArchetypeDoor.IBuild,
  { name, runs: sliding, locks }: Readonly<IDoorMotion>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDoor.Affordance | "leaf",
  DoorDrawDimension
> {
  type Node<T> = IAutoMovieModelDeclaration.INode<T, DoorDrawDimension>;
  type Length = IAutoMovieModelDeclaration.IBind<number, DoorDrawDimension>;
  const colors = { ...DOOR_COLORS, ...params.colors };
  const { id = "door", location, hinge } = params;
  const hardware = locks ? params.hardware : undefined;
  const deadbolt = locks ? params.deadbolt : undefined;
  const { jamb: JAMB, bar: BAR, plate, pull, latchBolt, strike } = build;
  const {
    rose: ROSE_DEPTH,
    thumbturnDepth: THUMBTURN_DEPTH,
    ...bolt
  } = build.deadbolt;
  // Both the body of the thumbturn and its contact share this axial offset.
  const thumbturnZ = scaled<DoorDrawDimension>(
    -1,
    sum<DoorDrawDimension>(ROSE_DEPTH, scaled<DoorDrawDimension>(0.5, THUMBTURN_DEPTH)),
  );
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const backset = { dimension: "backset" } as const;
  const grip = { dimension: "grip" } as const;
  const force = { dimension: "force" } as const;
  // From the latch edge to where the hand opens the leaf, at the middle of a lever's arm.
  const hand: Length = hardware === "lever" ? sum(backset, scaled(0.5, grip)) : backset;
  const turns = hardware === "lever" || hardware === "knob";
  const grasp: Length = hardware === "plate"
    ? pull.y
    : { dimension: "hardwareHeight" };
  const above: Length = {
    operator: "+",
    left: grasp,
    right: { dimension: "deadboltRise" },
  };
  // The hinges' side, toward which a sliding leaf runs.
  const side = hinge === "right"
    ? ({ sign: 1, hinge: "max", latch: "min", pin: "min" } as const)
    : ({ sign: -1, hinge: "min", latch: "max", pin: "max" } as const);

  // A sliding leaf leaves `build.rest` inside its jamb pocket.
  const slidingOpening: Length = {
    operator: "-",
    left: width,
    right: build.rest,
  };
  const inward: IAutoMovieVector3 = { x: side.sign, y: 0, z: 0 };
  const jambs = (
    [
      { id: "jamb-left", of: "max", on: "min", side: "right" },
      { id: "jamb-right", of: "min", on: "max", side: "left" },
    ] as const
  ).filter((jamb) => !sliding || jamb.side !== hinge);
  const halves = [
    { id: "jamb-pocket-front", out: 1, near: "min" },
    { id: "jamb-pocket-back", out: -1, near: "max" },
  ] as const;
  const faces = [
    { id: "pull", edge: "max", out: 1 },
    { id: "push", edge: "min", out: -1 },
  ] as const;

  // From the latch edge toward the hinges: the backset, and there a lever's arm.
  const axis: Length = { operator: "*", left: side.sign, right: backset };
  const tip: Length = {
    operator: "*",
    left: side.sign,
    right: { operator: "+", left: backset, right: grip },
  };

  // What the jamb beside the latch edge is cut out for, by its middle's height.
  const strikes = [
    ...(turns
      ? [{ y: grasp, depth: latchBolt.thickness, height: latchBolt.height }]
      : []),
    ...(deadbolt === undefined
      ? []
      : [{ y: above, depth: bolt.diameter, height: bolt.diameter }]),
  ];
  const tall: Length = { operator: "+", left: height, right: JAMB };
  const isStruck = (of: "min" | "max"): boolean =>
    strikes.length > 0 && of === side.latch;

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
        color: colors.frame,
        shape: isStruck(jamb.of)
          ? {
              type: "extrusion",
              outer: rectangleOutline<DoorDrawDimension>(build.frame, tall, {
                x: 0,
                y: { operator: "*", left: 0.5, right: tall },
              }),
              holes: strikes.map((hole) =>
                rectangleOutline<DoorDrawDimension>(
                  sum<DoorDrawDimension>(hole.depth, scaled<DoorDrawDimension>(2, strike)),
                  sum<DoorDrawDimension>(hole.height, scaled<DoorDrawDimension>(2, strike)),
                  { x: 0, y: hole.y },
                ),
              ),
              depth: JAMB,
            }
          : { type: "box", width: JAMB, height: tall, depth: build.frame },
      }),
    ),
    ...(sliding ? halves : []).map(
      (half): Node<IAutoMovieModelElement> => ({
        id: half.id,
        color: colors.frame,
        shape: {
          type: "box",
          width: JAMB,
          height: tall,
          depth: {
            operator: "-",
            left: difference<DoorDrawDimension>(scaled<DoorDrawDimension>(0.5, build.frame), strike),
            right: scaled(0.5, thickness),
          },
        },
      }),
    ),
    {
      id: "head",
      color: colors.frame,
      shape: { type: "box", width, height: JAMB, depth: build.frame },
    },
    {
      id: "leaf",
      color: colors.leaf,
      shape: { type: "box", width, height, depth: thickness },
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "leaf", align: { y: "min" } } },
    ...jambs.map(
      (jamb): Node<IAutoMovieModelConnection> =>
        isStruck(jamb.of)
          ? {
              // Its outline stands across the wall, its depth along it.
              parent: {
                part: "leaf",
                align: { x: jamb.of, y: "min" },
                turn: { y: 90 },
              },
              child: { part: jamb.id, align: { y: "min", z: jamb.on } },
            }
          : {
              parent: { part: "leaf", align: { x: jamb.of, y: "min" } },
              child: { part: jamb.id, align: { x: jamb.on, y: "min" } },
            },
    ),
    ...(sliding ? halves : []).map(
      (half): Node<IAutoMovieModelConnection> => ({
        parent: {
          part: "leaf",
          align: {
            x: side.hinge,
            y: "min",
            z: half.near === "min" ? "max" : "min",
          },
          offset: { z: scaled<DoorDrawDimension>(half.out, strike) },
        },
        child: {
          part: half.id,
          align: { x: side.latch, y: "min", z: half.near },
        },
      }),
    ),
    {
      parent: { part: "leaf", align: { y: "max" } },
      child: { part: "head", align: { y: "min" } },
    },
  ];
  // For a hinged leaf, measure the clear passage between the latch jamb and
  // whichever back corner of the swung leaf reaches farthest into the doorway.
  const latchSide: Node<IAutoMovieModelAnchor> = {
    part: "leaf",
    align: { x: side.latch, y: "min" },
  };
  const hingeSide: Node<IAutoMovieModelAnchor> = {
    part: "leaf",
    align: { x: side.hinge, y: "min" },
  };
  const swung = (
    reach: Readonly<Partial<Record<"x" | "z", Length>>>,
  ): Node<IAutoMovieModelAnchor> => ({
    part: "leaf",
    align: { x: side.hinge, y: "min", z: "max" },
    turn: { y: scaled(side.sign, { dimension: "swing" }) },
    reach,
  });
  const planeAt = (
    point: Node<IAutoMovieModelAnchor>,
  ): Node<IAutoMovieModelAnchor> => ({
    part: null,
    spread: { index: 1, count: 2, to: point },
    facing: { out: inward, along: UP },
  });
  const behindLatch: Node<IAutoMovieModelAnchor> = {
    part: "leaf",
    align: { x: side.latch, y: "min" },
    offset: { x: scaled(-side.sign, thickness) },
  };
  const leafStop: Node<IAutoMovieModelAnchor> = {
    part: null,
    cast: {
      from: behindLatch,
      toward: inward,
      stop: [
        { plane: planeAt(swung({ z: scaled(-1, thickness) })) },
        {
          plane: planeAt(
            swung({
              x: scaled(-side.sign, width),
              z: scaled(-1, thickness),
            }),
          ),
        },
      ],
    },
  };
  const clearEnd: Node<IAutoMovieModelAnchor> = {
    part: null,
    cast: {
      from: hingeSide,
      toward: { x: -side.sign, y: 0, z: 0 },
      stop: [{ plane: planeAt(leafStop) }, { plane: planeAt(latchSide) }],
    },
  };
  const sites: Node<IAutoMovieModelSite<AutoMovieArchetypeDoor.Affordance>>[] = [
    sliding
      ? {
          id: "aperture",
          at: { part: null, offset: { x: scaled<DoorDrawDimension>(scaled<never>(-side.sign, 0.5), build.rest) } },
          width: slidingOpening,
          height,
        }
      : {
          id: "aperture",
          rides: null,
          at: {
            ...latchSide,
            spread: { index: 1, count: 3, to: clearEnd },
          },
          width: { between: [latchSide, clearEnd] },
          height,
        },
  ];
  const fixed: string[] = ["leaf"];
  const latched: string[] = [];
  const deadbolted: string[] = [];
  const fits: Node<IAutoMovieModelFit>[] = [];
  for (const { id: face, edge, out } of faces) {
    const outward: IAutoMovieVector3 = { x: 0, y: 0, z: out };
    if (turns) {
      const off: Length = {
        operator: "*",
        left: out,
        right: { dimension: "projection" },
      };
      latched.push(`${face}-stem`, `${face}-grip`);
      parts.push({
        id: `${face}-stem`,
        color: colors.metal,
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
          color: colors.metal,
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
          color: colors.metal,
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
      fits.push({
        parts: [`${face}-stem`, `${face}-grip`],
        depth:
          hardware === "lever"
            ? BAR
            : { operator: "max", left: BAR, right: scaled(0.5, grip) },
      });
      sites.push({
        id: face,
        symmetry: "none",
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
              aperture: scaled<DoorDrawDimension>(2, BAR),
              length: grip,
            }
          : { aperture: grip }),
      });
    } else if (face === "push" && !sliding) {
      fixed.push("push-plate");
      parts.push({
        id: "push-plate",
        color: colors.metal,
        shape: {
          type: "box",
          width: plate.width,
          height: plate.height,
          depth: plate.thickness,
        },
      });
      connections.push({
        parent: at(edge, { y: plate.y }),
        child: { part: "push-plate", align: { z: "max" } },
      });
      sites.push({
        id: face,
        at: {
          part: "push-plate",
          facing: { out: outward, along: { x: 1, y: 0, z: 0 } },
        },
        width: plate.width,
        depth: plate.height,
      });
    } else {
      const off = scaled<DoorDrawDimension>(out, sum<DoorDrawDimension>(pull.clearance, BAR));
      fixed.push(`${face}-bar`);
      parts.push({
        id: `${face}-bar`,
        color: colors.metal,
        shape: {
          type: "strut",
          radius: BAR,
          from: at(edge, {
            y: { operator: "-", left: grasp, right: scaled<DoorDrawDimension>(0.5, pull.length) },
            z: off,
          }),
          to: at(edge, {
            y: { operator: "+", left: grasp, right: scaled<DoorDrawDimension>(0.5, pull.length) },
            z: off,
          }),
        },
      });
      sites.push({
        id: face,
        symmetry: "none",
        at: {
          part: `${face}-bar`,
          axes: "model",
          facing: { out: outward, along: UP },
        },
        aperture: scaled<DoorDrawDimension>(2, BAR),
        length: pull.length,
      });
    }
  }

  // The latch edge, midway through the leaf's thickness.
  const edgeAt = (
    y: Length,
    x: Length = 0,
  ): Node<IAutoMovieModelAnchor> => ({
    part: "leaf",
    align: { x: side.latch, y: "min" },
    offset: { x: scaled<DoorDrawDimension>(side.sign, x), y },
  });
  if (turns) {
    parts.push({
      id: "latch-bolt",
      color: colors.bolt,
      shape: {
        type: "box",
        width: latchBolt.throw,
        height: latchBolt.height,
        depth: latchBolt.thickness,
      },
    });
    connections.push({
      parent: edgeAt(grasp),
      child: { part: "latch-bolt", align: { x: side.hinge } },
    });
  }
  if (deadbolt !== undefined) {
    parts.push({
      id: "deadbolt-bolt",
      color: colors.bolt,
      shape: {
        type: "strut",
        radius: scaled<DoorDrawDimension>(0.5, bolt.diameter),
        from: edgeAt(above, bolt.sunk),
        to: edgeAt(above, sum<DoorDrawDimension>(bolt.sunk, bolt.throw)),
      },
    });
    fixed.push("deadbolt-cylinder", "deadbolt-keyway", "deadbolt-rose");
    deadbolted.push("deadbolt-thumbturn");
    parts.push({
      id: "deadbolt-cylinder",
      color: colors.bolt,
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
      color: colors.keyway,
      shape: {
        type: "box",
        width: {
          operator: "*",
          left: bolt.keywayWidth,
          right: { dimension: "deadboltCylinderDiameter" },
        },
        height: {
          operator: "*",
          left: bolt.keywayHeight,
          right: { dimension: "deadboltCylinderDiameter" },
        },
        depth: bolt.keywayDepth,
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
    fits.push(
      // A drawn deadbolt lies inside the solid leaf.
      { parts: ["leaf", "deadbolt-bolt"], depth: sum<DoorDrawDimension>(bolt.sunk, bolt.throw) },
      {
        parts: ["deadbolt-cylinder", "deadbolt-keyway"],
        depth: scaled<DoorDrawDimension>(0.5, bolt.keywayDepth),
      },
    );
    parts.push({
      id: "deadbolt-rose",
      color: colors.bolt,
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
      color: colors.bolt,
      shape: {
        type: "box",
        width: { dimension: "deadboltThumbturnLength" },
        height: bolt.thumbturnHeight,
        depth: THUMBTURN_DEPTH,
      },
    });
    connections.push({
      parent: at("min", {
        y: above,
        z: thumbturnZ,
      }),
      child: { part: "deadbolt-thumbturn" },
    });
    sites.push({
      id: "keyhole",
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
    name,
    draw,
    parts: parts.map((part) => ({ roughness: 0.8, ...part })),
    connections,
    ...(fits.length > 0 ? { fits } : {}),
    sites: touching(sites),
    // The deadbolt's cylinder and rose lie on the leaf, and its thumbturn clears
    // both the hardware below it and the door frame throughout its travel.
    ...(deadbolt === undefined
      ? {}
      : {
          relations: [
            {
              type: "on" as const,
              things: ["deadbolt-cylinder", "deadbolt-rose"],
              of: "leaf",
            },
            {
              type: "apart" as const,
              things: [
                "deadbolt-cylinder",
                "deadbolt-rose",
                "deadbolt-thumbturn",
              ],
              from: turns
                ? ["pull-stem", "pull-grip", "push-stem", "push-grip"]
                : ["pull-bar", "push-plate"],
            },
            {
              type: "apart" as const,
              things: ["deadbolt-thumbturn"],
              from: ["jamb-left", "jamb-right", "head"],
            },
          ],
        }),
    joints: [
      sliding
        ? {
            id: joint,
            kind: "slider",
            at: {
              ...at("max", { y: grasp }),
              facing: { out: { x: 0, y: 0, z: 1 }, along: inward },
            },
            travel: slidingOpening,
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
              kind: "hinge" as const,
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
            {
              id: "latchBolt" as const,
              kind: "slider" as const,
              at: { ...edgeAt(grasp), facing: { out: UP, along: inward } },
              travel: latchBolt.throw,
              carries: ["latch-bolt"],
            },
          ]
        : []),
      ...(deadbolt === undefined
        ? []
        : [
            {
              id: "deadboltThumbturn" as const,
              kind: "hinge" as const,
              at: {
                ...at("min", {
                  y: above,
                  z: thumbturnZ,
                }),
                facing: { out: { x: 0, y: 0, z: -1 }, along: inward },
              },
              travel: { dimension: "deadboltTurn" } as const,
              carries: deadbolted,
            },
            {
              id: "deadbolt" as const,
              kind: "slider" as const,
              at: {
                ...edgeAt(above),
                facing: { out: UP, along: { x: -side.sign, y: 0, z: 0 } },
              },
              travel: bolt.throw,
              carries: ["deadbolt-bolt"],
            },
          ]),
    ],
    rig: {
      // Friction holds a slide with the opening force, and a hinge with its moment at the hand.
      coordinates: [
        {
          coordinate: { of: joint },
          friction: sliding
            ? force
            : { operator: "*", left: force, right: difference(width, hand) },
        },
      ],
      ...(turns || deadbolt !== undefined
        ? {
            couplings: [
              ...(turns
                ? [
                    stroked<DoorDrawDimension>("latchBolt", "latch"),
                    shutUntil<DoorDrawDimension>(
                      joint,
                      "latch",
                      scaled(latchBolt.release, { dimension: "latchTurn" }),
                    ),
                  ]
                : []),
              ...(deadbolt === undefined
                ? []
                : [
                    stroked<DoorDrawDimension>("deadbolt", "deadboltThumbturn"),
                    {
                      // Thrown while the leaf stands open, it holds nothing.
                      type: "sum" as const,
                      id: "deadboltCatch",
                      terms: [{ coordinate: { of: joint }, factor: 1 }],
                      range: { least: 0, most: 0 },
                      while: [
                        {
                          coordinate: { of: joint },
                          range: { least: 0, most: 0 },
                        },
                        {
                          coordinate: { of: "deadboltThumbturn" },
                          range: {
                            least: scaled(bolt.holds, {
                              dimension: "deadboltTurn",
                            }),
                            most: { dimension: "deadboltTurn" } as const,
                          },
                        },
                      ],
                    },
                  ]),
            ],
          }
        : {}),
    },
    ...(sliding
      ? {}
      : {
          fragments: [
            {
              id: "leaf",
              parts: [
                ...fixed,
                ...latched,
                ...deadbolted,
                ...(turns ? ["latch-bolt"] : []),
                ...(deadbolt === undefined ? [] : ["deadbolt-bolt"]),
              ],
            },
          ],
        }),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "wood",
      ...(sliding
        ? {}
        : { outcome: { fracture: build.breaking } }),
    },
  };
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
