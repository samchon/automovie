import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { BOAT_DRESS } from "../vehicle-detail/BOAT_DRESS";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { zeroOffset } from "../vehicle-structures/zeroOffset";
import { DOUBLE_SCULL_BUILD } from "./DOUBLE_SCULL_BUILD";
import { DOUBLE_SCULL_COLORS } from "./DOUBLE_SCULL_COLORS";
import type { IHullSection } from "./IHullSection";
import { around } from "./around";
import { declareHullWall } from "./declareHullWall";
import { declareSculler } from "./declareSculler";
import { drawDoubleScull } from "./drawDoubleScull";
import { smoothHull } from "./smoothHull";

/** A two-station racing shell with four articulated sculls. */
export function createDoubleScullArchetype(
  { detail, ...params }: AutoMovieArchetypeDoubleScull.IParams,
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
    z: scaled(scaled<never>(sign, along), length),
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
    middle(scaled(scaled<never>(-1, cockpit), length)),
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
      on: { part: null, offset: { y: bottom, z: scaled(scaled<never>(-1, cockpit), length) } },
      by: { y: "max", z: "min" },
      color: colors.carbon,
    },
  ]);
  const sections = [...aft, ...fore].map(
    (
      { z, half, keel, chine },
    ): IAutoMovieModelDeclaration.IBind<IHullSection, Dimension> => ({
      z,
      outer: [
        [scaled(section.rim, half), rim],
        [half, chine],
        [scaled(section.flat, half), keel],
      ],
      inner: [
        [scaled(scaled<never>(section.inner, section.rim), half), rim],
        [scaled(section.inner, half), sum(chine, wall)],
        [scaled(scaled<never>(section.inner, section.flat), half), sum(keel, wall)],
      ],
    }),
  );
  const ends = [
    ["aft", aft],
    ["fore", fore],
  ] as const;
  /** A round shell, and decks that rise between the gunwales from the cockpit to the stem. */
  const drawings = () => [
    {
      part: "shell",
      form: smoothHull<Dimension>(
        sections.map(({ z, outer }) => around<Dimension>(z, outer)),
        sections.map(({ z, inner }) => around<Dimension>(z, inner)),
        2,
      ),
    },
    ...ends.map(([end, list]) => ({
      part: `deck-${end}`,
      form: AutoMovieArchetypeSketch.loft<Dimension>(
        list.map(({ z, half }) => AutoMovieArchetypeSketch.section<Dimension>(z, [
          { point: [difference(rim, wall), scaled(-1, half)], corner: true },
          { point: [difference(rim, wall), half], corner: true },
          { point: [rim, half], corner: true },
          { point: [sum(rim, scaled(CROWN, half)), 0] },
          { point: [rim, scaled(-1, half)], corner: true },
        ])),
        { type: "straight", origin: { x: 0, y: 0, z: 0 }, u: { x: 0, y: 1, z: 0 }, v: { x: 1, y: 0, z: 0 } },
      ),
    })),
  ];
  return dressModel<Affordance, Dimension>({
    type: "model",
    location: params.location,
    id: params.id ?? "doubleScull",
    name: "double scull",
    draw: drawDoubleScull(params, form, seed),
    parts: [
      declareHullWall<Dimension>("shell", colors.hull, sections),
      // Each end's deck lies between the sides, level with the gunwales.
      ...ends.map(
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
    rig: {
      enabled: scaled<Dimension>(
        zeroOffset<Dimension>(own("workStep")),
        zeroOffset<Dimension>(own("handleStep")),
      ),
      symmetries: sidesAlike(["bow", "stroke"].flatMap((station) =>
        ["Foot", "Sweep", "Dip", "Feather", "Grip", "Tip"].map(
          (role) => [`${station}Left${role}`, `${station}Right${role}`] as const,
        ),
      )),
    },
    relations: stations.flatMap((station) => station.relations ?? []),
    sites: touching(stations.flatMap((station) => station.sites ?? [])),
    physics: { mass: own("mass"), material: "composite", acoustic: "plastic" },
  }, detail, BOAT_DRESS.doubleScull, drawings);
}

/** How far a deck's middle stands over the gunwales, in shares of the half width there. A design choice. */
const CROWN: number = 0.14;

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
