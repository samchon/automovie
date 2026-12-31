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

type Dimension =
  | "width" | "thickness" | "slotWidth" | "slotHeight" | "slotRib"
  | "bladeWidth" | "bladeLength" | "gripHeight" | "gripThickness" | "mass";
type Colored = "plate" | "grip";

interface IData {
  readonly colors: Readonly<Record<Colored, string>>;
  readonly reference: Readonly<Record<Dimension, number>>;
}
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

const half = (value: E): E => AutoMovieArchetypeMeasure.product([0.5, value]);
const minus = (from: E, away: E): E => AutoMovieArchetypeMeasure.difference(from, away);
const plus = (a: E, b: E): E => AutoMovieArchetypeMeasure.sum([a, b]);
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

/** The metal tongue of a seat belt with a slot, blade and moulded grip. */
export function declareSeatbeltTonguePart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const width = size("width");
  const thickness = size("thickness");
  const slotWidth = size("slotWidth");
  const slotHeight = size("slotHeight");
  const bladeWidth = size("bladeWidth");
  const bladeLength = size("bladeLength");
  const gripHeight = size("gripHeight");
  const gripThickness = size("gripThickness");
  const railWidth: E = half(minus(width, slotWidth));
  const railX: E = plus(half(slotWidth), half(railWidth));
  const bridgeY: E = plus(slotHeight, half(gripHeight));

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    bladeMount: port(place([0, AutoMovieArchetypeMeasure.product([-1, half(bladeLength)]), 0]), "support"),
    leftRailMount: port(place([AutoMovieArchetypeMeasure.product([-1, railX]), half(slotHeight), 0]), "support"),
    rightRailMount: port(place([railX, half(slotHeight), 0]), "support"),
    gripMount: port(place([0, bridgeY, 0]), "support"),
    tipPort: port(place([0, 0, 0]), "both"),
    mouthPort: port(place([0, half(slotHeight), 0]), "both"),
    gripPort: port(place([0, bridgeY, 0]), "both"),
  };
  const sites: Record<string, Site> = {
    grip: AutoMovieArchetypeContact.grip({
      frame: place([0, bridgeY, 0]),
      length: width,
      radius: half(gripThickness),
    }),
    mouth: AutoMovieArchetypeContact.opening({
      frame: place([0, half(slotHeight), 0]),
      width: slotWidth,
      height: slotHeight,
    }),
    tip: AutoMovieArchetypeContact.tip({ frame: place([0, 0, 0]) }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites)),
  };
  const joins: Record<string, Join> = {};
  const leaf = (shape: "box", w: E, h: E, d: E, color: string, kind: AutoMovieArchetypeMatter.Kind, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: {
        ...matter(kind, color),
        shape: { type: shape, width: w, height: h, depth: d },
      },
      ports: { base: port(place([0, 0, 0])) },
      ...(drawing === undefined ? {} : { drawing }),
    });
  const attach = (name: string, mount: string, part: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(part);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", mount),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  attach("blade", "bladeMount", leaf("box", bladeWidth, bladeLength, thickness, colors.plate, "steel", params.drawings?.["body-plate"]));
  attach("leftRail", "leftRailMount", leaf("box", railWidth, slotHeight, thickness, colors.plate, "steel"));
  attach("rightRail", "rightRailMount", leaf("box", railWidth, slotHeight, thickness, colors.plate, "steel"));
  attach("grip", "gripMount", leaf("box", width, gripHeight, gripThickness, colors.grip, "plastic", params.drawings?.["body-grip"]));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      tip: AutoMovieArchetypePart.ref("body", "tipPort"),
      mouth: AutoMovieArchetypePart.ref("body", "mouthPort"),
      grip: AutoMovieArchetypePart.ref("body", "gripPort"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      tip: AutoMovieArchetypePart.ref("body", "tip"),
    },
    totalKg: size("mass"),
  });
}