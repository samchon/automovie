import { LIGHTER_MODELS } from "./LIGHTER_MODELS";
import { LIGHTER_BUILD } from "./LIGHTER_BUILD";
import { LIGHTER_COLORS } from "./LIGHTER_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeLighter } from "../../../templates/props/AutoMovieArchetypeLighter";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

function material(kind: "plastic" | "steel", allocated: boolean, color: string) {
  const base = allocated ? AutoMovieArchetypeMatter.shared(kind) : AutoMovieArchetypeMatter.weighed(kind);
  return { ...base, color };
}

/** A pocket lighter composed from body, hinged wheel and sliding valve blocks. */
export function declareLighterPart(
  params: AutoMovieArchetypeLighter.IPartParams = {},
): IAutoMoviePartAssembly {
  const models: typeof AutoMovieArchetypeLighter.MODELS = LIGHTER_MODELS;
  const stock: typeof AutoMovieArchetypeLighter.BUILD = LIGHTER_BUILD;
  const colors: typeof AutoMovieArchetypeLighter.COLORS = LIGHTER_COLORS;
  const model = params.model ?? "J26";
  const own = models[model] ?? models.J26!;
  const width: Measure = params.width ?? own.width;
  const depth: Measure = params.diameter ?? own.diameter;
  const length: Measure = params.length ?? own.length;
  const wheelDiameter: Measure = params.wheelDiameter ?? AutoMovieArchetypeMeasure.product([0.6, depth]);
  const wheelWidth: Measure = params.wheelWidth ?? AutoMovieArchetypeMeasure.product([0.4, width]);
  const buttonDepth: Measure = params.buttonDepth ?? AutoMovieArchetypeMeasure.product([0.25, depth]);
  const buttonHeight: Measure = params.buttonHeight ?? AutoMovieArchetypeMeasure.product([0.3, depth]);
  const buttonWidth: Measure = AutoMovieArchetypeMeasure.product([stock.button, width]);
  const buttonTravel: Measure = params.buttonTravel ?? 0.003;
  const flameHeight: Measure = params.flameHeight ?? 0.015;
  const authored = params.width !== undefined || params.diameter !== undefined ||
    params.length !== undefined || params.wheelDiameter !== undefined ||
    params.wheelWidth !== undefined || params.buttonDepth !== undefined ||
    params.buttonHeight !== undefined || params.buttonTravel !== undefined ||
    params.flameHeight !== undefined;
  const allocated = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : own.mass);
  const palette = { ...colors, ...params.colors };
  const wheelRadius = AutoMovieArchetypeMeasure.product([0.5, wheelDiameter]);
  const top = AutoMovieArchetypeMeasure.difference(length, wheelDiameter);
  const middle = AutoMovieArchetypeMeasure.product([0.5, top]);
  const wheelCenterY = AutoMovieArchetypeMeasure.difference(length, wheelRadius);
  const wheelCenterZ = AutoMovieArchetypeMeasure.product([stock.wheel, depth]);
  const buttonZ = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(buttonDepth, depth)]);
  const buttonCenterY = AutoMovieArchetypeMeasure.sum([top, AutoMovieArchetypeMeasure.product([0.5, buttonHeight])]);
  const padY = AutoMovieArchetypeMeasure.difference(buttonCenterY, middle);
  const flameY = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.sum([length, flameHeight]),
    middle,
  );
  const flameZ = AutoMovieArchetypeMeasure.product([stock.flame, depth]);
  const body: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: material("plastic", allocated, palette.body),
      width,
      height: top,
      depth,
    }),
    sites: {
      grip: {
        frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, -1], along: [0, 1, 0] },
        surface: { type: "span", length: top, radius: AutoMovieArchetypeMeasure.product([0.5, depth]) },
        material: "plastic",
      },
      flame: {
        frame: { type: "facing", xyz: [0, flameY, flameZ], out: [0, 1, 0], along: [1, 0, 0] },
        surface: { type: "point" },
        material: "steel",
      },
    },
  };
  const wheel: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: material("steel", allocated, palette.wheel),
      width: wheelWidth,
      height: wheelDiameter,
      depth: wheelDiameter,
    }),
    ports: {
      base: {
        accepts: "both",
        frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "z", degrees: -90 }] },
      },
      axle: {
        accepts: "base",
        frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "z", degrees: -90 }] },
      },
    },
  };
  const valve: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: material("plastic", allocated, palette.button),
      width: buttonWidth,
      height: buttonHeight,
      depth: buttonDepth,
    }),
    ports: {
      base: {
        accepts: "both",
        frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "x", degrees: 180 }] },
      },
      button: {
        accepts: "base",
        frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "x", degrees: 180 }] },
      },
    },
    sites: {
      valvePad: {
        frame: {
          type: "facing",
          xyz: [0, AutoMovieArchetypeMeasure.product([0.5, buttonHeight]), 0],
          out: [0, 1, 0],
          along: [1, 0, 0],
        },
        surface: { type: "rectangle", width: buttonWidth, depth: buttonDepth },
        material: "plastic",
      },
    },
  };
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    wheelMount: {
      accepts: "support",
      frame: {
        type: "turns",
        xyz: [0, wheelCenterY, wheelCenterZ],
        turns: [{ axis: "z", degrees: -90 }],
      },
    },
    valveMount: {
      accepts: "support",
      frame: {
        type: "turns",
        xyz: [0, buttonCenterY, buttonZ],
        turns: [{ axis: "x", degrees: 180 }],
      },
    },
  });
  void padY;
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      body: AutoMovieArchetypePart.use(body),
      wheel: AutoMovieArchetypePart.use(wheel),
      valve: AutoMovieArchetypePart.use(valve),
    },
    joins: {
      body: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("body", "base")),
      wheel: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("rig", "wheelMount"),
        AutoMovieArchetypePart.ref("wheel", "axle"),
        [0, stock.strike],
      ),
      valve: AutoMovieArchetypePart.slide(
        AutoMovieArchetypePart.ref("rig", "valveMount"),
        AutoMovieArchetypePart.ref("valve", "button"),
        [0, buttonTravel],
      ),
    },
    controls: {
      wheel: { joint: "wheel" },
      valve: { joint: "valve" },
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: {
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      flame: AutoMovieArchetypePart.ref("body", "flame"),
      valvePad: AutoMovieArchetypePart.ref("valve", "valvePad"),
    },
  });
}
