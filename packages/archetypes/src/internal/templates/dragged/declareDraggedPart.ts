import type {
  IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf, IAutoMoviePartPort, IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];

type Kind = "plough" | "harrow" | "log" | "sledge";
type Dimension = "length" | "width" | "height" | "mass" | "bedLength" | "handleHeight" | "handleSpread";
type Colored = "metal" | "wood";
interface IData { readonly colors: Readonly<Record<Colored, string>>; readonly reference: Readonly<Record<Dimension, number>>; }
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly kind?: Kind;
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const scale = (v: E, f: number): E => AutoMovieArchetypeMeasure.product([f, v]);
const plus = (a: E, b: E): E => AutoMovieArchetypeMeasure.sum([a, b]);
function place(xyz: readonly [E, E, E], turns: readonly { readonly axis: "x" | "y" | "z"; readonly degrees: number }[] = []): Frame { return { type: "turns", xyz, turns }; }
function port(frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort { return { frame, accepts }; }
function matter(kind: AutoMovieArchetypeMatter.Kind, color: string): AutoMovieArchetypeMatter.Matter { return { ...AutoMovieArchetypeMatter.shared(kind), color }; }

/** A load drawn along the ground, with its front toward +Z. */
export function declareDraggedPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const kind: Kind = params.kind ?? "plough";
  const length = size("length");
  const width = size("width");
  const height = size("height");
  const bedLength = size("bedLength");
  const handleHeight = size("handleHeight");
  const handleSpread = size("handleSpread");
  const halfLength = half(length);
  const couplingZ: E = halfLength;
  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    couplingPort: port(place([0, height, couplingZ]), "both"),
  };
  const sites: Record<string, Site> = {
    coupling: AutoMovieArchetypeContact.point({ frame: place([0, height, couplingZ]) }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, Join> = {};
  const attach = (name: string, frame: Frame, leaf: IAutoMoviePartLeaf): void => {
    mounts[`${name}Mount`] = port(frame, "support");
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `${name}Mount`), AutoMovieArchetypePart.ref(name, "base"));
  };
  const solid = (shape: "box" | "cylinder", dims: readonly [E, E, E], color: string, kindOf: AutoMovieArchetypeMatter.Kind): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: {
        ...matter(kindOf, color),
        shape: shape === "box"
          ? { type: "box", width: dims[0], height: dims[1], depth: dims[2] }
          : { type: "cylinder", radius: dims[0], height: dims[1] },
      },
      ports: { base: port(place([0, 0, 0])) },
    });
  if (kind === "log") {
    attach("log", place([0, half(width), 0], [{ axis: "x", degrees: 90 }]), solid("cylinder", [half(width), length, width], colors.wood, "wood"));
  } else if (kind === "harrow") {
    attach("frame", place([0, height, 0]), solid("box", [width, height, scale(length, 0.6)], colors.wood, "wood"));
    attach("teeth", place([0, half(height), 0]), solid("box", [scale(width, 0.9), height, scale(length, 0.2)], colors.metal, "steel"));
  } else if (kind === "sledge") {
    attach("leftRunner", place([scale(width, -0.35), scale(height, 0.08), 0]), solid("box", [scale(width, 0.08), height, length], colors.wood, "wood"));
    attach("rightRunner", place([scale(width, 0.35), scale(height, 0.08), 0]), solid("box", [scale(width, 0.08), height, length], colors.wood, "wood"));
    attach("bed", place([0, plus(scale(height, 0.8), scale(bedLength, 0.1)), 0]), solid("box", [width, scale(height, 0.15), bedLength], colors.wood, "wood"));
    sites.inside = AutoMovieArchetypeContact.top({ frame: place([0, height, 0]), width, depth: bedLength });
  } else {
    attach("beam", place([0, height, 0]), solid("box", [width, height, scale(length, 0.35)], colors.wood, "wood"));
    attach("share", place([0, half(height), scale(length, 0.2)]), solid("box", [width, height, scale(length, 0.45)], colors.metal, "steel"));
    attach("mouldboard", place([scale(width, 0.35), plus(height, half(height)), scale(length, 0.15)]), solid("box", [scale(width, 0.35), height, scale(length, 0.2)], colors.metal, "steel"));
    const handleZ: E = scale(length, -0.35);
    attach("leftHandle", place([scale(handleSpread, -0.5), plus(handleHeight, half(height)), handleZ]), solid("box", [scale(width, 0.08), height, scale(length, 0.6)], colors.wood, "wood"));
    attach("rightHandle", place([scale(handleSpread, 0.5), plus(handleHeight, half(height)), handleZ]), solid("box", [scale(width, 0.08), height, scale(length, 0.6)], colors.wood, "wood"));
    sites.leftGrip = AutoMovieArchetypeContact.grip({ frame: place([scale(handleSpread, -0.5), handleHeight, handleZ]), length: scale(width, 0.2), radius: scale(width, 0.05) });
    sites.rightGrip = AutoMovieArchetypeContact.grip({ frame: place([scale(handleSpread, 0.5), handleHeight, handleZ]), length: scale(width, 0.2), radius: scale(width, 0.05) });
    sites.share = AutoMovieArchetypeContact.point({ frame: place([0, 0, scale(length, 0.42)]) });
  }
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites));
  const publicSites: Record<string, IAutoMoviePartAssembly.IRef> = { coupling: AutoMovieArchetypePart.ref("body", "coupling") };
  for (const name of ["leftGrip", "rightGrip", "share", "inside"] as const) {
    if (sites[name] !== undefined) publicSites[name] = AutoMovieArchetypePart.ref("body", name);
  }
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("body", "base"), coupling: AutoMovieArchetypePart.ref("body", "couplingPort") },
    sites: publicSites,
    totalKg: size("mass"),
  });
}