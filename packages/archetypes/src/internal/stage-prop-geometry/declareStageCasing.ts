import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageCasing } from "../../models/weapons/AutoMovieArchetypeStageCasing";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

type Dimension = AutoMovieArchetypeStageCasing.Dimension;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/**
 * An empty casing upright on its rim: a solid head with a groove, and a hollow
 * body that narrows over a shoulder to an open neck.
 */
export function declareStageCasing(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeStageCasing.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageCasing.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const lip = quantity<Dimension>("lip");
  const step = quantity<Dimension>("grooveLength");
  const head = quantity<Dimension>("head");
  const wall = quantity<Dimension>("wall");
  const rim = scaled(0.5, quantity<Dimension>("diameter"));
  const groove = scaled(0.5, quantity<Dimension>("groove"));
  const base = scaled(0.5, quantity<Dimension>("base"));
  const shoulder = scaled(0.5, quantity<Dimension>("shoulder"));
  const neck = scaled(0.5, quantity<Dimension>("neck"));
  const open = difference(length, quantity<Dimension>("neckLength"));
  const top = difference(open, quantity<Dimension>("shoulderLength"));
  /** One height of the hollow part. */
  const ring = (
    y: Length,
    outer: Length,
  ): { y: Length; outer: Length; inner: Length } => ({
    y,
    outer,
    inner: difference(outer, wall),
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "stageCasing",
    name:
      params.model === "specimen" ? "spent casing" : "spent .30-06 casing",
    draw,
    parts: [
      {
        id: "rim",
        color: "#b8913a",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: rim },
            { y: lip, outer: rim },
          ],
          segments: 24,
        },
      },
      {
        id: "head",
        color: "#c9a24a",
        shape: {
          type: "tube",
          stations: [
            { y: lip, outer: groove },
            { y: sum(lip, step), outer: groove },
            { y: sum(lip, scaled(2, step)), outer: base },
            { y: head, outer: base },
          ],
          segments: 24,
        },
      },
      {
        id: "body",
        color: "#c9a24a",
        shape: {
          type: "tube",
          stations: [ring(head, base), ring(top, shoulder)],
          segments: 24,
        },
      },
      {
        id: "neck",
        color: "#c9a24a",
        shape: {
          type: "tube",
          stations: [ring(top, shoulder), ring(open, neck), ring(length, neck)],
          segments: 24,
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "rim" } },
      { parent: { part: null }, child: { part: "head" } },
      { parent: { part: null }, child: { part: "body" } },
      { parent: { part: null }, child: { part: "neck" } },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: scaled(0.5, sum(lip, top)) },
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "precision",
        aperture: quantity<Dimension>("base"),
        length: difference(top, lip),
      },
      {
        id: "mouth",
        kind: "socket",
        at: { part: null, offset: { y: length } },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      // The material table has no brass; steel is the nearest metal.
      material: "steel",
    },
  };
}
