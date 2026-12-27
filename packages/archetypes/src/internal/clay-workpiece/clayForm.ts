import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeTube,
} from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * The form of one lump of clay at one stage: its floor, its wall and the places of the
 * hands on it. Every stage has the same rows, so one is worked into the next.
 *
 * @param read The measurements of the stage.
 * @param profile How its wall is drawn.
 */
export function clayForm(
  read: (dimension: Exclude<Dimension, "mass">) => Value,
  { belly, shoulder, foot, round }: AutoMovieArchetypeClayWorkpiece.IProfile,
) {
  const height = read("height");
  const floor = read("floorThickness");
  const base = scaled(0.5, read("baseDiameter"));
  const lip = shoulder[3].up;

  /** The height a share of the way from the floor's top to the rim. */
  const up = (share: number): Value =>
    sum(scaled(1 - share, floor), scaled(share, height));
  const radius = (from: Width, to: Width, into: number): Value =>
    sum(scaled(0.5 * (1 - into), read(from)), scaled(0.5 * into, read(to)));
  const side = (sign: 1 | -1) => ({
    x: scaled(0.5 * sign, read("bellyDiameter")),
    y: up(belly),
  });
  const floorShape: Tube = {
    type: "tube",
    stations: [
      { y: 0, outer: base },
      { y: floor, outer: base },
    ],
  };
  const wallShape: Tube = {
    type: "tube",
    stations: [
      ...[{ up: 0, into: 0 }, ...foot, { up: 1, into: 1 }].map((
        { up: of, into },
      ) => ({
        y: up(of * belly),
        outer: radius("baseDiameter", "bellyDiameter", into),
        inner: radius("floorDiameter", "hollowDiameter", into),
      })),
      ...shoulder.map((row) => ({
        y: up(row.up),
        outer: radius("bellyDiameter", "rimDiameter", row.into),
        inner: radius("hollowDiameter", "mouthDiameter", row.into),
      })),
      {
        y: height,
        outer: radius("rimDiameter", "mouthDiameter", round),
        inner: radius("rimDiameter", "mouthDiameter", 1 - round),
      },
    ],
  };
  return {
    floor: floorShape,
    wall: wallShape,
    places: {
      leftOuterWall: side(1),
      rightOuterWall: side(-1),
      inside: { y: floor },
      innerEdge: { x: scaled(0.5, read("mouthDiameter")), y: up(lip) },
      rimTop: { x: radius("rimDiameter", "mouthDiameter", 0.5), y: height },
    },
  } as const;
}

type Dimension = AutoMovieArchetypeClayWorkpiece.Dimension;
type Width = Extract<Dimension, `${string}Diameter`>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Tube = IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeTube, Dimension>;
