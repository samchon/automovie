import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];

type Dimension = "length" | "width" | "height" | "rotor" | "tailRotor" | "mass";
type Colored = "body" | "glass" | "blades" | "skids";
interface IData {
  readonly colors: Readonly<Record<Colored, string>>;
  readonly reference: Readonly<Record<Dimension, number>>;
}
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

const half = (value: E): E => AutoMovieArchetypeMeasure.product([0.5, value]);
const scale = (value: E, factor: number): E => AutoMovieArchetypeMeasure.product([factor, value]);
function place(
  xyz: readonly [E, E, E],
  turns: readonly { readonly axis: "x" | "y" | "z"; readonly degrees: number }[] = [],
): Frame {
  return { type: "turns", xyz, turns };
}
function port(frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort {
  return { frame, accepts };
}
function matter(kind: AutoMovieArchetypeMatter.Kind, color: string): AutoMovieArchetypeMatter.Matter {
  return { ...AutoMovieArchetypeMatter.shared(kind), color };
}

/** A light helicopter with skids, main rotor and tail rotor. */
export function declareHelicopterPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const length = size("length");
  const width = size("width");
  const height = size("height");
  const rotor = size("rotor");
  const tailRotor = size("tailRotor");
  const cabinHeight = scale(height, 0.34);
  const cabinLength = scale(length, 0.42);
  const cabinWidth = width;
  const cabinY = scale(height, 0.36);
  const boomWidth = scale(width, 0.24);
  const boomY = scale(height, 0.42);
  const boomLength = scale(length, 0.46);
  const tailZ = scale(length, -0.46);
  const mastY = scale(height, 0.92);

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    cabinMount: port(place([0, cabinY, 0]), "support"),
    boomMount: port(place([0, boomY, scale(length, -0.3)]), "support"),
    finMount: port(place([0, scale(height, 0.58), tailZ]), "support"),
    mastMount: port(place([0, scale(height, 0.7), 0]), "support"),
    rotorPivot: port(place([0, mastY, 0]), "support"),
    tailPivot: port(place([scale(width, 0.1), scale(height, 0.58), tailZ], [{ axis: "x", degrees: 90 }]), "support"),
    leftSkidMount: port(place([scale(width, -0.42), scale(height, 0.06), 0], [{ axis: "x", degrees: 90 }]), "support"),
    rightSkidMount: port(place([scale(width, 0.42), scale(height, 0.06), 0], [{ axis: "x", degrees: 90 }]), "support"),
    glassMount: port(place([0, cabinY, scale(cabinLength, 0.44)]), "support"),
  };
  const sites: Record<string, Site> = {
    cabin: AutoMovieArchetypeContact.seat({
      frame: place([0, cabinY, 0]),
      width: scale(cabinWidth, 0.7),
      depth: scale(cabinLength, 0.45),
    }),
    leftSkid: AutoMovieArchetypeContact.point({ frame: place([scale(width, -0.42), 0, 0]) }),
    rightSkid: AutoMovieArchetypeContact.point({ frame: place([scale(width, 0.42), 0, 0]) }),
    tail: AutoMovieArchetypeContact.point({ frame: place([0, scale(height, 0.58), tailZ]) }),
    mainRotor: AutoMovieArchetypeContact.round({ frame: place([0, mastY, 0]), radius: half(rotor) }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites)),
  };
  const joins: Record<string, Join> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const attach = (name: string, mount: string, leaf: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", mount),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  const boxLeaf = (w: E, h: E, d: E, color: string, kind: AutoMovieArchetypeMatter.Kind, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...matter(kind, color), shape: { type: "box", width: w, height: h, depth: d } },
      ports: { base: port(place([0, 0, 0])) },
      ...(drawing === undefined ? {} : { drawing }),
    });
  attach("cabin", "cabinMount", boxLeaf(cabinWidth, cabinHeight, cabinLength, colors.body, "aluminium", params.drawings?.["body-cabin"]));
  attach("boom", "boomMount", boxLeaf(boomWidth, scale(cabinHeight, 0.5), boomLength, colors.body, "aluminium"));
  attach("fin", "finMount", boxLeaf(scale(boomWidth, 0.35), scale(height, 0.3), scale(length, 0.12), colors.body, "aluminium"));
  attach("mast", "mastMount", AutoMovieArchetypePart.leaf({
    element: { ...matter("steel", colors.body), shape: { type: "cylinder", radius: scale(width, 0.04), height: scale(height, 0.22) } },
    ports: { base: port(place([0, 0, 0])) },
  }));
  attach("windshield", "glassMount", boxLeaf(scale(cabinWidth, 0.75), scale(cabinHeight, 0.45), 0.04, colors.glass, "glass"));
  uses.rotor = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: { ...matter("aluminium", colors.blades), shape: { type: "box", width: rotor, height: 0.04, depth: scale(rotor, 0.08) } },
    ports: { base: port(place([0, 0, 0])) },
  }));
  joins.rotor = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", "rotorPivot"),
    AutoMovieArchetypePart.ref("rotor", "base"),
    "endless",
  );
  controls.mainRotor = { joint: "rotor" };
  uses.tailRotor = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: { ...matter("aluminium", colors.blades), shape: { type: "box", width: 0.04, height: 0.04, depth: tailRotor } },
    ports: { base: port(place([0, 0, 0])) },
  }));
  joins.tailRotor = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", "tailPivot"),
    AutoMovieArchetypePart.ref("tailRotor", "base"),
    "endless",
  );
  controls.tailRotor = { joint: "tailRotor" };
  attach("leftSkid", "leftSkidMount", AutoMovieArchetypePart.leaf({
    element: { ...matter("aluminium", colors.skids), shape: { type: "cylinder", radius: scale(width, 0.03), height: scale(length, 0.55) } },
    ports: { base: port(place([0, 0, 0])) },
  }));
  attach("rightSkid", "rightSkidMount", AutoMovieArchetypePart.leaf({
    element: { ...matter("aluminium", colors.skids), shape: { type: "cylinder", radius: scale(width, 0.03), height: scale(length, 0.55) } },
    ports: { base: port(place([0, 0, 0])) },
  }));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
    sites: {
      cabin: AutoMovieArchetypePart.ref("body", "cabin"),
      leftSkid: AutoMovieArchetypePart.ref("body", "leftSkid"),
      rightSkid: AutoMovieArchetypePart.ref("body", "rightSkid"),
      tail: AutoMovieArchetypePart.ref("body", "tail"),
      mainRotor: AutoMovieArchetypePart.ref("body", "mainRotor"),
    },
    controls,
    totalKg: size("mass"),
  });
}