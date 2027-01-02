import { SCULPTING_STAND_REFERENCE } from "./SCULPTING_STAND_REFERENCE";
import { SCULPTING_STAND_COLORS } from "./SCULPTING_STAND_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeSculptingStand } from "../../../templates/props/AutoMovieArchetypeSculptingStand";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

function material(kind: "iron" | "steel" | "wood", allocated: boolean, color: string) {
  const base = allocated ? AutoMovieArchetypeMatter.shared(kind) : AutoMovieArchetypeMatter.weighed(kind);
  return { ...base, color };
}

/** A round base, hollow column and hinged wooden disc built from public turned solids. */
export function declareSculptingStandPart(
  params: AutoMovieArchetypeSculptingStand.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeSculptingStand.REFERENCE = SCULPTING_STAND_REFERENCE;
  const colors: typeof AutoMovieArchetypeSculptingStand.COLORS = SCULPTING_STAND_COLORS;
  const height: Measure = params.height ?? reference.height;
  const discDiameter: Measure = params.discDiameter ?? reference.discDiameter;
  const discThickness: Measure = params.discThickness ?? reference.discThickness;
  const columnDiameter: Measure = params.columnDiameter ?? reference.columnDiameter;
  const baseDiameter: Measure = params.baseDiameter ?? reference.baseDiameter;
  const baseThickness: Measure = params.baseThickness ?? reference.baseThickness;
  const rimLength: Measure = params.rimLength ?? AutoMovieArchetypeMeasure.product([2 / 7, discDiameter]);
  const authored =
    params.height !== undefined || params.discDiameter !== undefined ||
    params.discThickness !== undefined || params.columnDiameter !== undefined ||
    params.baseDiameter !== undefined || params.baseThickness !== undefined ||
    params.rimLength !== undefined;
  const allocated = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : reference.mass);
  const palette = { ...colors, ...params.colors };
  const discRadius = AutoMovieArchetypeMeasure.product([0.5, discDiameter]);
  const baseRadius = AutoMovieArchetypeMeasure.product([0.5, baseDiameter]);
  const columnRadius = AutoMovieArchetypeMeasure.product([0.5, columnDiameter]);
  const bore = AutoMovieArchetypeMeasure.product([0.44, columnDiameter]);
  const under = AutoMovieArchetypeMeasure.difference(height, discThickness);
  const columnHeight = AutoMovieArchetypeMeasure.difference(under, baseThickness);
  const baseKg = AutoMovieArchetypeMeasure.product([1800, Math.PI, baseRadius, baseRadius, baseThickness]);
  const columnKg = AutoMovieArchetypeMeasure.product([
    7850,
    Math.PI,
    AutoMovieArchetypeMeasure.difference(
      AutoMovieArchetypeMeasure.product([columnRadius, columnRadius]),
      AutoMovieArchetypeMeasure.product([bore, bore]),
    ),
    columnHeight,
  ]);
  const discKg = AutoMovieArchetypeMeasure.product([800, Math.PI, discRadius, discRadius, discThickness]);
  const base = AutoMovieArchetypeTurned.solid({
    matter: allocated ? material("iron", true, palette.base) : AutoMovieArchetypeMatter.measured({ material: "iron", color: palette.base, kg: baseKg }),
    stations: [{ y: 0, radius: baseRadius }, { y: baseThickness, radius: baseRadius }],
  });
  const column = AutoMovieArchetypeTurned.solid({
    matter: allocated ? material("steel", true, palette.column) : AutoMovieArchetypeMatter.measured({ material: "steel", color: palette.column, kg: columnKg }),
    stations: [
      { y: 0, radius: columnRadius, bore },
      { y: columnHeight, radius: columnRadius, bore },
    ],
  });
  const disc: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeTurned.solid({
      matter: allocated ? material("wood", true, palette.disc) : AutoMovieArchetypeMatter.measured({ material: "wood", color: palette.disc, kg: discKg }),
      stations: [{ y: 0, radius: discRadius }, { y: discThickness, radius: discRadius }],
    }),
    sites: {
      top: {
        frame: { type: "facing", xyz: [0, discThickness, 0], out: [0, 1, 0], along: [1, 0, 0] },
        surface: { type: "round", radius: discRadius },
        material: "wood",
      },
      edge: {
        frame: {
          type: "facing",
          xyz: [0, AutoMovieArchetypeMeasure.product([0.5, discThickness]), discRadius],
          out: [0, 0, 1],
          along: [1, 0, 0],
        },
        surface: { type: "rectangle", width: rimLength, depth: discThickness },
        material: "wood",
      },
    },
  };
  return AutoMovieArchetypePart.assemble({
    base: "base",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      base: AutoMovieArchetypePart.use(base),
      column: AutoMovieArchetypePart.use(column),
      disc: AutoMovieArchetypePart.use(disc),
    },
    joins: {
      column: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("base", "top"),
        AutoMovieArchetypePart.ref("column", "base"),
      ),
      turn: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("column", "top"),
        AutoMovieArchetypePart.ref("disc", "base"),
        "endless",
      ),
    },
    controls: { turn: { joint: "turn" } },
    ports: { base: AutoMovieArchetypePart.ref("base", "base") },
    sites: {
      top: AutoMovieArchetypePart.ref("disc", "top"),
      edge: AutoMovieArchetypePart.ref("disc", "edge"),
    },
  });
}
