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

type Dimension = "vehicleWidth" | "gap" | "height" | "length" | "depth" | "strip" | "density";
type Colored = "strip" | "deck";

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

/** A station platform beside one rail vehicle, on +X of the vehicle origin. */
export function declareRailPlatformPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const height = size("height");
  const length = size("length");
  const depth = size("depth");
  const strip = size("strip");
  const edgeX: E = plus(half(size("vehicleWidth")), size("gap"));
  const deckDepth: E = minus(depth, strip);
  const deckX: E = plus(edgeX, plus(strip, half(deckDepth)));
  const stripX: E = plus(edgeX, half(strip));
  const plate: E = size("height");
  const density = size("density");

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    stripMount: port(place([stripX, minus(height, half(plate)), 0]), "support"),
    deckMount: port(place([deckX, minus(height, half(plate)), 0]), "support"),
    platformPort: port(place([plus(edgeX, half(depth)), height, 0]), "both"),
    edgePort: port(place([edgeX, height, 0]), "both"),
  };
  const sites: Record<string, Site> = {
    platform: AutoMovieArchetypeContact.top({
      frame: place([plus(edgeX, half(depth)), height, 0]),
      width: depth,
      depth: length,
    }),
    platformEdge: AutoMovieArchetypeContact.ledge({
      frame: place([edgeX, height, 0], [{ axis: "y", degrees: 90 }]),
      length,
      thickness: strip,
    }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites)),
  };
  const joins: Record<string, Join> = {};
  const attach = (name: string, mount: string, color: string, width: E, kind: AutoMovieArchetypeMatter.Kind): void => {
    const leaf = AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.weighed(kind),
        color,
        weight: { type: "density", kgPerM3: density },
        shape: { type: "box", width, height: plate, depth: length },
      },
      ports: { base: port(place([0, 0, 0])) },
      ...(params.drawings?.[`body-${name}`] === undefined ? {} : { drawing: params.drawings[`body-${name}`] }),
    });
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", mount),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  attach("strip", "stripMount", colors.strip, strip, "concrete");
  attach("deck", "deckMount", colors.deck, deckDepth, "concrete");
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      platform: AutoMovieArchetypePart.ref("body", "platformPort"),
      platformEdge: AutoMovieArchetypePart.ref("body", "edgePort"),
    },
    sites: {
      platform: AutoMovieArchetypePart.ref("body", "platform"),
      platformEdge: AutoMovieArchetypePart.ref("body", "platformEdge"),
    },
  });
}