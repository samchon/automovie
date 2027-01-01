import { PARACHUTE_CANOPY_REFERENCE } from "./PARACHUTE_CANOPY_REFERENCE";
import { PARACHUTE_CANOPY_COLORS } from "./PARACHUTE_CANOPY_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCord } from "../../../../primitives/media/AutoMovieArchetypeCord";
import { AutoMovieArchetypeSheet } from "../../../../primitives/media/AutoMovieArchetypeSheet";
import { AutoMovieArchetypeCourse } from "../../../../templates/mechanisms/AutoMovieArchetypeCourse";
import { AutoMovieArchetypeFrame } from "../../../../templates/mechanisms/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeSlides } from "../../../../templates/mechanisms/AutoMovieArchetypeSlides";
import type { AutoMovieArchetypeParachuteCanopy } from "../../../../templates/props/AutoMovieArchetypeParachuteCanopy";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** An open round canopy on eight lines, with a harness and two risers. */
export function declareParachuteCanopyPart(
  params: AutoMovieArchetypeParachuteCanopy.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: Readonly<Record<AutoMovieArchetypeParachuteCanopy.Dimension, number>> = PARACHUTE_CANOPY_REFERENCE;
  const defaults: Readonly<Record<"canopy" | "line" | "riser", string>> = PARACHUTE_CANOPY_COLORS;
  const radius: Measure = params.radius ?? reference.radius;
  const height: Measure = params.height ?? reference.height;
  const thickness: Measure = params.thickness ?? reference.thickness;
  const lineRadius: Measure = params.lineRadius ?? reference.lineRadius;
  const mass: Measure = params.mass ?? reference.mass;
  const colors = { ...defaults, ...params.colors };
  const up = { type: "turns" as const, xyz: [0, height, 0] as const, turns: [] };
  const down = {
    type: "turns" as const,
    xyz: [0, height, 0] as const,
    turns: [{ axis: "x" as const, degrees: 180 }],
  };
  const identity = { type: "turns" as const, xyz: [0, 0, 0] as const, turns: [] };
  const sheet = AutoMovieArchetypeSheet.part({
    matter: {
      material: "fabric",
      color: colors.canopy,
      roughness: 0.8,
      weight: { type: "measured", kg: mass },
    },
    outline: [
      { x: radius, y: 0 },
      { x: 0, y: radius },
      { x: AutoMovieArchetypeMeasure.product([-1, radius]), y: 0 },
      { x: 0, y: AutoMovieArchetypeMeasure.product([-1, radius]) },
    ],
    thickness,
    fabric: { bending: 0.001 },
    along: "x",
    source: "ParachuteCanopy",
    pins: { center: [0, 0] },
  });
  const canopy = {
    ...sheet,
    sites: {
      ...sheet.sites,
      middle: AutoMovieArchetypeContact.of({ frame: identity, shape: { type: "point" } }),
    },
  };
  const lineMatter = {
    material: "fabric",
    color: colors.line,
    roughness: 0.8,
    weight: { type: "density" as const, kgPerM3: 600 },
  };
  const lineYield = {
    stretch: 5000,
    bend: 1e-4,
    twist: 1e-4,
    damping: 0.05,
    source: "ParachuteCanopy",
  };
  const lines = AutoMovieArchetypeCourse.part({
    member: AutoMovieArchetypeCord.round({
      matter: lineMatter,
      points: [[radius, height, 0], [0, 0, 0]],
      radius: lineRadius,
      yields: { type: "cord", matter: lineYield },
    }),
    course: { shape: { type: "circle" }, count: 8 },
    publish: { ports: { tip: "end" } },
  });
  const riser = (x: number) =>
    AutoMovieArchetypeCord.round({
      matter: { ...lineMatter, color: colors.riser },
      points: [[x, 0, 0], [x, 0.5, 0]],
      radius: lineRadius,
      yields: { type: "cord", matter: lineYield },
    });
  const heldNames = ["left", "right"].flatMap((side) =>
    [0, 1, 2, 3].map((index) => `${side}${index} held`),
  );
  const sites = {
    harness: AutoMovieArchetypeContact.of({ frame: identity, shape: { type: "point" } }),
    middle: AutoMovieArchetypeContact.of({ frame: up, shape: { type: "point" } }),
    ...Object.fromEntries(
      heldNames.map((name, index) => {
        const sign = index < 4 ? 1 : -1;
        const degrees = (index % 4) * 22.5;
        const x = AutoMovieArchetypeMeasure.product<never>([
          sign * 0.225,
          AutoMovieArchetypeMeasure.cos(degrees),
        ]);
        const z = AutoMovieArchetypeMeasure.product<never>([
          0.225,
          AutoMovieArchetypeMeasure.sin(degrees),
        ]);
        return [
          name,
          AutoMovieArchetypeContact.of({
            frame: {
              type: "turns",
              xyz: [x, 0.4, z],
              turns: [],
            },
            shape: { type: "point" },
          }),
        ];
      }),
    ),
  };
  const body = AutoMovieArchetypeFrame.part({
    base: "frame",
    body: AutoMovieArchetypePart.frame(
      {
        base: { frame: identity, accepts: "both" },
        top: { frame: down, accepts: "support" },
      },
      sites,
    ),
    members: {
      lines: {
        part: lines,
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("frame", "base"),
      },
      riserLeft: {
        part: riser(-0.17),
        demand: { mount: "start" },
        at: AutoMovieArchetypePart.ref("frame", "base"),
      },
      riserRight: {
        part: riser(0.17),
        demand: { mount: "start" },
        at: AutoMovieArchetypePart.ref("frame", "base"),
      },
    },
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("frame", "base"), top: AutoMovieArchetypePart.ref("frame", "top") },
      sites: {
        harness: AutoMovieArchetypePart.ref("frame", "harness"),
        middle: AutoMovieArchetypePart.ref("frame", "middle"),
        ...Object.fromEntries(
          heldNames.map((name) => [name, AutoMovieArchetypePart.ref("frame", name)]),
        ),
      },
    },
  });
  return AutoMovieArchetypeSlides.part({
    base: "body",
    body,
    slides: {
      sinks: {
        part: canopy,
        at: AutoMovieArchetypePart.ref("body", "top"),
        demand: { mount: "center" },
        travel: [0, 1.5],
        publish: { sites: { middle: "middle" } },
      },
    },
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("body", "base"), top: AutoMovieArchetypePart.ref("body", "top") },
      sites: {
        harness: AutoMovieArchetypePart.ref("body", "harness"),
        middle: AutoMovieArchetypePart.ref("sinks", "middle"),
        ...Object.fromEntries(
          heldNames.map((name) => [name, AutoMovieArchetypePart.ref("body", name)]),
        ),
      },
    },
  });
}
