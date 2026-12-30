import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { roundPart } from "../device-parts/roundPart";
import { CRAFT_TOOL_DENSITIES } from "./CRAFT_TOOL_DENSITIES";

/**
 * What stands on a craft tool's shaft: a ferrule and hairs, a point or a loop of
 * wire at its end, an eye or a knob at its butt.
 *
 * @param form What the tool is made of and ends in.
 * @param colors The color of each of its parts.
 * @returns The parts, and where the shaft starts and ends between them.
 */
export function craftToolEnds(
  form: AutoMovieArchetypeCraftTool.IForm,
  colors: Readonly<Record<AutoMovieArchetypeCraftTool.Colored, string>>,
): {
  parts: readonly Element[];
  connections: readonly Connection[];
  from: Bind;
  to: Bind;
} {
  const length = quantity<Dimension>("length");
  const radius = quantity<Dimension>("radius");
  const wide = quantity<Dimension>("belly");
  const matter = {
    density: CRAFT_TOOL_DENSITIES[form.material],
    color: colors.shaft,
  };
  const parts: Element[] = [];
  const connections: Connection[] = [];
  let to: Bind;
  if (form.end === "loop") {
    const wire = quantity<Dimension>("wire");
    const loop = quantity<Dimension>("loop");
    parts.push({
      id: "loop",
      // A bar with sides fills the corners, so the loop is as wide as stated.
      shape: { type: "torus", radius: loop, tube: wire, sides: WIRE_SIDES },
      density: MATERIAL_DENSITIES.steel,
      color: colors.loop,
    });
    // The wire's far edge lies at the tool's length.
    connections.push({
      parent: { part: null, offset: { z: length } },
      child: { part: "loop", align: { z: "max" } },
    });
    // The shaft ends on the centre line of the wire.
    to = difference(length, sum(scaled(2, loop), wire));
  } else {
    const hairs: boolean = form.end === "hairs";
    const id: string = hairs ? "hairs" : "point";
    const point = difference<Dimension>(length, quantity("tipLength"));
    parts.push({
      id,
      shape: {
        type: "loft",
        outer: [
          { y: 0, radius },
          ...(hairs
            ? [{ y: quantity<Dimension>("bellyHeight"), radius: wide }]
            : []),
          { y: quantity("tipLength"), radius: quantity("tipRadius") },
        ],
      },
      ...(hairs
        ? { density: form.density ?? HAIRS, color: colors.hairs }
        : matter),
    });
    connections.push(along(id, point));
    to = point;
    if (hairs) {
      to = difference(point, quantity("ferrule"));
      parts.push({
        ...roundPart<Dimension>(
          "ferrule",
          wide,
          quantity("ferrule"),
          colors.ferrule,
        ),
        density: MATERIAL_DENSITIES.brass,
      });
      connections.push(along("ferrule", to));
    }
  }
  let from: Bind = 0;
  if (form.butt === "eye") {
    // A web of the shaft's radius closes the eye at either end.
    from = sum<Dimension>(quantity("eye"), scaled(2, radius));
    const middle = { x: 0, y: scaled<Dimension>(0.5, from) };
    parts.push({
      ...extrudedPart<Dimension>(
        "eye",
        rectangleOutline(scaled(2, radius), from, middle),
        quantity("flat"),
        matter.color,
        [rectangleOutline(quantity("eyeWidth"), quantity("eye"), middle)],
      ),
      density: matter.density,
    });
    connections.push(along("eye", 0));
  } else if (form.butt !== "plain") {
    const run = quantity<Dimension>("knobLength");
    const full = quantity<Dimension>("knob");
    const chamfer = quantity<Dimension>("knobChamfer");
    const slope: number = form.butt.ends ?? KNOB_ENDS;
    const ends = sum<Dimension>(scaled(difference<Dimension>(1, slope), radius), scaled(slope, full));
    parts.push({
      id: "knob",
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: ends, inner: radius },
          { y: chamfer, outer: full, inner: radius },
          { y: difference(run, chamfer), outer: full, inner: radius },
          { y: run, outer: ends, inner: radius },
        ],
      },
      ...KNOBS[form.butt.material](colors),
    });
    connections.push(along("knob", 0));
  }
  return { parts, connections, from, to };
}
type Dimension = AutoMovieArchetypeCraftTool.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Element = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

type Connection = IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>;

/** How far a knob's ends stand out on the way from the shaft to its full width where its author states nothing. */
const KNOB_ENDS: number = 0.5;

/** What a knob is made of. */
const KNOBS: Readonly<
  Record<
    AutoMovieArchetypeCraftTool.IKnob["material"],
    (
      colors: Readonly<Record<AutoMovieArchetypeCraftTool.Colored, string>>,
    ) => { density: number; color: string }
  >
> = {
  cork: ({ cork }) => ({ density: MATERIAL_DENSITIES.cork, color: cork }),
  wood: ({ knob }) => ({ density: MATERIAL_DENSITIES.birch, color: knob }),
};

/** Lays a part built along its own `+Y` along the tool from a stated place. */
const along = (id: string, z: Bind): Connection =>
  placeAt<Dimension>(id, { z }, undefined, { x: 90 });

/** Flat sides of a loop's wire. A multiple of four keeps its thickness both ways. */
const WIRE_SIDES: number = 12;

/** Estimated density of a tuft whose nylon hairs fill half of its room, kilograms per cubic metre. */
const HAIRS: number = 575;
