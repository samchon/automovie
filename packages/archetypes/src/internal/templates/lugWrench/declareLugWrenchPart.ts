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
import { LUG_WRENCH_DATA } from "./LUG_WRENCH_DATA";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];

type Dimension =
  | "fastenerHead" | "fastenerRadius" | "socketOuterRadius" | "socketClearance"
  | "socketBack" | "extensionRadius" | "barRadius" | "barLength" | "barStandoff"
  | "gripPlace" | "gripLength" | "width" | "pilotLength" | "clampThickness" | "mass";
type Colored = "socket" | "extension" | "bar";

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

/** A socket wrench with a bar standing clear of the wheel face. */
export function declareLugWrenchPart(params: IInput = {}, data: IData = LUG_WRENCH_DATA): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const fastenerHead = size("fastenerHead");
  const socketOuterRadius = size("socketOuterRadius");
  const socketBack = size("socketBack");
  const extensionRadius = size("extensionRadius");
  const barRadius = size("barRadius");
  const barLength = size("barLength");
  const gripPlace = size("gripPlace");
  const gripLength = size("gripLength");
  const width = size("width");
  const bore: E = plus(size("fastenerRadius"), size("socketClearance"));
  const face: E = minus(minus(minus(width, size("pilotLength")), size("clampThickness")), fastenerHead);
  const bar: E = plus(face, size("barStandoff"));
  const extensionLength: E = minus(bar, socketBack);

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    socketMount: port(place([0, AutoMovieArchetypeMeasure.product([-1, half(fastenerHead)]), 0]), "support"),
    backMount: port(place([0, half(socketBack), 0]), "support"),
    extensionMount: port(place([plus(half(socketBack), half(extensionLength)), 0, 0], [{ axis: "z", degrees: -90 }]), "support"),
    barMount: port(place([bar, half(barLength), 0]), "support"),
    drivePort: port(place([0, 0, 0], [{ axis: "z", degrees: -90 }]), "both"),
    gripPort: port(place([bar, gripPlace, 0], [{ axis: "z", degrees: -90 }]), "both"),
  };
  const sites: Record<string, Site> = {
    drive: AutoMovieArchetypeContact.round({
      frame: place([0, 0, 0], [{ axis: "z", degrees: -90 }]),
      radius: bore,
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: place([bar, gripPlace, 0], [{ axis: "z", degrees: -90 }]),
      length: gripLength,
      radius: barRadius,
    }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites)),
  };
  const joins: Record<string, Join> = {};
  const attach = (name: string, mount: string, leaf: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", mount),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  const cylinder = (radius: E, height: E, color: string, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: {
        ...matter("steel", color),
        shape: { type: "cylinder", radius, height },
      },
      ports: { base: port(place([0, 0, 0])) },
      ...(drawing === undefined ? {} : { drawing }),
    });
  attach("socketWall", "socketMount", cylinder(socketOuterRadius, fastenerHead, colors.socket, params.drawings?.["body-socket"]));
  attach("socketBack", "backMount", cylinder(socketOuterRadius, socketBack, colors.socket));
  attach("extension", "extensionMount", cylinder(extensionRadius, extensionLength, colors.extension, params.drawings?.["body-extension"]));
  attach("bar", "barMount", cylinder(barRadius, barLength, colors.bar, params.drawings?.["body-bar"]));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      drive: AutoMovieArchetypePart.ref("body", "drivePort"),
      grip: AutoMovieArchetypePart.ref("body", "gripPort"),
    },
    sites: {
      drive: AutoMovieArchetypePart.ref("body", "drive"),
      grip: AutoMovieArchetypePart.ref("body", "grip"),
    },
    totalKg: size("mass"),
  });
}