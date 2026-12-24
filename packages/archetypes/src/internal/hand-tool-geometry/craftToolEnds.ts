import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { difference } from "../authored-measures/difference";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { roundPart } from "../device-parts/roundPart";

type Dimension = AutoMovieArchetypeCraftTool.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Element = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
type Connection = IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>;

const METAL: string = "#b9bec4";
const WOOD: string = "#c8a874";

/** Lays a part built along its own `+Y` along the tool from a stated place. */
const along = (id: string, z: Bind): Connection =>
  placeAt<Dimension>(id, { z }, undefined, { x: 90 });

/** Flat sides of a loop's wire. A multiple of four keeps its thickness both ways. */
const WIRE_SIDES: number = 12;

/** A brush hair's share of the room the tuft takes. */
const HAIRS: number = 0.5;

/** How much wider a tuft's belly and a ferrule are than the shaft. */
const BELLY: number = 1.15;

/** A flattened needle's thickness and its eye's width, shares of its own width. */
const FLAT: number = 0.7;
const EYE: number = 0.5;

/**
 * What stands on a craft tool's shaft: a brush's ferrule and hairs, a point, a
 * sewing needle's eye, a knob at the butt or a loop of wire.
 *
 * @param knob Whether the tool has a knob at its butt.
 * @returns The parts, and where the shaft starts and ends between them.
 */
export function craftToolEnds(
  kind: AutoMovieArchetypeCraftTool.Kind,
  knob: boolean,
): {
  parts: readonly Element[];
  connections: readonly Connection[];
  from: Bind;
  to: Bind;
} {
  const length = quantity<Dimension>("length");
  const radius = quantity<Dimension>("radius");
  const wide = scaled<Dimension>(BELLY, radius);
  if (kind === "loopTool") {
    const wire = quantity<Dimension>("wire");
    const loop = quantity<Dimension>("loop");
    return {
      parts: [
        {
          id: "loop",
          // A bar with sides fills the corners, so the loop is as wide as stated.
          shape: { type: "torus", radius: loop, tube: wire, sides: WIRE_SIDES },
          density: MATERIAL_DENSITIES.steel,
          color: METAL,
        },
      ],
      // The wire's far edge lies at the tool's length.
      connections: [
        {
          parent: { part: null, offset: { z: length } },
          child: { part: "loop", align: { z: "max" } },
        },
      ],
      from: 0,
      // The shaft ends on the centre line of the wire.
      to: difference(length, sum(scaled(2, loop), wire)),
    };
  }
  const brush: boolean = kind === "paintbrush";
  const point = difference<Dimension>(length, quantity("tipLength"));
  const to: Bind = brush ? difference(point, quantity("ferrule")) : point;
  const tip: Element = {
    id: brush ? "hairs" : "point",
    shape: {
      type: "tube",
      segments: 24,
      stations: [
        { y: 0, outer: radius },
        ...(brush
          ? [{ y: scaled<Dimension>(0.35, quantity("tipLength")), outer: wide }]
          : []),
        { y: quantity("tipLength"), outer: quantity("tipRadius") },
      ],
    },
    density: brush
      ? HAIRS * MATERIAL_DENSITIES.nylon
      : kind === "needle"
        ? MATERIAL_DENSITIES.steel
        : MATERIAL_DENSITIES.birch,
    color: brush ? "#8a5a35" : kind === "needle" ? METAL : WOOD,
  };
  const parts: Element[] = [tip];
  const connections: Connection[] = [along(tip.id as string, point)];
  if (brush) {
    parts.push({
      ...roundPart<Dimension>("ferrule", wide, quantity("ferrule"), METAL),
      density: MATERIAL_DENSITIES.brass,
    });
    connections.push(along("ferrule", to));
  }
  let from: Bind = 0;
  if (kind === "needle") {
    // A web of the needle's radius closes the eye at either end.
    from = sum<Dimension>(quantity("eye"), scaled(2, radius));
    const middle = { x: 0, y: scaled<Dimension>(0.5, from) };
    parts.push({
      ...extrudedPart<Dimension>(
        "eye",
        rectangleOutline(scaled(2, radius), from, middle),
        scaled(2 * FLAT, radius),
        METAL,
        [rectangleOutline(scaled(2 * EYE, radius), quantity("eye"), middle)],
      ),
      density: MATERIAL_DENSITIES.steel,
    });
    connections.push(along("eye", 0));
  }
  if (knob) {
    const run = quantity<Dimension>("knobLength");
    const full = quantity<Dimension>("knob");
    const ends = scaled<Dimension>(0.5, sum(radius, full));
    parts.push({
      id: "knob",
      shape: {
        type: "tube",
        segments: 24,
        stations: [
          { y: 0, outer: ends, inner: radius },
          { y: scaled(0.25, run), outer: full, inner: radius },
          { y: scaled(0.75, run), outer: full, inner: radius },
          { y: run, outer: ends, inner: radius },
        ],
      },
      density:
        kind === "baton" ? MATERIAL_DENSITIES.cork : MATERIAL_DENSITIES.birch,
      color: kind === "baton" ? "#b58a5a" : "#3b3430",
    });
    connections.push(along("knob", 0));
  }
  return { parts, connections, from, to };
}
