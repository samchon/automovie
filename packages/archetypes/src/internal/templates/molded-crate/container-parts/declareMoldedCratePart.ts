import type { IAutoMovieModelConstraint, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeMoldedCrate } from "../../../../templates/props/AutoMovieArchetypeMoldedCrate";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IScenicContainerInputs } from "../container-geometry/IScenicContainerInputs";
import { MOLDED_CRATE_BUILD } from "../container-geometry/MOLDED_CRATE_BUILD";
import { MOLDED_CRATE_COLORS } from "../container-geometry/MOLDED_CRATE_COLORS";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
import { boxSites } from "../object-parts/boxSites";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { openBoxPieces } from "../object-parts/openBoxPieces";
import { ownSizes } from "../object-parts/ownSizes";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;
type Dim = "width" | "height" | "depth";

/** An open crate with ribbed walls, which hands lift under its side rails. */
export function declareMoldedCratePart(
  params: AutoMovieArchetypeMoldedCrate.IPartParams,
  published: Readonly<Record<IScenicContainerInputs.Dimension, number>>,
): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeMoldedCrate.IBuild = {
    ...MOLDED_CRATE_BUILD,
    ...params.build,
    hold: { ...MOLDED_CRATE_BUILD.hold, ...params.build?.hold },
  };
  const colors = { ...MOLDED_CRATE_COLORS, ...params.colors };
  const { floor, rail, wall, ribs, sideRibs, hold } = build;
  const matter: IObjectPart.Matter = "plastic";
  const isSpecimen = params.sizes === "specimen";
  const { size, kg } = ownSizes(published, params, [params.sizes, params.build, params.handHolds]);
  const { width, height, depth } = size;
  const box = {
    width,
    height,
    depth,
    wall: scaled<string>(wall, AutoMovieArchetypeMeasure.least<string>([width, depth])),
    floor: scaled<string>(floor, height),
  };
  const railHeight: Measure = scaled<string>(rail, height);
  const railY: Measure = difference<string>(height, scaled<string>(0.5, railHeight));
  const ribHeight: Measure = difference<string>(difference<string>(height, box.floor), railHeight);
  const ribY: Measure = sum<string>(box.floor, scaled<string>(0.5, ribHeight));
  const ribThick: Measure = scaled<string>(0.25, box.wall);
  const frontZ: Measure = scaled<string>(0.5, difference<string>(depth, ribThick));
  const sideX: Measure = scaled<string>(0.5, difference<string>(width, ribThick));
  const x: Measure = scaled<string>(0.5, difference<string>(width, box.wall));
  const y: Measure = difference<string>(height, hold.sill);
  const z: Measure = difference<string>(scaled<string>(0.5, depth), hold.fromEnd);
  const grip = (left: 1 | -1, front: 1 | -1): IObjectPart.ISite => ({
    at: [scaled<string>(left, x), y, scaled<string>(front, z)],
    turn: BAR_LAYS["z-y"].site,
    // Without a breadth the hand has the rim as far as its end.
    surface: { type: "rectangle", width: hold.breadth ?? scaled<string>(2, hold.fromEnd), depth: box.wall },
    matter,
  });
  const tinted = Object.fromEntries(
    Object.entries(openBoxPieces(box, { matter, kgPerM3: RIBBED })).map(([name, piece]) => [
      name,
      { ...piece, color: colors.crate },
    ]),
  );
  const railPieces: Record<string, IObjectPart.IPiece> = {
    railFront: boxPiece([width, railHeight, box.wall], {
      matter,
      color: colors.crate,
      drawn: true,
      at: [0, railY, scaled<string>(0.5, difference<string>(depth, box.wall))],
    }),
    railBack: boxPiece([width, railHeight, box.wall], {
      matter,
      color: colors.crate,
      drawn: true,
      at: [0, railY, scaled<string>(-0.5, difference<string>(depth, box.wall))],
    }),
  };
  const crate = declareObjectPart({
    kg,
    counts: {
      ribs: { count: ribs, least: 0, reason: "Crate front and back rib count is a whole number." },
      sideRibs: { count: sideRibs, least: 0, reason: "Crate side rib count is a whole number." },
    },
    groups: [
      {
        index: "rib",
        first: 1,
        count: { name: "ribs", value: ribs, least: 0, reason: "Crate front and back rib count is a whole number." },
        each: {
          pieces: {
            "frontRib{rib}": boxPiece([ribThick, ribHeight, ribThick], {
              matter,
              color: colors.crate,
              drawn: true,
              at: [
                AutoMovieArchetypeMeasure.product([
                  AutoMovieArchetypeMeasure.difference(
                    AutoMovieArchetypeMeasure.ratio(
                      AutoMovieArchetypeMeasure.quantity("{rib}"),
                      AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.quantity("{rib.count}"), 1]),
                    ),
                    0.5,
                  ),
                  width,
                ]),
                ribY,
                frontZ,
              ],
            }),
            "backRib{rib}": boxPiece([ribThick, ribHeight, ribThick], {
              matter,
              color: colors.crate,
              drawn: true,
              at: [
                AutoMovieArchetypeMeasure.product([
                  AutoMovieArchetypeMeasure.difference(
                    AutoMovieArchetypeMeasure.ratio(
                      AutoMovieArchetypeMeasure.quantity("{rib}"),
                      AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.quantity("{rib.count}"), 1]),
                    ),
                    0.5,
                  ),
                  width,
                ]),
                ribY,
                scaled<string>(-1, frontZ),
              ],
            }),
          },
        },
      },
      {
        index: "sideRib",
        first: 1,
        count: { name: "sideRibs", value: sideRibs, least: 0, reason: "Crate side rib count is a whole number." },
        each: {
          pieces: {
            "leftRib{sideRib}": boxPiece([ribThick, ribHeight, ribThick], {
              matter,
              color: colors.crate,
              drawn: true,
              at: [
                sideX,
                ribY,
                AutoMovieArchetypeMeasure.product([
                  AutoMovieArchetypeMeasure.difference(
                    AutoMovieArchetypeMeasure.ratio(
                      AutoMovieArchetypeMeasure.quantity("{sideRib}"),
                      AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.quantity("{sideRib.count}"), 1]),
                    ),
                    0.5,
                  ),
                  depth,
                ]),
              ],
            }),
            "rightRib{sideRib}": boxPiece([ribThick, ribHeight, ribThick], {
              matter,
              color: colors.crate,
              drawn: true,
              at: [
                scaled<string>(-1, sideX),
                ribY,
                AutoMovieArchetypeMeasure.product([
                  AutoMovieArchetypeMeasure.difference(
                    AutoMovieArchetypeMeasure.ratio(
                      AutoMovieArchetypeMeasure.quantity("{sideRib}"),
                      AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.quantity("{sideRib.count}"), 1]),
                    ),
                    0.5,
                  ),
                  depth,
                ]),
              ],
            }),
          },
        },
      },
    ],
    pieces: dressPieces({ ...tinted, ...railPieces }, PROP_DETAILS.moldedCrate),
    sites: {
      ...boxSites(box, matter),
      ...(params.handHolds !== false
        ? {
            frontLeftGrip: grip(1, 1),
            frontRightGrip: grip(-1, 1),
            rearLeftGrip: grip(1, -1),
            rearRightGrip: grip(-1, -1),
          }
        : {}),
    },
  });
  if (!isSpecimen && params.handHolds !== true) return crate;
  const constraints: IAutoMovieModelConstraint<Dim>[] = [
    ...(isSpecimen && params.height === undefined
      ? [
          {
            terms: { height: 1 },
            maximum: -1,
            reason: "The specimen has a height.",
          },
        ]
      : []),
    ...(params.handHolds === true
      ? [
          {
            terms: { height: 1 - floor },
            minimum: hold.sill + hold.height,
            reason: "The hand holds open the side walls above the floor.",
          },
          {
            terms: { depth: 0.5 - 1.5 * wall },
            minimum: hold.fromEnd + 0.5 * (hold.breadth ?? 2 * hold.fromEnd),
            reason: "Two hands fit side by side under a side rim.",
          },
        ]
      : []),
  ];
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(crate, {
        draw: {
          family: "moldedCrate",
          units: { width: "m", height: "m", depth: "m" },
          constraints,
          unseeded: "midpoint",
        },
        bindings: {
          width,
          height,
          depth,
        },
      }),
    },
    joins: {},
    ...forwarded("drawn", crate),
  });
}

/**
 * Kilograms per cubic metre of a ribbed wall over its whole thickness, an estimate from the
 * published crate, whose walls and floor take up about 9.7 litres at 1.45 kg.
 */
const RIBBED = 150;
