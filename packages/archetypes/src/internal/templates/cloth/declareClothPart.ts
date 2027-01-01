import { CLOTH_REFERENCE } from "./CLOTH_REFERENCE";
import { CLOTH_COLORS } from "./CLOTH_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeCloth } from "../../../templates/props/AutoMovieArchetypeCloth";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

function site(
  xyz: readonly [Measure, Measure, Measure],
  out: readonly [number, number, number],
  along: readonly [number, number, number],
  surface: Surface["surface"],
  material: string,
): Surface {
  return { frame: { type: "facing", xyz, out, along }, surface, material };
}

/** A towel or sheet lying flat, or a flag mounted on its staff. */
export function declareClothPart(
  params: AutoMovieArchetypeCloth.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeCloth.REFERENCE = CLOTH_REFERENCE;
  const colors: typeof AutoMovieArchetypeCloth.COLORS = CLOTH_COLORS;
  const palette = { ...colors, ...(params.model === "flag" ? params.colors ?? {} : {}) };
  if (params.model === "flag") return flag(params, reference.flag, palette);
  const model = params.model ?? "towel";
  const own = reference[model];
  const width: Measure = params.width ?? own.width;
  const length: Measure = params.length ?? own.length;
  const thickness: Measure = params.thickness ?? own.thickness;
  const arealMass: Measure = params.arealMass ?? own.arealMass;
  const color = params.color ?? (model === "towel" ? "#d9ccb4" : "#e9edf2");
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfLength = AutoMovieArchetypeMeasure.product([0.5, length]);
  const heldRadius = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const corner = (x: 1 | -1, z: 1 | -1): Surface =>
    site(
      [
        x === 1 ? halfWidth : AutoMovieArchetypeMeasure.product([-1, halfWidth]),
        0,
        z === 1 ? halfLength : AutoMovieArchetypeMeasure.product([-1, halfLength]),
      ],
      [0, 1, 0],
      [1, 0, 0],
      { type: "span", length: 0.02, radius: heldRadius },
      "fabric",
    );
  const body: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: AutoMovieArchetypeMatter.measured({
        material: "fabric",
        color,
        kg: AutoMovieArchetypeMeasure.product([arealMass, width, length]),
      }),
      width,
      height: thickness,
      depth: length,
    }),
    ...(params.sheet === undefined
      ? {}
      : { yields: { type: "sheet" as const, fabric: params.sheet.fabric, along: "z" as const, source: params.sheet.source } }),
    sites: {
      frontLeftCorner: corner(1, 1),
      frontRightCorner: corner(-1, 1),
      backLeftCorner: corner(1, -1),
      backRightCorner: corner(-1, -1),
    },
  };
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: { rig: AutoMovieArchetypePart.use(rig), body: AutoMovieArchetypePart.use(body) },
    joins: { rest: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("body", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: {
      frontLeftCorner: AutoMovieArchetypePart.ref("body", "frontLeftCorner"),
      frontRightCorner: AutoMovieArchetypePart.ref("body", "frontRightCorner"),
      backLeftCorner: AutoMovieArchetypePart.ref("body", "backLeftCorner"),
      backRightCorner: AutoMovieArchetypePart.ref("body", "backRightCorner"),
    },
  });
}

function flag(
  params: AutoMovieArchetypeCloth.IFlagPartParams,
  reference: (typeof AutoMovieArchetypeCloth.REFERENCE)["flag"],
  colors: Readonly<Record<AutoMovieArchetypeCloth.Colored, string>>,
): IAutoMoviePartAssembly {
  const hoist: Measure = params.width ?? reference.width;
  const fly: Measure = params.length ?? reference.length;
  const thickness: Measure = params.thickness ?? reference.thickness;
  const arealMass: Measure = params.arealMass ?? reference.arealMass;
  const staffLength: Measure = params.staffLength ?? reference.staffLength;
  const staffDiameter: Measure = params.staffDiameter ?? reference.staffDiameter;
  const radius = AutoMovieArchetypeMeasure.product([0.5, staffDiameter]);
  const authoredStaff = params.staffLength !== undefined || params.staffDiameter !== undefined;
  const staffKg: Measure = params.staffMass ?? (authoredStaff
    ? AutoMovieArchetypeMeasure.product([600, Math.PI, radius, radius, staffLength])
    : reference.staffMass);
  const clear = AutoMovieArchetypeMeasure.difference(staffLength, hoist);
  const halfClear = AutoMovieArchetypeMeasure.product([0.5, clear]);
  const halfFly = AutoMovieArchetypeMeasure.product([0.5, fly]);
  const halfThickness = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const staff: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBar.straight({
      matter: AutoMovieArchetypeMatter.measured({ material: "wood", color: colors.staff, kg: staffKg }),
      length: staffLength,
      radius,
    }),
    sites: {
      grip: site([0, halfClear, 0], [0, 0, 1], [0, 1, 0], { type: "round", radius }, "wood"),
    },
  };
  const panel: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: AutoMovieArchetypeMatter.measured({
        material: "fabric",
        color: colors.cloth,
        kg: AutoMovieArchetypeMeasure.product([arealMass, hoist, fly]),
      }),
      width: fly,
      height: hoist,
      depth: thickness,
    }),
    ...(params.sheet === undefined
      ? {}
      : { yields: { type: "sheet" as const, fabric: params.sheet.fabric, along: "z" as const, source: params.sheet.source } }),
    sites: {
      hoist: site([AutoMovieArchetypeMeasure.product([-1, halfFly]), 0, AutoMovieArchetypeMeasure.product([-1, halfThickness])], [0, 0, -1], [0, 1, 0], { type: "rectangle", width: hoist, depth: staffDiameter }, "fabric"),
    },
  };
  const panelMountX = AutoMovieArchetypeMeasure.sum([radius, halfFly]);
  const panelMountY = AutoMovieArchetypeMeasure.difference(staffLength, hoist);
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    panelMount: { accepts: "support", frame: { type: "facing", xyz: [panelMountX, panelMountY, 0], out: [0, 1, 0], along: [1, 0, 0] } },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      staff: AutoMovieArchetypePart.use(staff),
      panel: AutoMovieArchetypePart.use(panel),
    },
    joins: {
      staff: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("staff", "base")),
      panel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "panelMount"), AutoMovieArchetypePart.ref("panel", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: {
      grip: AutoMovieArchetypePart.ref("staff", "grip"),
      hoist: AutoMovieArchetypePart.ref("panel", "hoist"),
    },
  });
}
