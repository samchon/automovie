import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { roundPart } from "../device-parts/roundPart";
import type { IWindBuild } from "./IWindBuild";

/**
 * One key of a flute or a saxophone: a round pad on a sleeve that turns on its
 * rod, open at rest, and the tone hole it closes when a finger presses it.
 *
 * J.L. Smith's sheets of the flute gauge 227049 and the alto saxophone gauge
 * 257020 read a key's height between the pad and the tone hole at the most open
 * part of the key, which is the edge across from its rod. `travel` is that
 * height. The pad's middle goes down a little more than half as far.
 *
 * The sleeve's own axes are `+Y` along the rod, `+X` out of the instrument and
 * `+Z` across to the pad. The rod runs from its first anchor to its second so
 * that these three are right-handed.
 */
export function hangKey(key: IKey): IHungKey {
  const { id, diameter, build } = key;
  const sleeve = `${id}Sleeve`;
  /** From the rod's axis to the pad's middle and to its far edge. */
  const middle = scaled(build.reach, diameter);
  const edge = scaled(sum<never>(build.reach, 0.5), diameter);
  const axis = { part: sleeve, align: { y: "center" } } as const;
  const outward = {
    out: { x: 1, y: 0, z: 0 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  const rim = scaled(-1, key.drop);
  const hole = key.hole;
  return {
    parts: [
      roundPart<Dimension>(id, scaled(0.5, diameter), key.thickness, key.color),
      roundPart<Dimension>(
        sleeve,
        scaled(scaled<never>(0.5, build.sleeve.width), diameter),
        scaled(build.sleeve.length, diameter),
        key.color,
        scaled(scaled<never>(0.5, build.rod), diameter),
      ),
      ...(hole === undefined
        ? []
        : [
            roundPart<Dimension>(
              `${id}Hole`,
              scaled(scaled<never>(0.5, build.hole.width), diameter),
              hole.depth,
              hole.color,
              scaled(scaled<never>(0.5, build.hole.bore), diameter),
            ),
          ]),
    ],
    connections: [
      {
        parent: key.rod,
        child: { ...axis, facing: outward },
      },
      {
        parent: {
          ...axis,
          until: {
            about: { x: 0, y: 1, z: 0 },
            point: { x: rim, y: 0, z: edge },
            plane: { ...axis, offset: { x: difference(key.travel, key.drop) }, facing: outward },
          },
          reach: { x: rim, z: middle },
        },
        child: {
          part: id,
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      ...(hole === undefined
        ? []
        : [{
            parent: {
              ...axis,
              offset: { x: difference(rim, hole.depth), z: middle },
              facing: outward,
            },
            child: { part: `${id}Hole` },
          }]),
    ],
    joint: {
      id: `${id}Hinge`,
      kind: "hinge",
      at: {
        ...axis,
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      travel: {
        point: { part: id, offset: { x: scaled(0.5, diameter) } },
        plane: { ...axis, offset: { x: rim }, facing: outward },
      },
      carries: [id, sleeve],
      rides: null,
    },
    site: {
      id,
      at: {
        part: id,
        align: { y: "max" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: key.across },
      },
      width: scaled(build.contact, diameter),
      depth: scaled(build.contact, diameter),
    },
  };
}
type Dimension = AutoMovieArchetypeWindInstrument.Dimension;
type Key = AutoMovieArchetypeWindInstrument.Key;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

interface IKey {
  id: Key;
  build: IWindBuild.IKey;

  /**
   * The rod's axis beside the pad, with `+X` along the rod and `+Y` out of the
   * instrument.
   */
  rod: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

  /** Of the pad, metres. */
  diameter: Length;
  thickness: Length;

  /** How far the pad's far edge stands open, metres. */
  travel: Length;

  /** How far the closed pad's face lies inward of the rod's axis, metres. */
  drop: Length;

  color: string;

  /**
   * The rim the pad closes on, and how deep it stands in the body. Absent for a
   * key whose pad lies elsewhere.
   */
  hole?: { depth: Length; color: string };

  /**
   * The `+X` of the finger's contact, in the pad's axes: `+X` away from the rod,
   * `+Y` out and `+Z` along the rod.
   */
  across: IAutoMovieVector3;
}

interface IHungKey {
  parts: readonly Node<IAutoMovieModelElement>[];
  connections: readonly Node<IAutoMovieModelConnection>[];
  joint: Node<IAutoMovieModelJoint<`${Key}Hinge`>>;
  site: Node<IAutoMovieModelSite<Key>>;
}
