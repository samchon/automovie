import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { TWICE } from "../model-laws/TWICE";
import { CREATE_DOOR_MEASURES_BREAKING } from "./CREATE_DOOR_MEASURES_BREAKING";
import { CREATE_DOOR_MEASURES_PLATE as PLATE } from "./CREATE_DOOR_MEASURES_PLATE";
import { CREATE_DOOR_MEASURES_PLATE_HEIGHT } from "./CREATE_DOOR_MEASURES_PLATE_HEIGHT";
import { CREATE_DOOR_MEASURES_PULL as PULL } from "./CREATE_DOOR_MEASURES_PULL";
import { CREATE_DOOR_MEASURES_PULL_HEIGHT } from "./CREATE_DOOR_MEASURES_PULL_HEIGHT";
import { DOOR_BAR as BAR } from "./DOOR_BAR";
import type { IDoorChoices } from "./IDoorChoices";

/**
 * A leaf in a frame of two jambs and a head. A sliding frame has no jamb on the
 * side its leaf runs out past.
 *
 * A hinged leaf breaks out of its frame whole, with its hardware, and the frame
 * stays.
 */
export function declareDoor(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeDoor.Dimension,
    IDoorChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDoor.Affordance,
  AutoMovieArchetypeDoor.Dimension
> {
  const { kind, hinge, hardware } = dimensions.choices;
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDoor.Dimension, number>
  >;
  const { width, height, thickness, backset, grip, projection } = values;
  const sliding: boolean = kind === "sliding";
  const turns: boolean = hardware === "lever" || hardware === "knob";
  const grasp: number =
    dimensions.values.hardwareHeight ?? CREATE_DOOR_MEASURES_PULL_HEIGHT;
  // The hinges' side, toward which a sliding leaf runs.
  const side = hinge === "right"
    ? ({ sign: 1, hinge: "max", latch: "min", pin: "min" } as const)
    : ({ sign: -1, hinge: "min", latch: "max", pin: "max" } as const);

  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      {
        width,
        height,
        thickness,
        backset,
        grip,
        projection,
        hardwareHeight: grasp,
      },
    );
  // The room an open leaf keeps of its own opening: a sliding leaf's 0.1 m, a
  // hinged leaf's thickness.
  const opening: number = law([
    { factor: 1, powers: { width: 1 } },
    sliding ? { factor: -0.1 } : { factor: -1, powers: { thickness: 1 } },
  ]);
  const middle: number = law([
    sliding
      ? { factor: -side.sign * 0.05 }
      : { factor: -side.sign * 0.5, powers: { thickness: 1 } },
  ]);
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
  const axis: number = law([{ factor: side.sign, powers: { backset: 1 } }]);
  const tip: number = turns
    ? law([
        { factor: side.sign, powers: { backset: 1 } },
        { factor: side.sign, powers: { grip: 1 } },
      ])
    : 0;

  /** The hardware's axis on one face, so high and so far off the face. */
  const at = (
    edge: "min" | "max",
    offset: { x?: number; y: number; z?: number },
  ): IAutoMovieModelAnchor => ({
    part: "leaf",
    align: { x: side.latch, y: "min", z: edge },
    offset: {
      x: offset.x ?? axis,
      y: offset.y,
      z: offset.z ?? 0,
    },
  });

  const parts: IAutoMovieModelElement[] = [
    ...jambs.map(
      (jamb): IAutoMovieModelElement => ({
        id: jamb.id,
        color: FRAME,
        shape: {
          type: "box",
          width: JAMB,
          height: law([
            { factor: 1, powers: { height: 1 } },
            { factor: JAMB },
          ]),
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
  const connections: IAutoMovieModelConnection[] = [
    { parent: { part: null }, child: { part: "leaf", align: { y: "min" } } },
    ...jambs.map(
      (jamb): IAutoMovieModelConnection => ({
        parent: { part: "leaf", align: { x: jamb.of, y: "min" } },
        child: { part: jamb.id, align: { x: jamb.on, y: "min" } },
      }),
    ),
    {
      parent: { part: "leaf", align: { y: "max" } },
      child: { part: "head", align: { y: "min" } },
    },
  ];
  const sites: IAutoMovieModelSite<AutoMovieArchetypeDoor.Affordance>[] = [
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
  for (const { id: face, edge, out } of faces) {
    const outward: IAutoMovieVector3 = { x: 0, y: 0, z: out };
    if (turns) {
      const off: number = law([{ factor: out, powers: { projection: 1 } }]);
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
            radius: law([{ factor: 0.5, powers: { grip: 1 } }]),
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
              aperture: AutoMovieCoreModelCompiler.derive(TWICE, { a: BAR }),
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
      const off: number = AutoMovieCoreModelCompiler.derive(
        {
          terms: [
            { factor: 1, powers: { out: 1, clearance: 1 } },
            { factor: 1, powers: { out: 1, bar: 1 } },
          ],
        },
        { out, clearance: PULL.clearance, bar: BAR },
      );
      fixed.push(`${face}-bar`);
      parts.push({
        id: `${face}-bar`,
        color: METAL,
        shape: {
          type: "strut",
          radius: BAR,
          from: at(edge, {
            y: law([
              { factor: 1, powers: { hardwareHeight: 1 } },
              { factor: -PULL.length / 2 },
            ]),
            z: off,
          }),
          to: at(edge, {
            y: law([
              { factor: 1, powers: { hardwareHeight: 1 } },
              { factor: PULL.length / 2 },
            ]),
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
        aperture: AutoMovieCoreModelCompiler.derive(TWICE, { a: BAR }),
        length: PULL.length,
      });
    }
  }

  return {
    id,
    name: sliding ? "sliding door" : "hinged door",
    dimensions,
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
            id: "hinge",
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
            travel: values.swing,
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
              travel: values.latchTurn,
              carries: latched,
            },
          ]
        : []),
    ],
    ...(sliding
      ? {}
      : { fragments: [{ id: "leaf", parts: [...fixed, ...latched] }] }),
    physics: {
      mass: values.mass,
      material: "composite",
      acoustic: "wood",
      ...(sliding
        ? {}
        : { outcome: { fracture: CREATE_DOOR_MEASURES_BREAKING } }),
    },
  };
}

/** Width of a jamb's and height of a head's face, metres. */
const JAMB: number = 0.05;

const FRAME: string = "#d8d2c4";

const METAL: string = "#8a8d91";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
