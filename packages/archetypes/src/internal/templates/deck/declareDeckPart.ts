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

type Dimension = "length" | "beam" | "plate" | "height" | "toprail" | "rail";
type Colored = "plate" | "guard";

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
function place(
  xyz: readonly [E, E, E],
  turns: readonly { readonly axis: "x" | "y" | "z"; readonly degrees: number }[] = [],
): Frame {
  return { type: "turns", xyz, turns };
}
function port(frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort {
  return { frame, accepts };
}

/** A stretch of weather deck with a guardrail along either side. */
export function declareDeckPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const length = size("length");
  const beam = size("beam");
  const plate = size("plate");
  const height = size("height");
  const toprail = size("toprail");
  const rail = size("rail");
  const halfBeam = half(beam);
  const halfLength = half(length);
  const railX: E = minus(halfBeam, toprail);
  const topY: E = minus(height, half(toprail));
  const postHeight: E = minus(height, toprail);

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    plateMount: port(place([0, AutoMovieArchetypeMeasure.product([-1, half(plate)]), 0]), "support"),
    postLeftFore: port(place([railX, half(postHeight), halfLength]), "support"),
    postLeftAft: port(place([railX, half(postHeight), AutoMovieArchetypeMeasure.product([-1, halfLength])]), "support"),
    postRightFore: port(place([AutoMovieArchetypeMeasure.product([-1, railX]), half(postHeight), halfLength]), "support"),
    postRightAft: port(place([AutoMovieArchetypeMeasure.product([-1, railX]), half(postHeight), AutoMovieArchetypeMeasure.product([-1, halfLength])]), "support"),
    topLeftMount: port(place([railX, height, 0], [{ axis: "x", degrees: 90 }]), "support"),
    topRightMount: port(place([AutoMovieArchetypeMeasure.product([-1, railX]), height, 0], [{ axis: "x", degrees: 90 }]), "support"),
  };
  const sites: Record<string, Site> = {
    top: AutoMovieArchetypeContact.top({
      frame: place([0, 0, 0]),
      width: beam,
      depth: length,
    }),
    leftRail: AutoMovieArchetypeContact.grip({
      frame: place([railX, topY, 0], [{ axis: "y", degrees: 90 }]),
      length,
      radius: half(toprail),
    }),
    rightRail: AutoMovieArchetypeContact.grip({
      frame: place([AutoMovieArchetypeMeasure.product([-1, railX]), topY, 0], [{ axis: "y", degrees: 90 }]),
      length,
      radius: half(toprail),
    }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites)),
  };
  const joins: Record<string, Join> = {};
  const steel = (color: string): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.weighed("steel"),
    color,
  });
  const attach = (name: string, mount: string, width: E, height: E, depth: E, color: string): void => {
    const drawing = params.drawings?.[name];
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...steel(color),
        shape: { type: "box", width, height, depth },
      },
      ports: { base: port(place([0, 0, 0])) },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", mount),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  const attachCylinder = (name: string, mount: string, radius: E, lengthValue: E, color: string): void => {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...steel(color),
        shape: { type: "cylinder", radius, height: lengthValue },
      },
      ports: { base: port(place([0, 0, 0])) },
    }));
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", mount),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  attach("plate", "plateMount", beam, plate, length, colors.plate);
  attachCylinder("postLeftFore", "postLeftFore", half(rail), postHeight, colors.guard);
  attachCylinder("postLeftAft", "postLeftAft", half(rail), postHeight, colors.guard);
  attachCylinder("postRightFore", "postRightFore", half(rail), postHeight, colors.guard);
  attachCylinder("postRightAft", "postRightAft", half(rail), postHeight, colors.guard);
  attachCylinder("topLeft", "topLeftMount", half(toprail), length, colors.guard);
  attachCylinder("topRight", "topRightMount", half(toprail), length, colors.guard);
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
    sites: {
      top: AutoMovieArchetypePart.ref("body", "top"),
      leftRail: AutoMovieArchetypePart.ref("body", "leftRail"),
      rightRail: AutoMovieArchetypePart.ref("body", "rightRail"),
    },
  });
}