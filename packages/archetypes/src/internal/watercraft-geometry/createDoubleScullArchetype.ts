import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { DOUBLE_SCULL_BUILD } from "./DOUBLE_SCULL_BUILD";
import { DOUBLE_SCULL_COLORS } from "./DOUBLE_SCULL_COLORS";
import { declareHullWall } from "./declareHullWall";
import { declareSculler } from "./declareSculler";
import { drawDoubleScull } from "./drawDoubleScull";

/** A two-station racing shell with four articulated sculls. */
export function createDoubleScullArchetype(
  params: AutoMovieArchetypeDoubleScull.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...DOUBLE_SCULL_COLORS, ...params.colors };
  const form = { ...DOUBLE_SCULL_BUILD, ...params.build };
  const { cockpit, post: stem, section } = form;
  const own = (name: Dimension): Expr => quantity<Dimension>(name);
  const length: Expr = own("length");
  const beam: Expr = own("beam");
  const rim: Expr = own("rim");
  const wall: Expr = own("wall");
  const bottom: Expr = scaled(-1, own("draft"));
  // The cockpit lies open amidships. Toward either end the bottom rises and the
  // chine follows it up to a stem as thin as a post.
  const middle = (z: Expr): ISection => ({
    z,
    half: scaled(0.5, beam),
    keel: bottom,
    chine: 0,
  });
  const quarter = (
    sign: 1 | -1,
    { along, half, keel }: AutoMovieArchetypeDoubleScull.IQuarter,
  ): ISection => ({
    z: scaled(sign * along, length),
    half: scaled(half, beam),
    keel: scaled(keel, bottom),
    chine: 0,
  });
  const post = (z: Expr): ISection => ({
    z,
    half: stem.half,
    keel: scaled(stem.keel, rim),
    chine: scaled(stem.chine, rim),
  });
  const aft: readonly ISection[] = [
    post(scaled(-0.5, length)),
    quarter(-1, form.aft),
    middle(scaled(-cockpit, length)),
  ];
  const fore: readonly ISection[] = [
    middle(scaled(cockpit, length)),
    quarter(1, form.fore),
    post(scaled(0.5, length)),
  ];
  const stations = [
    declareSculler("bow", own("bowAhead"), form, colors),
    declareSculler("stroke", scaled(-1, own("strokeAstern")), form, colors),
  ];
  // Under the flat bottom where it begins to rise aft.
  const fin = declareBoxes<Dimension>([
    {
      id: "fin",
      size: [form.fin, own("finDepth"), own("finLength")],
      on: { part: null, offset: { y: bottom, z: scaled(-cockpit, length) } },
      by: { y: "max", z: "min" },
      color: colors.carbon,
    },
  ]);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "doubleScull",
    name: "double scull",
    draw: drawDoubleScull(params, form, seed),
    parts: [
      declareHullWall<Dimension>(
        "shell",
        colors.hull,
        [...aft, ...fore].map(({ z, half, keel, chine }) => ({
          z,
          outer: [
            [scaled(section.rim, half), rim],
            [half, chine],
            [scaled(section.flat, half), keel],
          ],
          inner: [
            [scaled(section.inner * section.rim, half), rim],
            [scaled(section.inner, half), sum(chine, wall)],
            [scaled(section.inner * section.flat, half), sum(keel, wall)],
          ],
        })),
      ),
      // Each end's deck lies between the sides, level with the gunwales.
      ...(
        [
          ["aft", aft],
          ["fore", fore],
        ] as const
      ).map(
        ([end, sections]): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `deck-${end}`,
          shape: {
            type: "loft",
            outer: sections.map(({ z, half }) => {
              const under: Expr = difference(rim, wall);
              return [
                { x: scaled(-1, half), y: rim, z },
                { x: half, y: rim, z },
                { x: half, y: under, z },
                { x: scaled(-1, half), y: under, z },
              ];
            }),
          },
          color: colors.deck,
        }),
      ),
      ...fin.parts,
      ...stations.flatMap((station) => station.parts),
    ],
    fits: stations.flatMap((station) => station.fits ?? []),
    connections: [
      ...fin.connections,
      ...stations.flatMap((station) => station.connections ?? []),
    ],
    joints: stations.flatMap((station) => station.joints ?? []),
    relations: stations.flatMap((station) => station.relations ?? []),
    sites: touching(stations.flatMap((station) => station.sites ?? [])),
    physics: { mass: own("mass"), material: "composite", acoustic: "plastic" },
  };
}
type Affordance = AutoMovieArchetypeDoubleScull.Affordance;
type Dimension = AutoMovieArchetypeDoubleScull.Dimension;

type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** One cross-section of the hull. */
interface ISection {
  z: Expr;

  /** Half its width at the chine. */
  half: Expr;

  /** The bottom and the chine over the water. */
  keel: Expr;
  chine: Expr;
}
