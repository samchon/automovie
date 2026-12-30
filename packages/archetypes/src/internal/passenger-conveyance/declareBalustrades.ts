import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
} from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { declareBoxes } from "../vehicle-structures/declareBoxes";

/**
 * What carries the two handrails of a moving band and closes it at its sides and below.
 *
 * On each side a glass panel stands on a deck, which reaches from the band's skirt to the
 * handrail over a cladding as deep as the band returns. At each end the handrail turns down round
 * the panel's round edge into a base on the landing, half as high as it runs above the deck. A
 * soffit lies under the band. The outer faces stand in one plane under the handrail's middle.
 *
 * @param line The middle of the band's upper surface from comb to comb, along `+Z`.
 * @param side From the model's middle to the band's edge, metres.
 * @param rail From there to the handrail's middle.
 */
export function declareBalustrades<D extends string>(props: {
  line: readonly Readonly<Record<"y" | "z", Bind<D>>>[];
  side: Bind<D>;
  rail: number;
  railDiameter: number;
  /** How high the handrail's middle runs over the band. */
  handrail: Bind<D>;
  skirt: AutoMovieArchetypeEscalator.IBuild["skirt"];
  balustrade: AutoMovieArchetypeEscalator.IBalustrade;
  /** How far below its upper surface the band returns, metres. */
  drop: Bind<D>;
  landing: number;
  /** The caller's parts on one side: the handrail's runs, and the skirts beside the band. */
  beside: (side: "left" | "right") => {
    readonly rails: readonly string[];
    readonly skirts: readonly string[];
  };
  colors: Readonly<Record<"skirts" | "panels" | "rails", string>>;
}): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[];
  fits: IAutoMovieModelDeclaration.INode<IAutoMovieModelFit, D>[];
  connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, D>[];
} {
  const { line, side, rail, railDiameter, handrail, skirt, balustrade, drop, landing, beside, colors } = props;
  const outer: Bind<D> = sum(side, rail);
  const deck = difference<D>(rail, skirt.gap);
  const first = line[0]!;
  const last = line.at(-1)!;
  const newel: Bind<D> = scaled(0.5, difference(handrail, skirt.above));
  const middle: Bind<D> = scaled(0.5, sum(handrail, skirt.above));
  // The side view, whose X runs along the band: the line, so far above the band.
  const over = (lift: Bind<D>) => line.map(({ y, z }) => ({
    x: z,
    y: sum(y, lift),
  }));
  const round = ({ y, z }: typeof first, from: number, to: number) => ({
    center: { x: z, y: sum(y, middle) },
    radii: { x: newel, y: newel },
    from,
    to,
  });
  const panel = [
    ...over(skirt.above).slice(1, -1),
    round(last, -90, 90),
    ...over(handrail).slice(1, -1).reverse(),
    round(first, 90, 270),
  ];
  const cladding = [...over(scaled<D>(-1, drop)), ...over(skirt.above).reverse()];
  const bases = declareBoxes<D>(
    SIDES.flatMap(([name, sign]) =>
      ENDS.map(([end, , along]) => {
        const { y, z } = end === "Lower" ? first : last;
        return {
          id: `${name}${end}Base`,
          size: [deck, skirt.above, sum(newel, scaled<D>(0.5, railDiameter))] as const,
          on: {
            part: null,
            offset: { x: scaled(sign, sum(side, skirt.gap)), y, z },
          },
          by: { x: sign === 1 ? "min" : "max", y: "min", z: along } as const,
          color: colors.skirts,
        };
      }),
    ),
  );
  return {
    parts: [
      ...SIDES.flatMap((
        [name, sign],
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[] => [
        {
          ...extrudedPart<D>(`${name}Panel`, panel, balustrade.thickness, colors.panels),
          opacity: balustrade.opacity,
        },
        extrudedPart<D>(`${name}Cladding`, cladding, skirt.thickness, colors.skirts),
        {
          id: `${name}Deck`,
          shape: {
            type: "path",
            points: line.map(({ y, z }) => ({
              x: scaled(sign, sum(side, sum<D>(skirt.gap, scaled<D>(0.5, deck)))),
              y: sum(y, difference<D>(skirt.above, scaled<D>(0.5, skirt.thickness))),
              z,
            })),
            section: { width: deck, thickness: skirt.thickness, across: ACROSS },
          },
          color: colors.skirts,
        },
        ...ENDS.map((
          [end, to],
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> => ({
          id: `${name}${end}Newel`,
          shape: {
            type: "path",
            points: [{ center: { x: 0, y: 0 }, radii: { x: newel, y: newel }, from: 90, to }],
            radius: scaled<D>(0.5, railDiameter),
          },
          color: colors.rails,
        })),
      ]),
      ...bases.parts,
      {
        id: "soffit",
        shape: {
          type: "path",
          points: [
            { y: first.y, z: difference(first.z, landing) },
            ...line,
            { y: last.y, z: sum(last.z, landing) },
          ].map(({ y, z }) => ({ x: 0, y: difference(y, sum<D>(drop, scaled<D>(0.5, skirt.thickness))), z })),
          section: { width: scaled(2, outer), thickness: skirt.thickness, across: ACROSS },
        },
        color: colors.skirts,
      },
    ],
    // The handrail goes round the panel's edge, and the deck meets the cladding and the
    // skirts at their upper edges.
    fits: SIDES.flatMap(([name]) => {
      const { rails, skirts } = beside(name);
      return [
        { parts: [`${name}Panel`, ...ENDS.map(([end]) => `${name}${end}Newel`), ...rails], depth: scaled<D>(0.5, railDiameter) },
        { parts: [`${name}Deck`, `${name}Cladding`, ...skirts], depth: scaled<D>(0.5, skirt.thickness) },
      ];
    }),
    connections: [
      ...SIDES.flatMap(([name, sign]) => [
        placeAt<D>(`${name}Panel`, { x: scaled(sign, difference(outer, scaled<D>(0.5, balustrade.thickness))) }, undefined, FORWARD),
        placeAt<D>(`${name}Cladding`, { x: scaled(sign, difference(outer, scaled<D>(0.5, skirt.thickness))) }, undefined, FORWARD),
        placeAt<D>(`${name}Deck`, {}),
        ...ENDS.map(([end]) => {
          const { y, z } = end === "Lower" ? first : last;
          return placeAt<D>(`${name}${end}Newel`, { x: scaled(sign, outer), y: sum(y, middle), z }, undefined, FORWARD);
        }),
      ]),
      ...bases.connections,
      placeAt<D>("soffit", {}),
    ],
  };
}
type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

/** Each end, the angle at which its handrail comes down, and the edge of its base at the comb. */
const ENDS = [
  ["Lower", 270, "max"],
  ["Upper", -90, "min"],
] as const;

/** Turns a side view, whose `+X` runs along the band, to the model's `+Z`. */
const FORWARD = { y: -90 } as const;

const ACROSS = { x: 1, y: 0, z: 0 } as const;
