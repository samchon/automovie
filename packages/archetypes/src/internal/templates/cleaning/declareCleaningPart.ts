import { CLEANING_SIZES } from "./CLEANING_SIZES";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeCleaning } from "../../../templates/props/AutoMovieArchetypeCleaning";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Dim = "width" | "length" | "thickness" | "mass";

function port(
  xyz: readonly [Measure, Measure, Measure],
  out: readonly [number, number, number],
): IAutoMoviePartLeaf.IPort {
  return {
    accepts: "support",
    frame: { type: "facing", xyz, out, along: [1, 0, 0] },
  };
}

/** A folded cloth or sponge composed from one bevelled box and public contact sites. */
export function declareCleaningPart(
  params: AutoMovieArchetypeCleaning.IPartParams = {},
): IAutoMoviePartAssembly {
  const sizes: typeof AutoMovieArchetypeCleaning.SIZES = CLEANING_SIZES;
  const kind: AutoMovieArchetypeCleaning.Kind = params.kind ?? "cloth";
  const size = sizes[kind];
  const width: Measure = params.width ?? size.width;
  const length: Measure = params.length ?? size.length;
  const thickness: Measure = params.thickness ?? size.thickness;
  const height = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const authoredSize =
    params.width !== undefined || params.length !== undefined || params.thickness !== undefined;
  const kg = params.kg ?? (authoredSize ? undefined : size.mass);
  const material = kind === "cloth" ? "fabric" : "foam";
  const matter = kg === undefined
    ? AutoMovieArchetypeMatter.weighed(material)
    : AutoMovieArchetypeMatter.measured({
        material,
        ...(params.color === undefined ? {} : { color: params.color }),
        kg,
      });
  const body: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter,
      width,
      height: thickness,
      depth: length,
    }),
    sites: {
      grip: {
        frame: { type: "facing", xyz: [0, height, 0], out: [0, 1, 0], along: [1, 0, 0] },
        surface: {
          type: "rectangle",
          width: AutoMovieArchetypeMeasure.product([0.5, width]),
          depth: AutoMovieArchetypeMeasure.product([0.5, length]),
        },
        material,
      },
      face: {
        frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.product([-1, height]), 0], out: [0, -1, 0], along: [1, 0, 0] },
        surface: { type: "rectangle", width, depth: length },
        material,
      },
    },
    ...(params.kind === "sponge"
      ? params.squeeze === undefined ? {} : { yields: params.squeeze }
      : params.sheet === undefined
        ? {}
        : { yields: { type: "sheet" as const, along: "z" as const, ...params.sheet } }),
  };
  const rig = AutoMovieArchetypePart.frame({
    floor: port([0, 0, 0], [0, 1, 0]),
  });
  const fixed: Partial<Record<Dim, number>> = {};
  if (typeof width === "number") fixed.width = width;
  if (typeof length === "number") fixed.length = length;
  if (typeof thickness === "number") fixed.thickness = thickness;
  if (typeof kg === "number") fixed.mass = kg;
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      body: AutoMovieArchetypePart.use(body),
    },
    joins: {
      stand: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "floor"),
        AutoMovieArchetypePart.ref("body", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: {
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      face: AutoMovieArchetypePart.ref("body", "face"),
    },
    draw: AutoMovieArchetypeDraw.draw({
      family: "cleaning",
      units: { width: "m", length: "m", thickness: "m", mass: "kg" },
      fixed,
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive<"width">("m", "Expected a positive width."),
        length: AutoMovieArchetypeDraw.limitPositive<"length">("m", "Expected a positive length."),
        thickness: AutoMovieArchetypeDraw.limitPositive<"thickness">("m", "Expected a positive thickness."),
        mass: AutoMovieArchetypeDraw.limitPositive<"mass">("kg", "Expected a positive mass."),
      },
    }),
  });
}
