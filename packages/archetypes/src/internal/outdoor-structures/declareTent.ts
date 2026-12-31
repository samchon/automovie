import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { roundSection } from "../container-geometry/roundSection";
import { boxPart } from "../device-parts/boxPart";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { declareTentDoors } from "./declareTentDoors";
import { declareTentFrame } from "./declareTentFrame";

/** The two sides of the ridge, and the two ends with a vestibule each. */
const SIDES = ["Left", "Right"] as const;
const ENDS = ["Front", "Back"] as const;

/**
 * An outer tent of cloth over an inner one, both hollow and open at their
 * doors.
 *
 * The outer roof runs along the ridge between two upright side walls. At each
 * end a hip falls from the ridge to the lower, narrower end of the vestibule,
 * between two flanks that fall from the eaves. Every sheet is `canvas` thick,
 * the roof's measured upright. Poles and guy lines hold it, and flaps shut its
 * outer doors.
 *
 * @param cloth What was measured of the canvas, for limp flaps.
 * @param build What holds the tent up and out.
 * @param colors The color of each part.
 */
export function declareTent(
  draw: IAutoMovieModelDraw<Dimension>,
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  cloth: AutoMovieArchetypeTent.IParams["cloth"],
  build: Readonly<AutoMovieArchetypeTent.IBuild>,
  colors: Readonly<Record<AutoMovieArchetypeTent.Colored, string>>,
  detail?: AutoMovieArchetypeDetail.TMode,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTent.Affordance, Dimension> {
  const { outer, inner } = colors;
  const doors = declareTentDoors(cloth, outer);
  const canvas: Bind = quantity("canvas");
  const centre: Bind = quantity("centre");
  const wall: Bind = quantity("wall");
  const door: Bind = quantity("door");
  const doorWidth: Bind = quantity("doorWidth");
  const endWidth: Bind = quantity("endWidth");
  const cabinWidth: Bind = quantity("cabinWidth");
  const cabinLength: Bind = quantity("cabinLength");
  const cabinCentre: Bind = quantity("cabinCentre");
  const cabinWall: Bind = quantity("cabinWall");
  const innerWidth: Bind = quantity("innerWidth");
  const innerHeight: Bind = quantity("innerHeight");
  const half = (name: Dimension, sign: 1 | -1 = 1): Bind =>
    scaled(scaled<never>(0.5, sign), quantity(name));
  const cabinDepth: Bind = difference(cabinLength, scaled(2, canvas));

  // The corners of a sheet's lower face, and the same corners a cloth higher.
  const sheet = (
    id: string,
    color: string,
    corners: readonly (readonly [Bind, Bind, Bind])[],
  ): Part => ({
    id,
    color,
    shape: {
      type: "convex",
      points: corners.flatMap(([x, y, z]) => [
        { x, y, z },
        { x, y: sum(y, canvas), z },
      ]),
    },
  });

  const parts: Part[] = [...declareTentFrame(build, colors), ...doors.parts];
  const connections: Connection[] = [...doors.connections];
  for (const [side, x] of [
    ["Left", 1],
    ["Right", -1],
  ] as const) {
    parts.push(
      boxPart(`wall${side}`, canvas, wall, quantity("ridge"), outer),
      sheet(`roof${side}`, outer, [
        [0, centre, half("ridge", -1)],
        [0, centre, half("ridge")],
        [half("width", x), wall, half("ridge", -1)],
        [half("width", x), wall, half("ridge")],
      ]),
      boxPart(`innerWall${side}`, canvas, cabinWall, cabinDepth, inner),
      sheet(`innerRoof${side}`, inner, [
        [0, cabinCentre, half("cabinLength", -1)],
        [0, cabinCentre, half("cabinLength")],
        [half("cabinWidth", x), cabinWall, half("cabinLength", -1)],
        [half("cabinWidth", x), cabinWall, half("cabinLength")],
      ]),
    );
    const face = x === 1 ? "max" : "min";
    connections.push(
      placeAt(`wall${side}`, { x: half("width", x) }, { x: face, y: "min" }),
      placeAt(
        `innerWall${side}`,
        { x: half("cabinWidth", x) },
        { x: face, y: "min" },
      ),
    );
  }
  for (const [end, z] of [
    ["Front", 1],
    ["Back", -1],
  ] as const) {
    parts.push(
      sheet(`hip${end}`, outer, [
        [0, centre, half("ridge", z)],
        [half("endWidth"), door, half("base", z)],
        [half("endWidth", -1), door, half("base", z)],
      ]),
      extrudedPart(
        `innerEnd${end}`,
        [
          { x: half("cabinWidth", -1), y: 0 },
          { x: half("innerWidth", -1), y: 0 },
          { x: half("innerWidth", -1), y: innerHeight },
          { x: half("innerWidth"), y: innerHeight },
          { x: half("innerWidth"), y: 0 },
          { x: half("cabinWidth"), y: 0 },
          { x: half("cabinWidth"), y: cabinWall },
          { x: 0, y: cabinCentre },
          { x: half("cabinWidth", -1), y: cabinWall },
        ],
        canvas,
        inner,
      ),
    );
    const outward = z === 1 ? "max" : "min";
    connections.push(
      placeAt(`innerEnd${end}`, { z: half("cabinLength", z) }, { z: outward }),
    );
    for (const [side, x] of [
      ["Left", 1],
      ["Right", -1],
    ] as const) {
      const inset: Bind = scaled(scaled<never>(-1, x), canvas);
      const frame: Bind = half("width", x);
      const corner: Bind = half("endWidth", x);
      parts.push(
        sheet(`flank${end}${side}`, outer, [
          [0, centre, half("ridge", z)],
          [frame, wall, half("ridge", z)],
          [corner, door, half("base", z)],
        ]),
        {
          id: `vestibule${end}${side}`,
          color: outer,
          shape: {
            type: "convex",
            points: [
              { x: frame, y: 0, z: half("ridge", z) },
              { x: frame, y: wall, z: half("ridge", z) },
              { x: corner, y: 0, z: half("base", z) },
              { x: corner, y: door, z: half("base", z) },
              { x: sum(frame, inset), y: 0, z: half("ridge", z) },
              { x: sum(frame, inset), y: wall, z: half("ridge", z) },
              { x: sum(corner, inset), y: 0, z: half("base", z) },
              { x: sum(corner, inset), y: door, z: half("base", z) },
            ],
          },
        },
        boxPart(
          `jamb${end}${side}`,
          difference(scaled(0.5, difference(endWidth, doorWidth)), canvas),
          door,
          canvas,
          outer,
        ),
      );
      connections.push(
        placeAt(
          `jamb${end}${side}`,
          { x: half("doorWidth", x), z: half("base", z) },
          { x: x === 1 ? "min" : "max", y: "min", z: outward },
        ),
      );
    }
  }
  parts.push(
    boxPart(
      "groundsheet",
      difference(cabinWidth, scaled(2, canvas)),
      canvas,
      cabinDepth,
      colors.groundsheet,
    ),
  );
  connections.push(placeAt("groundsheet", {}, { y: "min" }));

  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeTent.Affordance, Dimension> = {
    type: "model",
    location,
    id: id ?? "tent",
    name: "relief family tent",
    draw,
    relations: [
      {
        type: "apart",
        things: [
          ...SIDES.flatMap((side) => [`innerWall${side}`, `innerRoof${side}`]),
          ...ENDS.map((end) => `innerEnd${end}`),
        ],
        from: [
          ...SIDES.flatMap((side) => [`wall${side}`, `roof${side}`]),
          ...ENDS.flatMap((end) => [
            `hip${end}`,
            ...SIDES.flatMap((side) => [
              `flank${end}${side}`,
              `vestibule${end}${side}`,
              `jamb${end}${side}`,
            ]),
          ]),
        ],
      },
    ],
    parts: parts.map((part) => ({ roughness: 0.8, ...part })),
    connections,
    // Each guy line meets its peg's top and the outer eaves corner.
    fits: SIDES.flatMap((side) =>
      (["Front", "Middle", "Back"] as const).map((row) => ({
        parts: [
          `line${row}${side}`,
          `peg${row}${side}`,
          `wall${side}`,
          `roof${side}`,
          ...(row === "Middle"
            ? []
            : [`vestibule${row}${side}`, `flank${row}${side}`]),
        ],
        depth: larger(build.line, build.peg.radius),
      })),
    ),
    joints: doors.joints,
    sites: touching([...doors.sites, ...(
      [
        ["frontDoor", half("base"), doorWidth, door],
        ["backDoor", half("base", -1), doorWidth, door],
        ["frontInnerDoor", half("cabinLength"), innerWidth, innerHeight],
        ["backInnerDoor", half("cabinLength", -1), innerWidth, innerHeight],
      ] as const
    ).map(([id, z, width, height]) => ({
      id,
      at: { part: null, offset: { z } },
      width,
      height,
    }))]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "soft",
    },
  };
  if (detail !== "high") return model;
  // The peg has a narrow shank and a head the full size of the line attachment.
  const { radius, stands } = build.peg;
  const pegHalf = scaled<Dimension>(0.5, stands);
  const neck = scaled<Dimension>({ function: "sqrt", of: 0.5 }, radius);
  const form = AutoMovieArchetypeSketch.loft<Dimension>([
    roundSection<Dimension>(scaled(-1, pegHalf), scaled(0.5, radius)),
    roundSection<Dimension>(0, neck),
    roundSection<Dimension>(pegHalf, radius),
  ]);
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: SIDES.flatMap((side) =>
      ["Front", "Middle", "Back"].map((row) => ({
        part: `peg${row}${side}`,
        form,
      })),
    ),
  });
}
type Dimension = AutoMovieArchetypeTent.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

type Connection = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelConnection,
  Dimension
>;
